import { describe, expect, it } from 'vitest';
import { codeQualityAnalyzer, refactoringSuggester, testCoverageAnalyzer } from '../src/agents/index.js';

describe('specialized agent definitions', () => {
  it('inherits the parent model and enables Claude Skills', () => {
    for (const agent of [codeQualityAnalyzer, testCoverageAnalyzer, refactoringSuggester]) {
      expect(agent.model).toBe('inherit');
      expect(agent.tools).toContain('Skill');
      expect(agent.description.length).toBeGreaterThan(0);
      expect(agent.prompt.length).toBeGreaterThan(0);
    }
  });

  it('limits each agent to the tools needed for its analysis', () => {
    expect(codeQualityAnalyzer.tools).toContain('mcp__eslint__lint');
    expect(testCoverageAnalyzer.tools).toContain('Glob');
    expect(refactoringSuggester.tools).not.toContain('mcp__eslint__lint');
  });
});
