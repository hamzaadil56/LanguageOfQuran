import { existsSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { flowDefinitionSchema } from './schemas';
import { loadScreens } from './screens';
import { resolveEdge, validateFlow } from './flowGraph';

const repoRoot = path.resolve(process.cwd(), '..');
const screens = loadScreens();
const flowModules = import.meta.glob('../flows/*.json', { eager: true, import: 'default' });
const flows = Object.values(flowModules).map(raw => flowDefinitionSchema.parse(raw));

afterEach(() => cleanup());

it('registers exactly the 34 expected screens with existing sources', () => {
  expect(Object.keys(screens).sort()).toEqual([
    'course-map', 'course-map-empty', 'course-map-error', 'course-map-loading',
    'dua', 'language', 'lesson-classification', 'lesson-comparison', 'lesson-diagram',
    'lesson-error', 'lesson-explanation', 'lesson-explore-collection',
    'lesson-feedback-correct', 'lesson-feedback-incorrect', 'lesson-fill-blank',
    'lesson-image-question', 'lesson-listening', 'lesson-loading', 'lesson-matching',
    'lesson-mcq', 'lesson-ordering', 'lesson-result', 'lesson-scenario', 'lesson-speaking',
    'lesson-toast', 'lesson-word-selection', 'plan', 'question-age',
    'question-education', 'question-name', 'question-profession', 'question-reason',
    'splash', 'ustad',
  ]);
  for (const entry of Object.values(screens)) {
    if (entry.manifest.source) {
      expect(existsSync(path.resolve(repoRoot, entry.manifest.source)), `${entry.manifest.id}: ${entry.manifest.source}`).toBe(true);
    }
  }
});

it('renders every declared hotspot marker and no undeclared markers', () => {
  for (const entry of Object.values(screens)) {
    const { container } = render(createElement(entry.Component, { onHotspot: () => {} }));
    const rendered = new Set(
      Array.from(container.querySelectorAll('[data-hotspot]')).map(el => el.getAttribute('data-hotspot')),
    );
    expect(rendered, entry.manifest.id).toEqual(new Set(entry.manifest.hotspots.map(h => h.id)));
    cleanup();
  }
});

it('ships valid flows with the expected starts and key edges', () => {
  expect(flows.map(f => f.id).sort()).toEqual(['activity-tour', 'lesson-huruf', 'onboarding']);
  for (const flow of flows) expect(validateFlow(flow, screens), flow.id).toEqual([]);
  const onboarding = flows.find(f => f.id === 'onboarding')!;
  const lesson = flows.find(f => f.id === 'lesson-huruf')!;
  const tour = flows.find(f => f.id === 'activity-tour')!;
  expect(onboarding.startScreenId).toBe('splash');
  expect(resolveEdge(onboarding, 'splash', 'continue')?.to).toBe('language');
  expect(resolveEdge(onboarding, 'dua', 'continue')?.to).toBe('course-map');
  expect(lesson.startScreenId).toBe('lesson-mcq');
  expect(resolveEdge(lesson, 'course-map', 'start')?.to).toBe('lesson-mcq');
  expect(resolveEdge(lesson, 'lesson-toast', 'next')?.to).toBe('lesson-result');
  expect(resolveEdge(tour, 'lesson-scenario', 'submit')?.to).toBe('lesson-toast');
  expect(tour.screenIds).toContain('lesson-speaking');
});
