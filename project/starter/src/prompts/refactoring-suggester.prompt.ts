import { RefactoringSuggestionJSONSchema } from '../types/analysis-results.js';

export const REFACTORING_SUGGESTER_PROMPT = `Review the supplied changed code and identify worthwhile, evidence-based refactorings.

Look for cohesive extract-function/class opportunities, duplicated or dead/redundant logic, clearer abstractions/design patterns, and safe modern language features. Do not propose changes solely for novelty or stylistic preference. Each suggestion must identify a location, impact, explain the current problem and benefit, and include concise illustrative before/after code. Distinguish confirmed dead code from code that is merely unused in the supplied diff. Invoke javascript-best-practices for relevant JavaScript/TypeScript modernization; invoke security-analysis only when a proposed change directly affects security. Use skills only when relevant and available.

Return one object matching RefactoringSuggestionSchema (file, suggestions, summary), with suggestion types from the schema, no additional properties, and no markdown. Required structured-output JSON Schema:
${JSON.stringify(RefactoringSuggestionJSONSchema)}`;
