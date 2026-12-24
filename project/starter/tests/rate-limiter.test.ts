import { afterEach, describe, expect, it, vi } from 'vitest';
import { RateLimiter, withRateLimit } from '../src/utils/rate-limiter.js';

afterEach(() => vi.useRealTimers());

describe('RateLimiter', () => {
  it('tracks requests and tokens and enforces sliding-window limits', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 2,
      maxTokensPerMinute: 100,
      maxConcurrent: 1
    });
    await limiter.acquire(60);
    expect(limiter.getStatus()).toMatchObject({
      activeRequests: 1, requestsInWindow: 1, tokensInWindow: 60, availableTokens: 40
    });
    expect(limiter.canProceed(41)).toBe(false);
    limiter.release(50);
    expect(limiter.getStatus().tokensInWindow).toBe(50);
    expect(limiter.canProceed(50)).toBe(true);
  });

  it('prunes records older than the 60-second window', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const limiter = new RateLimiter({ maxRequestsPerMinute: 1, maxTokensPerMinute: 100, maxConcurrent: 1 });
    await limiter.acquire(10);
    limiter.release();
    vi.advanceTimersByTime(60_001);
    expect(limiter.getStatus()).toMatchObject({ requestsInWindow: 0, tokensInWindow: 0 });
    expect(limiter.canProceed(100)).toBe(true);
  });

  it('queues requests when the concurrency limit is reached', async () => {
    const limiter = new RateLimiter({ maxRequestsPerMinute: 5, maxTokensPerMinute: 100, maxConcurrent: 1 });
    await limiter.acquire(10);
    let secondAcquired = false;
    const queued = limiter.acquire(10).then(() => { secondAcquired = true; });
    await Promise.resolve();
    expect(secondAcquired).toBe(false);
    limiter.release();
    await queued;
    expect(secondAcquired).toBe(true);
    limiter.release();
  });

  it('rejects impossible token estimates and releases slots after operation failures', async () => {
    const limiter = new RateLimiter({ maxRequestsPerMinute: 5, maxTokensPerMinute: 10, maxConcurrent: 1 });
    await expect(limiter.acquire(11)).rejects.toMatchObject({ code: 'RATE_LIMITED' });
    await expect(withRateLimit(limiter, async () => { throw new Error('operation failed'); }, 1))
      .rejects.toThrow('operation failed');
    expect(limiter.getStatus().activeRequests).toBe(0);
  });

  it('validates rate-limit configuration', () => {
    expect(() => new RateLimiter({ maxConcurrent: 0 })).toThrow();
  });
});
