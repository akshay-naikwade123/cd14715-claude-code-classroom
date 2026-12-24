import { describe, expect, it } from 'vitest';
import { parseArguments } from '../src/main.js';

describe('CLI argument parsing', () => {
  it('parses owner, repository, and positive pull request numbers', () => {
    expect(parseArguments(['udacity', 'cd14715-simple-todo-app', '3'])).toEqual({
      owner: 'udacity',
      repo: 'cd14715-simple-todo-app',
      prNumber: 3
    });
  });

  it.each([
    [],
    ['owner', 'repo'],
    ['owner', 'repo', '0'],
    ['owner', 'repo', '-1'],
    ['bad/name', 'repo', '1'],
    ['owner', 'bad repo', '1']
  ])('rejects invalid CLI arguments: %j', args => {
    expect(() => parseArguments(args)).toThrow();
  });
});
