import { describe, expect, it } from 'vitest';
import { labelWidth, LABEL_HEIGHT, placeEdgeLabels, type LabelEdge, type LabelObstacle } from './edgeLabels';

function boxOf(text: string, center: { x: number; y: number }): LabelObstacle {
  const width = labelWidth(text);
  return { x: center.x - width / 2, y: center.y - LABEL_HEIGHT / 2, width, height: LABEL_HEIGHT };
}

function overlaps(a: LabelObstacle, b: LabelObstacle): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

describe('placeEdgeLabels', () => {
  it('keeps labels of edges that share a midpoint from stacking', () => {
    const edges: LabelEdge[] = [
      { id: 'a::submit', text: 'submit', x1: 0, y1: 0, x2: 200, y2: 200 },
      { id: 'b::submit', text: 'submit', x1: 0, y1: 200, x2: 200, y2: 0 },
      { id: 'c::exit', text: 'exit', x1: 0, y1: 100, x2: 200, y2: 100 },
    ];
    const centers = placeEdgeLabels(edges, []);
    const boxes = edges.map(edge => boxOf(edge.text, centers[edge.id]));
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        expect(overlaps(boxes[i], boxes[j])).toBe(false);
      }
    }
  });

  it('avoids node cards when an unobstructed spot exists on the edge', () => {
    const obstacles: LabelObstacle[] = [{ x: 90, y: -20, width: 120, height: 40 }];
    const edges: LabelEdge[] = [{ id: 'a::next', text: 'next', x1: 0, y1: 0, x2: 200, y2: 0 }];
    const center = placeEdgeLabels(edges, obstacles)['a::next'];
    expect(overlaps(boxOf('next', center), obstacles[0])).toBe(false);
  });

  it('places an isolated edge label at the midpoint', () => {
    const centers = placeEdgeLabels([{ id: 'a::go', text: 'go', x1: 0, y1: 0, x2: 200, y2: 0 }], []);
    expect(centers['a::go']).toEqual({ x: 100, y: 0 });
  });

  it('is deterministic for the same input', () => {
    const edges: LabelEdge[] = [
      { id: 'a::x', text: 'submit', x1: 0, y1: 0, x2: 100, y2: 100 },
      { id: 'b::x', text: 'submit', x1: 0, y1: 100, x2: 100, y2: 0 },
    ];
    expect(placeEdgeLabels(edges, [])).toEqual(placeEdgeLabels(edges, []));
  });
});
