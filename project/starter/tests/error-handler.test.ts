import { describe, expect, it, vi } from 'vitest';
import { ErrorCodes, ReviewError, withRetry, withTimeout } from '../src/utils/error-handler.js';

describe('error handling utilities', () => {
  it('retries with backoff and returns the successful value', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const operation = vi.fn().mockRejectedValueOnce(new Error('temporary')).mockResolvedValue('ok');
    await expect(withRetry(operation, 1, 0)).resolves.toBe('ok');
    expect(operation).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });

  it('wraps exhausted retries with a typed ReviewError', async () => {
    await expect(withRetry(async () => { throw new Error('failed'); }, 0, 0))
      .rejects.toMatchObject({ code: ErrorCodes.RETRY_EXHAUSTED });
  });

  it('times out with metadata and preserves successful values', async () => {
    await expect(withTimeout(() => new Promise(resolve => setTimeout(resolve, 30)), 1))
      .rejects.toMatchObject({ code: ErrorCodes.AGENT_TIMEOUT, metadata: { timeoutMs: 1 } });
    await expect(withTimeout(async () => 42, 100)).resolves.toBe(42);
  });

  it('rejects invalid retry and timeout configuration', async () => {
    await expect(withRetry(async () => 'ok', -1)).rejects.toBeInstanceOf(ReviewError);
    await expect(withTimeout(async () => 'ok', -1)).rejects.toBeInstanceOf(ReviewError);
  });
});
