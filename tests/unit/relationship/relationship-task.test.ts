/** Story 085: the "Nâng cấp MQH" task (+8 XP, quick choices) and its badge. Fixed data only. */
import { describe, expect, it } from 'vitest';
import badgesJson from '../../../src/content/badges.json';
import gameConfig from '../../../src/config/game-config.json';
import { parsePersonTasks } from '../../../src/domain/people';
import { composeActivityNote } from '../../../src/ui/people-helpers';

describe('Nâng cấp MQH task', () => {
  const { tasks, problems } = parsePersonTasks(gameConfig.personTasks);

  it('comes right after Liên hệ, +8 XP, repeatable, with quick choices', () => {
    expect(problems).toEqual([]);
    const i = tasks.findIndex((t) => t.id === 'relationship');
    expect(tasks[i - 1]?.id).toBe('contact');
    expect(tasks[i]).toMatchObject({ name: 'Nâng cấp MQH', xp: 8, repeatable: true, quickNotesPrompt: 'Đã làm gì để thân hơn?' });
    expect(tasks[i]?.quickNotes).toEqual(['☕ Cà phê, ăn uống', '🎁 Tặng quà', '🎉 Chúc mừng', '🤝 Giúp đỡ', '💬 Tâm sự', '✏️ Khác']);
  });

  it('drops quick choices that are not a list of non-empty strings', () => {
    const r = parsePersonTasks([{ id: 'a', name: 'A', xp: 1, quickNotes: ['x', '', 3] }, { id: 'b', name: 'B', xp: 1, quickNotes: 'x' }]);
    expect(r.tasks[0]?.quickNotes).toEqual(['x']);
    expect(r.tasks[1]?.quickNotes).toBeUndefined();
    expect(r.problems.length).toBeGreaterThan(0);
  });

  it('has a badge counting it, 1, 2, 3, 5 … 200', () => {
    const b = (badgesJson.badges as { id: string; metric: string; thresholds: number[] }[]).find((x) => x.metric === 'task:relationship');
    expect(b?.thresholds).toEqual([1, 2, 3, 5, 10, 20, 30, 50, 100, 200]);
  });
});

// Story 088: Demo has quick choices too: which product was shown.
describe('Demo quick choices', () => {
  it('asks which product was shown, with the products demoed most', () => {
    const demo = parsePersonTasks(gameConfig.personTasks).tasks.find((t) => t.id === 'demo');
    expect(demo?.quickNotesPrompt).toBe('Demo sản phẩm gì?');
    expect(demo?.quickNotes).toEqual(['💧 Máy lọc nước', '🌬️ Máy lọc không khí', '🍽️ Nước rửa bát', '🧴 L.O.C', '👕 Nước giặt', '🦴 Canxi', '🍊 Vitamin C', '✏️ Khác']);
  });
});

describe('composeActivityNote', () => {
  it('puts the quick choices before the note', () => {
    expect(composeActivityNote(['🎁 Tặng quà'], '  hộp bánh  ')).toBe('🎁 Tặng quà · hộp bánh');
    expect(composeActivityNote(['🎁 Tặng quà'], '')).toBe('🎁 Tặng quà');
    expect(composeActivityNote([], 'chỉ ghi chú')).toBe('chỉ ghi chú');
    expect(composeActivityNote([], '  ')).toBe('');
  });
  // 2026-12-02: Demo may name several products at once.
  it('joins several choices with commas', () => {
    expect(composeActivityNote(['💧 Máy lọc nước', '🦴 Canxi'], 'cả nhà')).toBe('💧 Máy lọc nước, 🦴 Canxi · cả nhà');
  });
});

describe('several quick choices', () => {
  it('Demo allows several, Nâng cấp MQH one', () => {
    const tasks = parsePersonTasks(gameConfig.personTasks).tasks;
    expect(tasks.find((t) => t.id === 'demo')?.quickNotesMulti).toBe(true);
    expect(tasks.find((t) => t.id === 'relationship')?.quickNotesMulti).toBeUndefined();
  });
});
