// Design tokens: the one place colors are defined. Every value is a step from
// Radix Colors v3 (https://www.radix-ui.com/colors), no hand-picked hex.
// Brand hue: tomato. Neutral: sand. Semantic: red, amber, green.
// scripts/build-tokens.ts writes these to src/tokens.css as CSS variables;
// native or mini program shells can import this object directly.

export const radix = {
  sand: ['#fdfdfc', '#f9f9f8', '#f1f0ef', '#e9e8e6', '#e2e1de', '#dad9d6', '#cfceca', '#bcbbb5', '#8d8d86', '#82827c', '#63635e', '#21201c'],
  tomato: ['#fffcfc', '#fff8f7', '#feebe7', '#ffdcd3', '#ffcdc2', '#fdbdaf', '#f5a898', '#ec8e7b', '#e54d2e', '#dd4425', '#d13415', '#5c271f'],
  red: ['#fffcfc', '#fff7f7', '#feebec', '#ffdbdc', '#ffcdce', '#fdbdbe', '#f4a9aa', '#eb8e90', '#e5484d', '#dc3e42', '#ce2c31', '#641723'],
  amber: ['#fefdfb', '#fefbe9', '#fff7c2', '#ffee9c', '#fbe577', '#f3d673', '#e9c162', '#e2a336', '#ffc53d', '#ffba18', '#ab6400', '#4f3422'],
  green: ['#fbfefc', '#f4fbf6', '#e6f6eb', '#d6f1df', '#c4e8d1', '#adddc0', '#8eceaa', '#5bb98b', '#30a46c', '#2b9a66', '#218358', '#193b2d'],
  sandDark: ['#111110', '#191918', '#222221', '#2a2a28', '#31312e', '#3b3a37', '#494844', '#62605b', '#6f6d66', '#7c7b74', '#b5b3ad', '#eeeeec'],
  tomatoDark: ['#181111', '#1f1513', '#391714', '#4e1511', '#5e1c16', '#6e2920', '#853a2d', '#ac4d39', '#e54d2e', '#ec6142', '#ff977d', '#fbd3cb'],
  amberDark: ['#16120c', '#1d180f', '#302008', '#3f2700', '#4d3000', '#5c3d05', '#714f19', '#8f6424', '#ffc53d', '#ffd60a', '#ffca16', '#ffe7b3'],
  greenDark: ['#0e1512', '#121b17', '#132d21', '#113b29', '#174933', '#20573e', '#28684a', '#2f7c57', '#30a46c', '#33b074', '#3dd68c', '#b1f1cb'],
} as const;

const s = (scale: readonly string[], step: number) => scale[step - 1];
const { sand, tomato, red, amber, green, sandDark, tomatoDark, amberDark, greenDark } = radix;

/** Light theme: the editor, word pages and static pages. */
export const light = {
  paper: s(sand, 2), card: s(sand, 1), hover: s(sand, 3), line: s(sand, 6), 'line-strong': s(sand, 7),
  ink: s(sand, 12), 'ink-2': s(sand, 11), guess: s(sand, 9),
  stress: s(tomato, 11), 'stress-bg': s(tomato, 3), 'stress-hover': s(tomato, 12), 'stress-line': s(tomato, 6),
  say: s(sand, 12), pair: s(sand, 12), flag: s(amber, 12), 'flag-bg': s(amber, 3),
  ok: s(green, 12), 'ok-bg': s(green, 3), error: s(red, 11), focus: s(tomato, 8),
} as const;

/** Dark theme: the prompter and the preview of it. */
export const dark = {
  bg: s(sandDark, 1), panel: s(sandDark, 2), btn: s(sandDark, 3), 'btn-hover': s(sandDark, 4), line: s(sandDark, 6),
  ink: s(sandDark, 12), 'ink-2': s(sandDark, 11), muted: s(sandDark, 9),
  stress: s(tomatoDark, 11), 'stress-bg': s(tomatoDark, 3), say: s(sandDark, 11),
  warn: s(amberDark, 11), ok: s(greenDark, 11), error: s(tomatoDark, 11),
} as const;

export const type = {
  font: 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif',
  read: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, "Songti SC", serif',
  ipa: '"Charis SIL", "Doulos SIL", "Lucida Sans Unicode", "Segoe UI", sans-serif',
} as const;

export const layout = { radius: '10px', wide: '1480px' } as const;

/** WCAG relative-luminance contrast ratio between two hex colors. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** CSS variables for the web shell. */
export function toCss(): string {
  const vars = [
    ...Object.entries(light).map(([k, v]) => `  --${k}: ${v};`),
    ...Object.entries(dark).map(([k, v]) => `  --dark-${k}: ${v};`),
    ...Object.entries(type).map(([k, v]) => `  --${k}: ${v};`),
    ...Object.entries(layout).map(([k, v]) => `  --${k}: ${v};`),
  ];
  return `/* Generated from src/core/tokens.ts by scripts/build-tokens.ts. Do not edit. Palette: Radix Colors v3. */\n:root {\n${vars.join('\n')}\n  color-scheme: light;\n}\n`;
}
