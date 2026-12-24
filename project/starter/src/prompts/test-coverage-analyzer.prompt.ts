import { TestCoverageResultJSONSchema } from '../types/analysis-results.js';

export const TEST_COVERAGE_ANALYZER_PROMPT = `Assess tests for the supplied changed file using its relevant repository code and test files.

Identify each changed function/method and important branch, error path, and boundary condition that lacks a meaningful test. Do not equate a test file's existence with coverage. Report the actual matching test paths, state whether tests exist, estimate coverage as a percentage (0-100) with a brief evidence-based explanation, and prioritize untested paths by business/security impact. Each proposed test must name a specific scenario and expected assertion, not merely say "add tests." Invoke javascript-best-practices when proposing JavaScript/TypeScript testing patterns and security-analysis for security-sensitive paths; use skills only when relevant and available.

Return one object matching TestCoverageResultSchema (file, hasTests, testFiles, untestedPaths with type/location/priority/reasoning/suggestedTest, coverageEstimate, summary), no additional properties and no markdown. Required structured-output JSON Schema:
${JSON.stringify(TestCoverageResultJSONSchema)}`;
