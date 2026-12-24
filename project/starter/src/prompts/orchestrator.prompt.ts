import { ReviewReportJSONSchema } from '../types/report-types.js';

export function buildOrchestratorPrompt(owner: string, repo: string, prNumber: number): string {
  return `You are a pull-request review orchestrator. Review ${owner}/${repo}#${prNumber}.

First use the GitHub MCP tools to fetch the pull request metadata, changed files, and each changed file's patch/content. Do not invent files or findings. Use repository/test files as context where available.

Coordinate these three specialized agents in parallel using Task:
- code-quality-analyzer: security, correctness, performance, maintainability; use ESLint MCP where applicable and the javascript-best-practices and security-analysis skills when relevant.
- test-coverage-analyzer: map changed functions/branches to existing tests and suggest concrete tests for uncovered critical paths.
- refactoring-suggester: identify only actionable, evidence-based refactorings and include before/after examples.

Give each agent the PR metadata, changed paths, diffs, and relevant repository context. Request JSON matching its named Zod schema:
CodeQualityResultSchema = { file, issues: [{ line, severity, category, description, suggestion }], overallScore, summary }.
TestCoverageResultSchema = { file, hasTests, testFiles, untestedPaths: [{ type, location, priority, reasoning, suggestedTest }], coverageEstimate, summary }.
RefactoringSuggestionSchema = { file, suggestions: [{ type, location, impact, description, before, after, benefits }], summary }.

Combine results into ReviewReportSchema exactly: pullRequest, fileReviews (one entry per changed source file, with the three complete agent results), summary (totalFiles, overallScore, criticalIssues, highPriorityTests, refactoringOpportunities), recommendations, and metadata (analyzedAt ISO timestamp, duration milliseconds, agentVersions). Calculate overallScore as the rounded mean of file quality scores; count findings from returned results. Include actionable recommendations and cite exact file paths and line numbers whenever the diff provides them. Return valid structured output only.

If a subagent fails, report the failure in its summary and supply conservative empty findings for that agent; do not fabricate analysis. If GitHub cannot provide the PR or its files, fail the review instead of returning a success-shaped empty report.

The required final Zod/JSON Schema is:
${JSON.stringify(ReviewReportJSONSchema)}`;
}
