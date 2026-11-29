/** 2026-11-29: 3S is "Bán hàng, chăm sóc, bảo trợ" — care is for customers and distributors alike. */
import { describe, expect, it } from 'vitest';
import lessons from '../../../src/content/lessons.json';

describe('3S wording', () => {
  const text = JSON.stringify(lessons);
  it('never narrows 3S care to customers only', () => {
    expect(text).not.toContain('chăm sóc khách hàng, bảo trợ');
    expect(text).not.toContain('Vì sao chăm sóc khách hàng nằm trong 3S');
  });
  it('gives "Bán hàng, chăm sóc, bảo trợ" as the answer', () => {
    expect(text.split('Bán hàng, chăm sóc, bảo trợ').length - 1).toBe(2);
  });
});
