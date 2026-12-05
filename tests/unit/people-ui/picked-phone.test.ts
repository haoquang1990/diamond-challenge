/** Story 097: a number from the phone's contacts or the clipboard fills the phone field. */
import { describe, expect, it } from 'vitest';
import { parsePickedPhone } from '../../../src/ui/people-helpers';

const CODES = [{ code: '+84' }, { code: '+1' }, { code: '+61' }];

describe('parsePickedPhone', () => {
  it('splits an international number into its country code and number', () => {
    expect(parsePickedPhone('+84 912 345 678', CODES, '+84')).toEqual({ country: '+84', number: '912 345 678' });
    expect(parsePickedPhone('+61 412-345-678', CODES, '+84')).toEqual({ country: '+61', number: '412345678' });
  });
  it('reads a number with dots, dashes or a leading 0 as the default country', () => {
    expect(parsePickedPhone('0912.345.678', CODES, '+84')).toEqual({ country: '+84', number: '912 345 678' });
    expect(parsePickedPhone(' 0912-345-678 ', CODES, '+84')).toEqual({ country: '+84', number: '912 345 678' });
    expect(parsePickedPhone('84912345678', CODES, '+84')).toEqual({ country: '+84', number: '912 345 678' });
  });
  it('finds the number inside copied text', () => {
    expect(parsePickedPhone('di động\n0912 345 678', CODES, '+84')).toEqual({ country: '+84', number: '912 345 678' });
  });
  it('gives null when there is no phone number', () => {
    expect(parsePickedPhone('Chị Lan', CODES, '+84')).toBeNull();
    expect(parsePickedPhone('12', CODES, '+84')).toBeNull();
    expect(parsePickedPhone('', CODES, '+84')).toBeNull();
  });
});
