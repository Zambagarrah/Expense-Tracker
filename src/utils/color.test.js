import { describe, expect, it } from 'vitest';
import { adaptAccent, readableTextColor, relativeLuminance } from './color';

// Contrast ratio per WCAG 2.x, used to assert the choice is genuinely the better one.
const contrast = (a, b) => {
  const [high, low] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

describe('readableTextColor', () => {
  it('uses dark text on light backgrounds', () => {
    expect(readableTextColor('#ffc107')).toBe('#000');
    expect(readableTextColor('#0dcaf0')).toBe('#000');
    expect(readableTextColor('#ffffff')).toBe('#000');
  });

  it('uses light text on dark backgrounds', () => {
    expect(readableTextColor('#6610f2')).toBe('#fff');
    expect(readableTextColor('#000000')).toBe('#fff');
  });

  it('always returns the higher-contrast option', () => {
    for (const color of ['#ffc107', '#20c997', '#6f42c1', '#0d6efd', '#6c757d', '#fd7e14']) {
      const chosen = readableTextColor(color);
      const other = chosen === '#000' ? '#fff' : '#000';
      expect(contrast(color, chosen)).toBeGreaterThanOrEqual(contrast(color, other));
    }
  });

  it('clears the WCAG AA threshold on the shipped palette colours', () => {
    for (const color of ['#ffc107', '#0dcaf0', '#20c997', '#fd7e14', '#adb5bd']) {
      expect(contrast(color, readableTextColor(color))).toBeGreaterThan(4.5);
    }
  });

  it('falls back to light text for unparseable colours', () => {
    expect(readableTextColor('not-a-colour')).toBe('#fff');
  });

  it('supports shorthand hex', () => {
    expect(relativeLuminance('#fff')).toBeCloseTo(1, 5);
    expect(relativeLuminance('#000')).toBe(0);
  });
});

describe('adaptAccent', () => {
  it('lifts dark colours so they read on a dark surface', () => {
    const darkSurface = '#212529';
    for (const color of ['#6610f2', '#6f42c1', '#0d6efd', '#198754']) {
      expect(contrast(color, darkSurface)).toBeLessThan(4.5);
      expect(contrast(adaptAccent(color, 'dark'), darkSurface)).toBeGreaterThan(4.5);
    }
  });

  it('deepens very light colours on a light surface', () => {
    expect(contrast(adaptAccent('#ffc107', 'light'), '#ffffff')).toBeGreaterThan(
      contrast('#ffc107', '#ffffff'),
    );
  });

  it('leaves colours that already read well untouched', () => {
    expect(adaptAccent('#ffc107', 'dark')).toBe('#ffc107');
    expect(adaptAccent('#0d6efd', 'light')).toBe('#0d6efd');
  });

  it('passes through unparseable values', () => {
    expect(adaptAccent('nope', 'dark')).toBe('nope');
  });
});
