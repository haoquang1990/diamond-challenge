/** Story 098: the compact cheer popup — 4 lines, XP on the send button, counter near the limit. */
import { describe, expect, it } from 'vitest';
import gameConfig from '../../../src/config/game-config.json';
import { cheerCounterVisible, cheerSendLabel, STRINGS } from '../../../src/ui/strings';

describe('compact cheer popup', () => {
  it('shows 4 lines at a time', () => {
    expect(gameConfig.cheerPicker.batchSize).toBe(4);
  });
  it('puts the XP on the send button only while XP is left today', () => {
    expect(cheerSendLabel(5)).toBe('Gửi +5 XP');
    expect(cheerSendLabel(null)).toBe(STRINGS.cheerSend);
  });
  it('shows the character counter only near the limit', () => {
    expect(cheerCounterVisible(0, 200)).toBe(false);
    expect(cheerCounterVisible(159, 200)).toBe(false);
    expect(cheerCounterVisible(160, 200)).toBe(true);
  });
  it('names the person in the title', () => {
    expect(STRINGS.cheerPickTitleFor('Minh')).toBe('Cổ vũ Minh');
  });
});
