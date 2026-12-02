/** 2026-12-02 (story 092, cách A): a wrong question comes back at the end until it is answered right. */
import { describe, expect, it } from 'vitest';
import { advanceQueue, firstQueue } from '../../../src/domain/lesson';

describe('retry queue', () => {
  it('asks each question once in order', () => {
    expect(firstQueue(3)).toEqual([0, 1, 2]);
  });

  it('moves on after a right answer and finishes after the last', () => {
    expect(advanceQueue([0, 1, 2], 0, true)).toEqual({ queue: [0, 1, 2], next: 1 });
    expect(advanceQueue([0, 1, 2], 2, true)).toEqual({ queue: [0, 1, 2], next: null });
  });

  it('puts a wrong question again at the end, even the last one, until it is right', () => {
    const a = advanceQueue([0, 1, 2], 1, false);
    expect(a).toEqual({ queue: [0, 1, 2, 1], next: 2 });
    const b = advanceQueue(a.queue, 3, false);
    expect(b).toEqual({ queue: [0, 1, 2, 1, 1], next: 4 });
    expect(advanceQueue(b.queue, 4, true)).toEqual({ queue: b.queue, next: null });
  });
});
