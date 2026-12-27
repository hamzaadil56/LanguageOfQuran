// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('../styles.css', import.meta.url)), 'utf8');
const compact = css.replace(/\s+/g, '');

describe('LOQ portal tokens', () => {
  it('defines light and dark semantic tokens', () => {
    for (const pair of ['--loq-brand:#14213D', '--loq-accent:#FCA311', '--loq-canvas:#F7F4EC']) {
      expect(compact).toContain(pair);
    }
    expect(css).toContain("[data-theme='dark']");
    expect(compact).toContain('--loq-canvas:#081425');
  });

  it('maps Tailwind utilities to the scoped LOQ variables', () => {
    expect(css).toContain('@theme inline');
    expect(css).toContain('--color-canvas: var(--loq-canvas)');
    expect(css).toContain('--color-accent: var(--loq-accent)');
    expect(css).toContain('--font-arabic:');
  });
});
