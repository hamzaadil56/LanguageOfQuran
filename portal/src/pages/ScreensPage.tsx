import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PhoneThumbnail } from '../components/PhoneThumbnail';
import { loadScreens, SCREEN_GROUP_LABELS, screenList } from '../lib/screens';
import type { ScreenManifest } from '../lib/schemas';
import type { ScreenEntry } from '../lib/types';

const GROUP_ORDER: ScreenManifest['group'][] = ['onboarding', 'course', 'lesson', 'new'];

function matchesQuery(entry: ScreenEntry, query: string): boolean {
  const { id, title, description } = entry.manifest;
  return [title, id, description].some(value => value.toLowerCase().includes(query));
}

export default function ScreensPage() {
  const screens = useMemo(() => screenList(loadScreens()), []);
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const visible = normalizedQuery
    ? screens.filter(entry => matchesQuery(entry, normalizedQuery))
    : screens;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-sans text-24 font-bold leading-body text-on-canvas">Screens</h1>
          <p className="font-sans text-14 leading-body text-on-canvas-muted">
            {screens.length} screens mirrored from LOQ mobile and new designs.
          </p>
        </div>
        <input
          type="search"
          aria-label="Filter screens"
          placeholder="Filter screens"
          value={query}
          onChange={event => setQuery(event.target.value)}
          className="min-h-11 w-full rounded-md border border-canvas-border bg-canvas-surface px-3 font-sans text-14 text-on-canvas md:w-72"
        />
      </header>

      {visible.length === 0 ? (
        <p className="font-sans text-14 text-on-canvas-muted">No screens match this filter.</p>
      ) : null}

      {GROUP_ORDER.map(group => {
        const entries = visible.filter(entry => entry.manifest.group === group);
        if (entries.length === 0) return null;
        const headingId = `group-${group}`;
        return (
          <section key={group} aria-labelledby={headingId} className="flex flex-col gap-4">
            <h2 id={headingId} className="font-sans text-18 font-semibold leading-body text-on-canvas">
              {SCREEN_GROUP_LABELS[group]}
            </h2>
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {entries.map(({ manifest, Component }) => (
                <li key={manifest.id}>
                  <Link
                    to={`/screens/${manifest.id}`}
                    className="flex flex-col gap-4 rounded-lg border border-canvas-border bg-canvas-surface p-4 shadow-sm transition hover:border-primary-border"
                  >
                    <PhoneThumbnail>
                      <Component onHotspot={() => undefined} />
                    </PhoneThumbnail>
                    <div className="flex flex-col gap-2">
                      <span className="font-sans text-16 font-semibold leading-body text-on-canvas">{manifest.title}</span>
                      <span className="font-mono text-12 leading-body text-on-canvas-muted">{manifest.id}</span>
                      <div className="flex flex-wrap gap-2 font-sans text-12 font-semibold leading-body">
                        <span className="rounded-full bg-canvas-alt px-2 py-0.5 text-on-canvas">
                          {manifest.hotspots.length} {manifest.hotspots.length === 1 ? 'hotspot' : 'hotspots'}
                        </span>
                        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-on-canvas">
                          {manifest.source ? 'Copied from mobile' : 'New'}
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
