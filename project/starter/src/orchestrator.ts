import { query } from '@anthropic-ai/claude-agent-sdk';
import { codeQualityAnalyzer, refactoringSuggester, testCoverageAnalyzer } from './agents/index.js';
import { mcpServersConfig } from './config/mcp.config.js';
import { buildOrchestratorPrompt } from './prompts/orchestrator.prompt.js';
import { ReviewReportJSONSchema, ReviewReportSchema, type ReviewReport } from './types/report-types.js';
import { ErrorCodes, ReviewError, withRetry, withTimeout } from './utils/error-handler.js';
import { RateLimiter, type RateLimiterConfig } from './utils/rate-limiter.js';
import { buildSdkEnv } from './utils/sdk-env.js';

export interface OrchestratorOptions {
  model?: string;
  projectRoot?: string;
  maxTurns?: number;
  timeoutMs?: number;
  maxRetries?: number;
  rateLimits?: Partial<RateLimiterConfig>;
}

export class CodeReviewOrchestrator {
  private readonly rateLimiter: RateLimiter;
  private readonly model: string;
  private readonly projectRoot: string;
  private readonly maxTurns: number;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;

  constructor(options: OrchestratorOptions = {}) {
    this.rateLimiter = new RateLimiter(options.rateLimits);
    this.model = options.model ?? process.env.ANTHROPIC_MODEL ?? 'sonnet';
    this.projectRoot = options.projectRoot ?? process.env.PROJECT_ROOT ?? process.cwd();
    this.maxTurns = options.maxTurns ?? 30;
    this.timeoutMs = options.timeoutMs ?? 10 * 60_000;
    this.maxRetries = options.maxRetries ?? 2;
  }

  async reviewPullRequest(owner: string, repo: string, prNumber: number): Promise<ReviewReport> {
    if (!owner || !repo || !Number.isInteger(prNumber) || prNumber < 1) {
      throw new ReviewError('A valid owner, repository, and positive pull request number are required',
        ErrorCodes.INVALID_CONFIG, { owner, repo, prNumber });
    }

    const startedAt = Date.now();
    try {
      const report = await withRetry(async () => {
        await this.rateLimiter.acquire();
        try {
          return await withTimeout(
            () => this.runReview(owner, repo, prNumber),
            this.timeoutMs,
            `Review of ${owner}/${repo}#${prNumber} timed out`
          );
        } finally {
          this.rateLimiter.release();
        }
      }, this.maxRetries, 1000);

      const fileReviews = report.fileReviews;
      if (fileReviews.length === 0) {
        throw new ReviewError('The analysis did not return any changed-file reviews',
          ErrorCodes.STRUCTURED_OUTPUT_FAILED, { owner, repo, prNumber });
      }

      return ReviewReportSchema.parse({
        ...report,
        pullRequest: { owner, repo, number: prNumber },
        summary: {
          totalFiles: fileReviews.length,
          overallScore: Math.round(
            fileReviews.reduce((total, file) => total + file.codeQuality.overallScore, 0) / fileReviews.length
          ),
          criticalIssues: fileReviews.reduce(
            (total, file) => total + file.codeQuality.issues.filter(issue => issue.severity === 'critical').length, 0
          ),
          highPriorityTests: fileReviews.reduce(
            (total, file) => total + file.testCoverage.untestedPaths.filter(path => path.priority === 'high' ||
              path.priority === 'critical').length, 0
          ),
          refactoringOpportunities: fileReviews.reduce(
            (total, file) => total + file.refactorings.suggestions.length, 0
          )
        },
        metadata: {
          ...report.metadata,
          analyzedAt: report.metadata.analyzedAt || new Date().toISOString(),
          duration: Date.now() - startedAt,
          agentVersions: {
            'code-quality-analyzer': '1.0',
            'test-coverage-analyzer': '1.0',
            'refactoring-suggester': '1.0'
          }
        }
      });
    } catch (error) {
      if (error instanceof ReviewError) throw error;
      throw new ReviewError(`Review failed for ${owner}/${repo}#${prNumber}: ${
        error instanceof Error ? error.message : String(error)
      }`, ErrorCodes.AGENT_FAILED, { owner, repo, prNumber });
    }
  }

  private async runReview(owner: string, repo: string, prNumber: number): Promise<ReviewReport> {
    let structuredOutput: unknown;
    for await (const message of query({
      prompt: buildOrchestratorPrompt(owner, repo, prNumber),
      options: {
        model: this.model,
        cwd: this.projectRoot,
        env: buildSdkEnv(),
        mcpServers: mcpServersConfig,
        allowedTools: [
          'Task',
          'Read',
          'Glob',
          'Grep',
          'Skill',
          'mcp__github__get_pull_request',
          'mcp__github__get_pull_request_files',
          'mcp__github__get_file_contents',
          'mcp__eslint__lint'
        ],
        agents: {
          'code-quality-analyzer': codeQualityAnalyzer,
          'test-coverage-analyzer': testCoverageAnalyzer,
          'refactoring-suggester': refactoringSuggester
        },
        outputFormat: {
          type: 'json_schema',
          schema: ReviewReportJSONSchema
        },
        maxTurns: this.maxTurns,
        settingSources: ['project']
      }
    })) {
      if (message.type !== 'result') continue;
      if (message.subtype !== 'success' || !message.structured_output) {
        throw new ReviewError(`Agent SDK returned ${message.subtype}`, ErrorCodes.AGENT_FAILED, {
          subtype: message.subtype
        });
      }
      structuredOutput = message.structured_output;
    }

    if (!structuredOutput) {
      throw new ReviewError('Agent SDK completed without structured output', ErrorCodes.STRUCTURED_OUTPUT_FAILED);
    }

    try {
      return ReviewReportSchema.parse(structuredOutput);
    } catch (error) {
      throw new ReviewError('Agent output did not match ReviewReportSchema',
        ErrorCodes.STRUCTURED_OUTPUT_FAILED, {
          cause: error instanceof Error ? error.message : String(error)
        });
    }
  }
}
