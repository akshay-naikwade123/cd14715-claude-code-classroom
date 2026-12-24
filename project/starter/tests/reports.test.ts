import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ReviewReportSchema } from '../src/types/report-types.js';

describe('required PR analysis reports', () => {
  const directory = join(process.cwd(), 'reports');
  const jsonFiles = readdirSync(directory).filter(file => file.endsWith('.json'));

  it('contains valid, populated reports for all three requested pull requests', () => {
    expect(jsonFiles.sort()).toEqual([
      'udacity-cd14715-simple-todo-app-pr-1.json',
      'udacity-cd14715-simple-todo-app-pr-2.json',
      'udacity-cd14715-simple-todo-app-pr-3.json'
    ]);
    for (const file of jsonFiles) {
      const report = ReviewReportSchema.parse(JSON.parse(readFileSync(join(directory, file), 'utf8')));
      expect(report.fileReviews.length).toBeGreaterThan(0);
      expect(report.fileReviews[0]?.codeQuality.issues.length).toBeGreaterThan(0);
      expect(report.fileReviews[0]?.testCoverage.untestedPaths.length).toBeGreaterThan(0);
      expect(report.fileReviews[0]?.refactorings.suggestions.length).toBeGreaterThan(0);
    }
  });

  it('includes rendered Markdown and HTML counterparts for each PR', () => {
    for (const file of jsonFiles) {
      const baseName = file.slice(0, -'.json'.length);
      const markdown = readFileSync(join(directory, `${baseName}.md`), 'utf8');
      const html = readFileSync(join(directory, `${baseName}.html`), 'utf8');
      expect(markdown).toContain('## Summary');
      expect(html).toContain('<html lang="en">');
      expect(html).toContain('<h2>📁 File Details</h2>');
    }
  });
});
