import { ReviewReport } from '../types/report-types';

const escapeHtml = (value: string): string => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

/**
 * Report Generator
 * Converts ReviewReport to various output formats (Markdown, HTML, JSON)
 */
export class ReportGenerator {
  /**
   * Generate a Markdown report for PR comments
   */
  generateMarkdownReport(report: ReviewReport): string {
    const { summary, recommendations, fileReviews } = report;

    const formattedRecs = recommendations.slice(0, 5).map((rec, idx) => {
      const emoji = {
        critical: '🚨',
        high: '⚠️',
        medium: '📝',
        low: '💡'
      }[rec.priority];

      return `${idx + 1}. ${emoji} **${rec.category}**: ${rec.description}
   - Files: ${rec.files.join(', ')}`;
    }).join('\n\n');

    const formattedFiles = fileReviews.map(review => {
      const { file, codeQuality, testCoverage, refactorings } = review;

      const issueList = codeQuality.issues
        .map(i => `  - Line ${i.line}: \`${i.severity} / ${i.category}\` ${i.description}\n    - **Suggested fix:** ${i.suggestion}`)
        .join('\n');

      const testList = testCoverage.untestedPaths
        .map(p => `  - \`${p.location}\` (${p.priority} priority): ${p.reasoning}\n    - **Suggested test:** ${p.suggestedTest}`)
        .join('\n');

      const refactorList = refactorings.suggestions
        .map(s => `  - **${s.type}** (${s.impact} impact, ${s.location}): ${s.description}\n    - **Before:** \`${s.before}\`\n    - **After:** \`${s.after}\`\n    - **Benefits:** ${s.benefits}`)
        .join('\n');

      return `### 📄 \`${file}\`

**Quality Score:** ${codeQuality.overallScore}/100 | **Coverage:** ~${testCoverage.coverageEstimate}%

#### Issues (${codeQuality.issues.length})
${issueList || '  None found'}

#### Test Gaps (${testCoverage.untestedPaths.length})
${testList || '  None found'}

#### Refactoring Opportunities (${refactorings.suggestions.length})
${refactorList || '  None found'}`;
    }).join('\n\n---\n\n');

    return `# 🔍 Code Review Report: ${report.pullRequest.owner}/${report.pullRequest.repo}#${report.pullRequest.number}

## Summary

| Metric | Value |
|--------|-------|
| **Overall Score** | ${summary.overallScore}/100 |
| **Files Reviewed** | ${summary.totalFiles} |
| **Critical Issues** | ${summary.criticalIssues} |
| **High Priority Tests** | ${summary.highPriorityTests} |
| **Refactoring Opportunities** | ${summary.refactoringOpportunities} |

## 🎯 Top Recommendations

${formattedRecs || 'No recommendations at this time.'}

## 📁 File Details

${formattedFiles}

---

*Generated at ${report.metadata.analyzedAt} • Duration: ${report.metadata.duration}ms*
`;
  }

  /**
   * Generate an HTML report for web display
   */
  generateHTMLReport(report: ReviewReport): string {
    const { summary, recommendations, metadata } = report;

    const recList = recommendations.slice(0, 5).map(r => `
      <li class="rec-${r.priority}">
        <span class="priority">[${escapeHtml(r.priority.toUpperCase())}]</span>
        <strong>${escapeHtml(r.category)}</strong>: ${escapeHtml(r.description)}
        <br><small>Files: ${r.files.map(escapeHtml).join(', ')}</small>
      </li>
    `).join('');
    const fileDetails = report.fileReviews.map(({ file, codeQuality, testCoverage, refactorings }) => `
      <section class="file">
        <h3>${escapeHtml(file)}</h3>
        <p><strong>Quality:</strong> ${codeQuality.overallScore}/100 ·
          <strong>Estimated coverage:</strong> ${testCoverage.coverageEstimate}% ·
          <strong>Tests present:</strong> ${testCoverage.hasTests ? 'Yes' : 'No'}</p>
        <p>${escapeHtml(codeQuality.summary)}</p>
        <h4>Code quality issues (${codeQuality.issues.length})</h4>
        ${codeQuality.issues.length ? `<ul>${codeQuality.issues.map(issue => `
          <li><strong>Line ${issue.line} · ${escapeHtml(issue.severity)} · ${escapeHtml(issue.category)}</strong>:
            ${escapeHtml(issue.description)}<br><strong>Suggested fix:</strong> ${escapeHtml(issue.suggestion)}</li>
        `).join('')}</ul>` : '<p>None found.</p>'}
        <h4>Untested paths (${testCoverage.untestedPaths.length})</h4>
        ${testCoverage.untestedPaths.length ? `<ul>${testCoverage.untestedPaths.map(path => `
          <li><strong>${escapeHtml(path.location)} · ${escapeHtml(path.priority)} priority</strong>:
            ${escapeHtml(path.reasoning)}<br><strong>Suggested test:</strong> ${escapeHtml(path.suggestedTest)}</li>
        `).join('')}</ul>` : '<p>None found.</p>'}
        <h4>Refactoring suggestions (${refactorings.suggestions.length})</h4>
        ${refactorings.suggestions.length ? `<ul>${refactorings.suggestions.map(suggestion => `
          <li><strong>${escapeHtml(suggestion.type)} · ${escapeHtml(suggestion.impact)} impact · ${escapeHtml(suggestion.location)}</strong>:
            ${escapeHtml(suggestion.description)}
            <pre><code>Before: ${escapeHtml(suggestion.before)}
After: ${escapeHtml(suggestion.after)}</code></pre>
            <strong>Benefits:</strong> ${escapeHtml(suggestion.benefits)}</li>
        `).join('')}</ul>` : '<p>None found.</p>'}
      </section>
    `).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Code Review Report</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1000px;
      margin: 0 auto;
      padding: 24px;
      background: #f8f9fa;
      color: #212529;
    }
    h1 { color: #2c3e50; border-bottom: 3px solid #3498db; padding-bottom: 12px; }
    .summary {
      background: white;
      padding: 24px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      margin: 24px 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 16px;
    }
    .metric { text-align: center; }
    .metric-value { font-size: 2em; font-weight: bold; color: #3498db; }
    .metric-label { color: #6c757d; font-size: 0.9em; }
    ul { list-style: none; padding: 0; }
    li { padding: 12px; margin: 8px 0; border-radius: 4px; background: white; }
    .rec-critical { border-left: 4px solid #e74c3c; }
    .rec-high { border-left: 4px solid #f39c12; }
    .rec-medium { border-left: 4px solid #3498db; }
    .rec-low { border-left: 4px solid #27ae60; }
    .priority { font-weight: bold; margin-right: 8px; }
    .file { background: white; margin: 20px 0; padding: 20px; border-radius: 8px; }
    .file li { border: 1px solid #e9ecef; }
    pre { overflow-x: auto; white-space: pre-wrap; background: #f1f3f5; padding: 12px; }
    .rec-critical .priority { color: #e74c3c; }
    .rec-high .priority { color: #f39c12; }
    .rec-medium .priority { color: #3498db; }
    .rec-low .priority { color: #27ae60; }
    footer { text-align: center; color: #6c757d; margin-top: 32px; font-size: 0.9em; }
  </style>
</head>
<body>
  <h1>🔍 Code Review Report: ${escapeHtml(report.pullRequest.owner)}/${escapeHtml(report.pullRequest.repo)}#${report.pullRequest.number}</h1>
  
  <div class="summary">
    <div class="metric">
      <div class="metric-value">${summary.overallScore}</div>
      <div class="metric-label">Overall Score</div>
    </div>
    <div class="metric">
      <div class="metric-value">${summary.totalFiles}</div>
      <div class="metric-label">Files Reviewed</div>
    </div>
    <div class="metric">
      <div class="metric-value">${summary.criticalIssues}</div>
      <div class="metric-label">Critical Issues</div>
    </div>
    <div class="metric">
      <div class="metric-value">${summary.highPriorityTests}</div>
      <div class="metric-label">Tests Needed</div>
    </div>
    <div class="metric">
      <div class="metric-value">${summary.refactoringOpportunities}</div>
      <div class="metric-label">Refactorings</div>
    </div>
  </div>

  <h2>🎯 Top Recommendations</h2>
  <ul>${recList || '<li>No recommendations at this time.</li>'}</ul>

  <h2>📁 File Details</h2>
  ${fileDetails || '<p>No changed files were analyzed.</p>'}

  <footer>
    Generated at ${escapeHtml(metadata.analyzedAt)} • Duration: ${metadata.duration}ms
  </footer>
</body>
</html>`.replace(/[ \t]+$/gm, '').trim();
  }

  /**
   * Generate formatted JSON report
   */
  generateJSONReport(report: ReviewReport): string {
    return JSON.stringify(report, null, 2);
  }
}
