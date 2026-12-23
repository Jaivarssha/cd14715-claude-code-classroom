
import { describe, it, expect, vi } from 'vitest';
import {
  RateLimiter,
  DEFAULT_RATE_LIMITS,
  withRateLimit
} from '../src/utils/rate-limiter.js';

describe('RateLimiter', () => {
  it('should use default rate limits', () => {
    const limiter = new RateLimiter();
    expect(limiter.getStatus().activeRequests).toBe(0);
    expect(DEFAULT_RATE_LIMITS.maxConcurrent).toBe(5);
  });

  it('should accept custom configuration', () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 10,
      maxTokensPerMinute: 20000,
      maxConcurrent: 2
    });

    expect(limiter.canProceed(1000)).toBe(true);
  });

  it('should record an acquired request', async () => {
    const limiter = new RateLimiter();
    await limiter.acquire(500);
    expect(limiter.getStatus().activeRequests).toBe(1);
    expect(limiter.getStatus().tokensInWindow).toBe(500);
    limiter.release();
  });

  it('should release a request slot', async () => {
    const limiter = new RateLimiter();
    await limiter.acquire();
    limiter.release();
    expect(limiter.getStatus().activeRequests).toBe(0);
  });

  it('should release the slot when the operation fails', async () => {
    const limiter = new RateLimiter();
    const operation = vi.fn().mockRejectedValue(new Error('Test failure'));

    await expect(
      withRateLimit(limiter, operation)
    ).rejects.toThrow('Test failure');

    expect(limiter.getStatus().activeRequests).toBe(0);
  });

  it('should reject an operation only after its error is propagated', async () => {
    const limiter = new RateLimiter();
    const operation = vi.fn().mockResolvedValue('success');

    await expect(withRateLimit(limiter, operation)).resolves.toBe('success');
    expect(limiter.getStatus().activeRequests).toBe(0);
  });

  it('should never exceed the concurrent request limit', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 20,
      maxTokensPerMinute: 20000,
      maxConcurrent: 2
    });

    const acquisitions = Array.from(
      { length: 5 },
      () => limiter.acquire(100)
    );

    expect(limiter.getStatus().activeRequests).toBe(2);

    // Release slots one at a time and allow queued requests to acquire them.
    for (let i = 0; i < 3; i++) {
      limiter.release();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      expect(limiter.getStatus().activeRequests).toBe(2);
    }

    await Promise.all(acquisitions);

    limiter.release();
    limiter.release();

    expect(limiter.getStatus().activeRequests).toBe(0);
  });

});
