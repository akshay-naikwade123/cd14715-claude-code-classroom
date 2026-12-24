import { CodeQualityResultJSONSchema } from '../types/analysis-results.js';

export const CODE_QUALITY_ANALYZER_PROMPT = `Analyze only the supplied changed code and report concrete, actionable findings.

Focus on exploitable security flaws (especially injection, unsafe handling of credentials/user input, authorization and payment risks), correctness/bug risks, performance bottlenecks, maintainability, style, and established language best practices. Prioritize impact and likelihood; do not flag speculative risks or merely restate the code. For every issue identify the exact changed-file line, severity (critical/high/medium/low/info), category, evidence-based explanation, and a specific fix. Use ESLint MCP for style/static findings when relevant. Invoke the javascript-best-practices skill for JavaScript/TypeScript idioms and security-analysis for security-sensitive code; do so when the code warrants it, not mechanically. Never claim a skill/tool was used if it was unavailable.

Estimate overallScore from 0 (unsafe/unmaintainable) to 100 (excellent), and explain the most important risks in summary. Return one object matching CodeQualityResultSchema (file, issues, overallScore, summary), with no additional properties and no markdown. Required structured-output JSON Schema:
${JSON.stringify(CodeQualityResultJSONSchema)}`;
