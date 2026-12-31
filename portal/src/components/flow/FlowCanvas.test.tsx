import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { FlowCanvas } from './FlowCanvas';

const Empty = () => null;
const screens = {
  a: { manifest: { id: 'a', title: 'A', group: 'new' as const, description: '', source: null, hotspots: [{ id: 'go', label: 'Go' }] }, Component: Empty },
  b: { manifest: { id: 'b', title: 'B', group: 'new' as const, description: '', source: null, hotspots: [] }, Component: Empty },
  c: { manifest: { id: 'c', title: 'C', group: 'new' as const, description: '', source: null, hotspots: [] }, Component: Empty },
};
const base = { id: 'demo', name: 'Demo', description: '', startScreenId: 'a', screenIds: ['a', 'b'], edges: [] };

it('adds a connection with the selected hotspot and target', () => {
  const onChange = vi.fn();
  render(<FlowCanvas flow={base} screens={screens} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Source screen'), { target: { value: 'a' } });
  fireEvent.change(screen.getByLabelText('Hotspot'), { target: { value: 'go' } });
  fireEvent.change(screen.getByLabelText('Target screen'), { target: { value: 'b' } });
  fireEvent.click(screen.getByRole('button', { name: /add connection/i }));
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b', label: 'Go' }],
  }));
});

it('removes an existing connection and adds a screen to the flow', () => {
  const onChange = vi.fn();
  const flow = { ...base, edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b', label: 'Go' }] };
  render(<FlowCanvas flow={flow} screens={screens} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Remove connection a::go' }));
  expect(onChange.mock.calls[0][0].edges).toEqual([]);
  fireEvent.change(screen.getByLabelText('Add screen'), { target: { value: 'c' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add screen to flow' }));
  expect(onChange.mock.calls[1][0].screenIds).toEqual(['a', 'b', 'c']);
});

it('replaces an existing hotspot connection instead of duplicating it', () => {
  const onChange = vi.fn();
  const flow = { ...base, screenIds: ['a', 'b', 'c'], edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b', label: 'Go' }] };
  render(<FlowCanvas flow={flow} screens={screens} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Target screen'), { target: { value: 'c' } });
  fireEvent.click(screen.getByRole('button', { name: /add connection/i }));
  expect(onChange.mock.calls[0][0].edges).toEqual([{ id: 'a::go', from: 'a', hotspot: 'go', to: 'c', label: 'Go' }]);
});

it('resets the hotspot when the source screen changes and disables add when none exist', () => {
  const onChange = vi.fn();
  render(<FlowCanvas flow={base} screens={screens} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Source screen'), { target: { value: 'b' } });
  expect(screen.getByLabelText('Hotspot')).toBeDisabled();
  expect(screen.getByRole('button', { name: /add connection/i })).toBeDisabled();
});

it('defaults the source to the first screen with hotspots and the target to another screen', () => {
  render(<FlowCanvas flow={{ ...base, screenIds: ['b', 'a'] }} screens={screens} onChange={vi.fn()} />);
  expect(screen.getByLabelText('Source screen')).toHaveValue('a');
  expect(screen.getByLabelText('Hotspot')).toHaveValue('go');
  expect(screen.getByLabelText('Target screen')).toHaveValue('b');
});

it('lists connections as from.hotspot to target', () => {
  const flow = { ...base, edges: [{ id: 'a::go', from: 'a', hotspot: 'go', to: 'b', label: 'Go' }] };
  render(<FlowCanvas flow={flow} screens={screens} onChange={vi.fn()} />);
  expect(screen.getByText('a.go → b')).toBeInTheDocument();
});

it('persists a dragged node only on pointer up', () => {
  const onChange = vi.fn();
  render(<FlowCanvas flow={base} screens={screens} onChange={onChange} />);
  const node = screen.getByRole('button', { name: 'Select A' });
  fireEvent.pointerDown(node, { pointerId: 1, clientX: 100, clientY: 100 });
  fireEvent.pointerMove(node, { pointerId: 1, clientX: 130, clientY: 150 });
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.pointerUp(node, { pointerId: 1, clientX: 130, clientY: 150 });
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0][0].layout.a).toEqual({ x: 62, y: 82 });
});

it('shows validation errors for the flow', () => {
  const flow = { ...base, edges: [{ id: 'a::go', from: 'a', hotspot: 'missing', to: 'b' }] };
  render(<FlowCanvas flow={flow} screens={screens} onChange={vi.fn()} />);
  expect(screen.getByRole('alert')).toHaveTextContent('unknown hotspot "missing"');
});

it('draws labels for edges that share endpoints at distinct positions', () => {
  const dense = {
    ...screens,
    a: { ...screens.a, manifest: { ...screens.a.manifest, hotspots: [{ id: 'go', label: 'Go' }, { id: 'next', label: 'Next' }] } },
  };
  const flow = {
    ...base,
    screenIds: ['a', 'b'],
    edges: [
      { id: 'a::go', from: 'a', hotspot: 'go', to: 'b' },
      { id: 'a::next', from: 'a', hotspot: 'next', to: 'b' },
    ],
  };
  const { container } = render(<FlowCanvas flow={flow} screens={dense} onChange={vi.fn()} />);
  const labels = [...container.querySelectorAll<HTMLElement>('[data-edge-label]')];
  expect(labels.map(label => label.textContent)).toEqual(['go', 'next']);
  const positions = labels.map(label => `${label.style.left},${label.style.top}`);
  expect(new Set(positions).size).toBe(2);
});
