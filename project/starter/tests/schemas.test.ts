import { describe, expect, it } from 'vitest';
import {
  CodeQualityResultJSONSchema,
  CodeQualityResultSchema,
  RefactoringSuggestionJSONSchema,
  RefactoringSuggestionSchema,
  TestCoverageResultJSONSchema,
  TestCoverageResultSchema
} from '../src/types/analysis-results.js';
import { ReviewReportJSONSchema, ReviewReportSchema } from '../src/types/report-types.js';

describe('analysis schemas', () => {
  it('accepts valid findings and empty finding arrays', () => {
    expect(CodeQualityResultSchema.parse({
      file: 'src/a.ts', issues: [], overallScore: 100, summary: 'No issues.'
    }).issues).toEqual([]);
    expect(TestCoverageResultSchema.parse({
      file: 'src/a.ts', hasTests: false, testFiles: [], untestedPaths: [], coverageEstimate: 0, summary: 'No tests.'
    }).coverageEstimate).toBe(0);
    expect(RefactoringSuggestionSchema.parse({
      file: 'src/a.ts', suggestions: [], summary: 'No refactoring needed.'
    }).suggestions).toEqual([]);
  });

  it('rejects invalid severity and out-of-range scores', () => {
    expect(CodeQualityResultSchema.safeParse({
      file: 'src/a.ts',
      issues: [{ line: 1, severity: 'urgent', category: 'security', description: 'x', suggestion: 'y' }],
      overallScore: 50,
      summary: 'Invalid severity.'
    }).success).toBe(false);
    expect(TestCoverageResultSchema.safeParse({
      file: 'src/a.ts', hasTests: true, testFiles: [], untestedPaths: [], coverageEstimate: 101, summary: 'Invalid.'
    }).success).toBe(false);
    expect(CodeQualityResultSchema.safeParse({
      file: 'src/a.ts', issues: [], overallScore: -1, summary: 'Invalid.'
    }).success).toBe(false);
  });

  it('validates complete reports and rejects missing required fields', () => {
    const report = {
      pullRequest: { owner: 'octo', repo: 'todo', number: 1 },
      fileReviews: [],
      summary: {
        totalFiles: 0, overallScore: 0, criticalIssues: 0, highPriorityTests: 0, refactoringOpportunities: 0
      },
      recommendations: [],
      metadata: { analyzedAt: '2026-01-01T00:00:00Z', duration: 0, agentVersions: {} }
    };
    expect(ReviewReportSchema.parse(report)).toEqual(report);
    expect(ReviewReportSchema.safeParse({ ...report, metadata: {} }).success).toBe(false);
  });
});

describe('SDK JSON schema exports', () => {
  it.each([
    CodeQualityResultJSONSchema,
    TestCoverageResultJSONSchema,
    RefactoringSuggestionJSONSchema,
    ReviewReportJSONSchema
  ])('exports an object schema with a properties definition', schema => {
    expect(schema).toMatchObject({ type: 'object' });
    expect(schema).toHaveProperty('properties');
  });
});
