export interface LabelEdge {
  id: string;
  text: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface LabelObstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LabelCenter {
  x: number;
  y: number;
}

export const LABEL_HEIGHT = 18;

const LABEL_CHAR_WIDTH = 7.2;
const LABEL_PADDING = 12;
const POSITIONS = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8];
const OFFSETS = [0, 12, -12, 24, -24, 36, -36, 48, -48, 60, -60, 72, -72];

export function labelWidth(text: string): number {
  return Math.ceil(text.length * LABEL_CHAR_WIDTH) + LABEL_PADDING;
}

function overlapArea(a: LabelObstacle, b: LabelObstacle): number {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

export function placeEdgeLabels(
  edges: LabelEdge[],
  obstacles: LabelObstacle[],
): Record<string, LabelCenter> {
  const placed: LabelObstacle[] = [];
  const result: Record<string, LabelCenter> = {};

  for (const edge of edges) {
    const width = labelWidth(edge.text);
    const dx = edge.x2 - edge.x1;
    const dy = edge.y2 - edge.y1;
    const length = Math.hypot(dx, dy);
    const nx = length === 0 ? 0 : -dy / length;
    const ny = length === 0 ? -1 : dx / length;

    let best: { center: LabelCenter; box: LabelObstacle; cost: [number, number, number] } | null = null;
    for (const t of POSITIONS) {
      for (const offset of OFFSETS) {
        const cx = edge.x1 + dx * t + nx * offset;
        const cy = edge.y1 + dy * t + ny * offset;
        const box = { x: cx - width / 2, y: cy - LABEL_HEIGHT / 2, width, height: LABEL_HEIGHT };
        const labelOverlap = placed.reduce((sum, other) => sum + overlapArea(box, other), 0);
        const nodeOverlap = obstacles.reduce((sum, node) => sum + overlapArea(box, node), 0);
        const cost: [number, number, number] = [labelOverlap > 0 ? 1 : 0, labelOverlap, nodeOverlap];
        if (!best || compareCost(cost, best.cost) < 0) {
          best = { center: { x: cx, y: cy }, box, cost };
        }
        if (cost[0] === 0 && cost[2] === 0) break;
      }
      if (best && best.cost[0] === 0 && best.cost[2] === 0) break;
    }

    if (!best) continue;
    placed.push(best.box);
    result[edge.id] = best.center;
  }

  return result;
}

function compareCost(a: [number, number, number], b: [number, number, number]): number {
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}
