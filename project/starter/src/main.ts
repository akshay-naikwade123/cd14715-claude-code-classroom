import * as dotenv from 'dotenv';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CodeReviewOrchestrator } from './orchestrator.js';
import { ReportGenerator } from './utils/report-generator.js';

dotenv.config();

export function parseArguments(args: string[]): { owner: string; repo: string; prNumber: number } {
  if (args.length !== 3) {
    throw new Error('Usage: npm start -- <owner> <repo> <pr-number>');
  }
  const [owner, repo, prString] = args;
  if (!owner || !repo || !prString) {
    throw new Error('Owner, repository, and pull request number are required.');
  }
  if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) {
    throw new Error('Owner and repository must be valid GitHub names.');
  }
  if (!/^[1-9]\d*$/.test(prString)) {
    throw new Error('Pull request number must be a positive integer.');
  }
  return { owner, repo, prNumber: Number(prString) };
}

function validateEnvironment(): { model: string; projectRoot: string } {
  const hasAnthropicCredentials = Boolean(process.env.ANTHROPIC_API_KEY);
  const hasBedrockCredentials = Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
  if (!hasAnthropicCredentials && !hasBedrockCredentials) {
    throw new Error('Configure ANTHROPIC_API_KEY or both AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.');
  }
  if (hasBedrockCredentials && !process.env.AWS_REGION) {
    throw new Error('AWS_REGION is required when using AWS Bedrock credentials.');
  }

  const model = process.env.ANTHROPIC_MODEL?.trim();
  if (!model) throw new Error('ANTHROPIC_MODEL is required.');

  console.log(hasBedrockCredentials
    ? '🔐 Using AWS Bedrock authentication'
    : '🔐 Using Anthropic API authentication');
  return { model, projectRoot: process.env.PROJECT_ROOT || process.cwd() };
}

async function main(): Promise<void> {
  try {
    const { owner, repo, prNumber } = parseArguments(process.argv.slice(2));
    const { model, projectRoot } = validateEnvironment();
    const orchestrator = new CodeReviewOrchestrator({ model, projectRoot });
    const report = await orchestrator.reviewPullRequest(owner, repo, prNumber);

    const outputDirectory = join(process.cwd(), 'reports');
    const baseName = `${owner}-${repo}-pr-${prNumber}`;
    const generator = new ReportGenerator();
    await mkdir(outputDirectory, { recursive: true });
    await Promise.all([
      writeFile(join(outputDirectory, `${baseName}.json`), generator.generateJSONReport(report), 'utf8'),
      writeFile(join(outputDirectory, `${baseName}.md`), generator.generateMarkdownReport(report), 'utf8'),
      writeFile(join(outputDirectory, `${baseName}.html`), generator.generateHTMLReport(report), 'utf8')
    ]);
    console.log(`Review complete. Reports saved to ${outputDirectory}/${baseName}.{json,md,html}`);
  } catch (error) {
    console.error(`Code review failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
