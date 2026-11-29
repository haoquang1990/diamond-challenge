/** Story 086: Cài đặt shows once its cards have loaded (or after a short wait), so it does not jump. */
import { describe, expect, it } from 'vitest';
import { gateRevealed } from '../../../src/ui/ready-gate';

describe('gateRevealed', () => {
  it('waits while a card is still loading, up to the limit', () => {
    expect(gateRevealed(2, 0, 1500)).toBe(false);
    expect(gateRevealed(1, 1499, 1500)).toBe(false);
    expect(gateRevealed(1, 1500, 1500)).toBe(true);
  });
  it('shows at once when nothing is loading', () => {
    expect(gateRevealed(0, 0, 1500)).toBe(true);
  });
});
