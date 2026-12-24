import { beforeEach, describe, expect, it, vi } from 'vitest';

const { queryMock } = vi.hoisted(() => ({ queryMock: vi.fn() }));
vi.mock('@anthropic-ai/claude-agent-sdk', () => ({ query: queryMock }));

import { CodeReviewOrchestrator } from '../src/orchestrator.js';

const sampleReport = {
  pullRequest: { owner: 'octo', repo: 'todo', number: 12 },
  fileReviews: [{
    file: 'src/todo.ts',
    codeQuality: {
      file: 'src/todo.ts',
      issues: [{
        line: 10,
        severity: 'critical',
        category: 'security',
        description: 'Untrusted SQL interpolation',
        suggestion: 'Use a parameterized query.'
      }],
      overallScore: 70,
      summary: 'One SQL injection issue.'
    },
    testCoverage: {
      file: 'src/todo.ts',
      hasTests: true,
      testFiles: ['src/todo.test.ts'],
      untestedPaths: [{
        type: 'function',
        location: 'searchTodos (line 10)',
        priority: 'high',
        reasoning: 'No search-specific assertions exist.',
        suggestedTest: 'Pass a hostile keyword and assert the SQL remains parameterized.'
      }],
      coverageEstimate: 40,
      summary: 'Search paths need focused tests.'
    },
    refactorings: {
      file: 'src/todo.ts',
      suggestions: [{
        type: 'simplify',
        location: 'line 10',
        impact: 'high',
        description: 'Keep query construction parameterized.',
        before: 'SQL interpolation',
        after: 'db.query(sql, [keyword])',
        benefits: 'Prevents SQL injection.'
      }],
      summary: 'Use query parameters.'
    }
  }],
  summary: {
    totalFiles: 999,
    overallScore: 0,
    criticalIssues: 0,
    highPriorityTests: 0,
    refactoringOpportunities: 0
  },
  recommendations: [{
    priority: 'critical',
    category: 'Security',
    description: 'Parameterize search query inputs.',
    files: ['src/todo.ts']
  }],
  metadata: {
    analyzedAt: '2026-01-01T00:00:00.000Z',
    duration: 1,
    agentVersions: {}
  }
};

async function* resultMessages() {
  yield { type: 'result', subtype: 'success', structured_output: sampleReport };
}

describe('CodeReviewOrchestrator', () => {
  beforeEach(() => queryMock.mockReset());

  it('uses default configuration and coordinates all three subagents', async () => {
    queryMock.mockReturnValue(resultMessages());
    const orchestrator = new CodeReviewOrchestrator();
    const report = await orchestrator.reviewPullRequest('octo', 'todo', 12);

    expect(report.pullRequest).toEqual({ owner: 'octo', repo: 'todo', number: 12 });
    expect(report.summary).toEqual({
      totalFiles: 1,
      overallScore: 70,
      criticalIssues: 1,
      highPriorityTests: 1,
      refactoringOpportunities: 1
    });
    const [options] = queryMock.mock.calls[0] as unknown as [{
      options: { agents: Record<string, unknown>; mcpServers: Record<string, unknown> }
    }];
    expect(Object.keys(options.options.agents)).toEqual([
      'code-quality-analyzer',
      'test-coverage-analyzer',
      'refactoring-suggester'
    ]);
    expect(Object.keys(options.options.mcpServers)).toEqual(['github', 'eslint']);
  });

  it('rejects malformed output and invalid PR identifiers', async () => {
    queryMock.mockReturnValue((async function* () {
      yield { type: 'result', subtype: 'success', structured_output: { fileReviews: [] } };
    })());
    const orchestrator = new CodeReviewOrchestrator({
      rateLimits: { maxRequestsPerMinute: 5 },
      maxRetries: 0
    });
    await expect(orchestrator.reviewPullRequest('octo', 'todo', 0)).rejects.toMatchObject({
      code: 'INVALID_CONFIG'
    });
    await expect(orchestrator.reviewPullRequest('octo', 'todo', 12)).rejects.toMatchObject({
      code: 'RETRY_EXHAUSTED'
    });
  });

  it('surfaces SDK failures as review errors', async () => {
    queryMock.mockReturnValue((async function* () {
      yield { type: 'result', subtype: 'error_during_execution' };
    })());
    const orchestrator = new CodeReviewOrchestrator({ maxRetries: 0 });
    await expect(orchestrator.reviewPullRequest('octo', 'todo', 12)).rejects.toMatchObject({
      code: 'RETRY_EXHAUSTED'
    });
  });
});
