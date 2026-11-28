/** Story 075: Gọi / Nhắn tin / Zalo links of a contact, and when to suggest logging a Liên hệ. Fixed data only. */
import { describe, expect, it } from 'vitest';
import { contactLinks, shouldSuggestContact } from '../../../src/ui/people-helpers';

describe('contactLinks', () => {
  it('builds tel, sms and a Zalo chat link for a Vietnamese number', () => {
    expect(contactLinks({ country: '+84', number: '912345678' })).toEqual({ tel: 'tel:+84912345678', sms: 'sms:+84912345678', zalo: 'https://zalo.me/0912345678' });
  });
  it('keeps a stored leading 0 out of the international form', () => {
    expect(contactLinks({ country: '+84', number: '0912345678' })?.tel).toBe('tel:+84912345678');
  });
  it('uses the full international digits on Zalo for other countries', () => {
    expect(contactLinks({ country: '+1', number: '2025550123' })?.zalo).toBe('https://zalo.me/12025550123');
  });
  it('is null without a number', () => {
    expect(contactLinks(null)).toBeNull();
    expect(contactLinks({ country: '+84', number: '' })).toBeNull();
  });
});

describe('shouldSuggestContact', () => {
  const at = Date.parse('2026-11-28T03:00:00Z');
  it('asks after I left the app for the call or chat and came back', () => {
    expect(shouldSuggestContact({ at, left: true }, at + 60_000)).toBe(true);
  });
  it('does not ask when I never left the app, or came back much later', () => {
    expect(shouldSuggestContact({ at, left: false }, at + 60_000)).toBe(false);
    expect(shouldSuggestContact({ at, left: true }, at + 3 * 3_600_000)).toBe(false);
    expect(shouldSuggestContact(null, at)).toBe(false);
  });
});
