import { describe, it, expect } from 'vitest';
import { formatBidiSignedNumber } from '../components/ui/bidi-number';

describe('BidiNumber RTL Order Tests', () => {
  it('formats positive percent with + sign and % unit in LTR isolation', () => {
    const positivePercent = formatBidiSignedNumber(14.2, { sign: '+', unit: '%' });
    expect(positivePercent).toBe('\u2066+14.2%\u2069');
  });

  it('formats negative percent in LTR isolation', () => {
    const negativePercent = formatBidiSignedNumber(-3.1, { sign: 'auto', unit: '%' });
    expect(negativePercent).toBe('\u2066-3.1%\u2069');
  });

  it('formats signed integer in LTR isolation', () => {
    const signedInt = formatBidiSignedNumber(4, { sign: '+' });
    expect(signedInt).toBe('\u2066+4\u2069');
  });

  it('maintains visual LTR sequence inside Arabic sentence', () => {
    const positivePercent = formatBidiSignedNumber(14.2, { sign: '+', unit: '%' });
    const arabicSentence = `المؤشر ارتفع بمقدار ${positivePercent} خلال الشهر`;

    const plusIdx = arabicSentence.indexOf('+');
    const digitsIdx = arabicSentence.indexOf('14.2');
    const percentIdx = arabicSentence.indexOf('%');

    expect(plusIdx).toBeLessThan(digitsIdx);
    expect(digitsIdx).toBeLessThan(percentIdx);
  });
});
