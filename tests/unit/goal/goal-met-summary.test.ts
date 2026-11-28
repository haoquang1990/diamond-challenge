/** Story 079: the "Đã đạt mục tiêu" card still shows today's numbers against the goal. Fixed data only. */
import { describe, expect, it } from 'vitest';
import { goalMetSummary } from '../../../src/ui/strings';

describe('goalMetSummary', () => {
  it('shows real numbers over the goal, not capped', () => {
    expect(goalMetSummary({ xp: 85, threshold: 30, lessons: 2, lessonsNeeded: 1, tasks: 4, tasksNeeded: 2 })).toBe('XP 85/30 · Học 2/1 · Làm 4/2');
  });
  it('leaves out a part with 0 needed', () => {
    expect(goalMetSummary({ xp: 40, threshold: 30, lessons: 3, lessonsNeeded: 0, tasks: 1, tasksNeeded: 1 })).toBe('XP 40/30 · Làm 1/1');
  });
});
