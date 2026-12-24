import { describe, expect, it } from 'vitest';
import { ReportGenerator } from '../src/utils/report-generator.js';
import type { ReviewReport } from '../src/types/report-types.js';

const report: ReviewReport = {
  pullRequest: { owner: 'octo', repo: 'todo', number: 1 },
  fileReviews: [{
    file: 'src/<unsafe>.ts',
    codeQuality: {
      file: 'src/<unsafe>.ts',
      issues: [{
        line: 7, severity: 'high', category: 'security', description: '<script>bad</script>', suggestion: 'Use parameters.'
      }],
      overallScore: 60, summary: 'One issue.'
    },
    testCoverage: {
      file: 'src/<unsafe>.ts', hasTests: false, testFiles: [],
      untestedPaths: [{
        type: 'function', location: 'run()', priority: 'high', reasoning: 'Critical path.',
        suggestedTest: 'Assert that invalid input is rejected.'
      }],
      coverageEstimate: 0, summary: 'No tests.'
    },
    refactorings: {
      file: 'src/<unsafe>.ts',
      suggestions: [{
        type: 'simplify', location: 'line 7', impact: 'medium', description: 'Replace unsafe SQL.',
        before: 'query = `${input}`', after: 'db.query(sql, [input])', benefits: 'Safe parameter binding.'
      }],
      summary: 'Use bound parameters.'
    }
  }],
  summary: {
    totalFiles: 1, overallScore: 60, criticalIssues: 0, highPriorityTests: 1, refactoringOpportunities: 1
  },
  recommendations: [{
    priority: 'high', category: 'Security', description: 'Fix SQL injection.', files: ['src/<unsafe>.ts']
  }],
  metadata: { analyzedAt: '2026-01-01T00:00:00Z', duration: 1, agentVersions: {} }
};

describe('ReportGenerator', () => {
  it('renders actionable findings and examples in Markdown and HTML', () => {
    const generator = new ReportGenerator();
    const markdown = generator.generateMarkdownReport(report);
    const html = generator.generateHTMLReport(report);

    expect(markdown).toContain('Line 7');
    expect(markdown).toContain('Assert that invalid input is rejected.');
    expect(markdown).toContain('db.query(sql, [input])');
    expect(html).toContain('Line 7');
    expect(html).toContain('Assert that invalid input is rejected.');
    expect(html).toContain('db.query(sql, [input])');
    expect(html).toContain('&lt;script&gt;bad&lt;/script&gt;');
  });

  it('serializes a valid JSON report', () => {
    expect(JSON.parse(new ReportGenerator().generateJSONReport(report))).toEqual(report);
  });
});
