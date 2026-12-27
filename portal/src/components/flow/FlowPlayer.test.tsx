import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { ScreenProps, ScreenEntry } from '../../lib/types';
import type { FlowDefinition } from '../../lib/schemas';
import { FlowPlayer } from './FlowPlayer';

const ScreenA = ({ onHotspot }: ScreenProps) => (
  <div>
    <p>Screen A</p>
    <button type="button" data-hotspot="go" onClick={() => onHotspot('go')}>Go to B</button>
    <button type="button" data-hotspot="dead" onClick={() => onHotspot('dead')}>Dead button</button>
  </div>
);
const ScreenB = ({ onHotspot }: ScreenProps) => (
  <div>
    <p>Screen B</p>
    <button type="button" data-hotspot="backish" onClick={() => onHotspot('go')}>Stay B</button>
  </div>
);
const screens: Record<string, ScreenEntry> = {
  a: { manifest: { id: 'a', title: 'A', group: 'new', description: '', source: null, hotspots: [{ id: 'go', label: 'Go' }, { id: 'dead', label: 'Dead hotspot' }] }, Component: ScreenA },
  b: { manifest: { id: 'b', title: 'B', group: 'new', description: '', source: null, hotspots: [{ id: 'go', label: 'Go' }] }, Component: ScreenB },
};
const flow: FlowDefinition = {
  id: 'demo', name: 'Demo flow', description: '', startScreenId: 'a',
  screenIds: ['a', 'b'], edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b' }],
};

it('navigates hotspots, supports back/restart, and reports unconnected hotspots', () => {
  render(<FlowPlayer flow={flow} screens={screens} />);
  expect(screen.getByText('Screen A')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Dead button' }));
  expect(screen.getByRole('status')).toHaveTextContent('No connection for "Dead hotspot" in this flow.');
  expect(screen.getByText('Screen A')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Go to B' }));
  expect(screen.getByText('Screen B')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByText('Screen A')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Go to B' }));
  fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
  expect(screen.getByText('Screen A')).toBeInTheDocument();
});

it('shows an alert for an edge to an unregistered screen without crashing', () => {
  const brokenFlow: FlowDefinition = {
    ...flow,
    screenIds: ['a', 'c'],
    edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'c' }],
  };
  render(<FlowPlayer flow={brokenFlow} screens={screens} />);
  fireEvent.click(screen.getByRole('button', { name: 'Go to B' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Screen "c" is not registered.');
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByText('Screen A')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('toggles theme, hotspot outlines, and honours an initial screen', () => {
  const { container } = render(<FlowPlayer flow={flow} screens={screens} initialScreenId="b" initialTheme="dark" />);
  expect(screen.getByText('Screen B')).toBeInTheDocument();
  expect(container.querySelector('[data-theme="dark"]')).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /light preview/i }));
  expect(container.querySelector('[data-theme="light"]')).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Hotspots' }));
  expect(container.querySelector('[data-show-hotspots="true"]')).not.toBeNull();
});
