/** Parses #rgb / #rrggbb into [r, g, b], or null when unparseable. */
function hexToRgb(hex) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!match) return null;
  let value = match[1];
  if (value.length === 3) value = value.split('').map((c) => c + c).join('');
  const int = parseInt(value, 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

function toHex(rgb) {
  return `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('')}`;
}

/** Blends two colours in sRGB space. `weight` is how much of `target` to apply. */
export function mixColors(hex, target, weight) {
  const from = hexToRgb(hex);
  const to = hexToRgb(target);
  if (!from || !to) return hex;
  const w = Math.min(1, Math.max(0, weight));
  return toHex(from.map((channel, i) => channel + (to[i] - channel) * w));
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Picks black or white text for a user-chosen background colour, so category
 * badges stay legible on light colours such as amber. 0.179 is the luminance
 * where contrast against black and white is equal, so this always returns the
 * higher-contrast option.
 */
export function readableTextColor(hex, dark = '#000', light = '#fff') {
  return relativeLuminance(hex) > 0.179 ? dark : light;
}

const DARK_FLOOR = 0.32;
const LIGHT_CEILING = 0.55;

/**
 * Adapts a user-chosen category colour so it stays visible as a foreground
 * accent (icon, dot, chart slice) on the current theme's surface: dark colours
 * are lifted toward white on dark backgrounds, very light ones are deepened on
 * light backgrounds. Colours that already read well are returned untouched.
 */
export function adaptAccent(color, theme = 'light') {
  if (!hexToRgb(color)) return color;
  const lift = theme === 'dark';
  const target = lift ? '#ffffff' : '#000000';
  let current = color;

  for (let step = 0; step < 8; step += 1) {
    const luminance = relativeLuminance(current);
    if (lift ? luminance >= DARK_FLOOR : luminance <= LIGHT_CEILING) break;
    current = mixColors(current, target, 0.12);
  }
  return current;
}
