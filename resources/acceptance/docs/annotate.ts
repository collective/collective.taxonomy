import type { Locator, Page } from '@playwright/test';

type Side = 'left' | 'right' | 'top' | 'bottom';

export type Mark = {
  /** One element, or several that share a frame. */
  target: Locator | Locator[];
  /** Draws an arrow that comes from this side. */
  arrow?: Side;
  /** Where a vertical arrow meets the frame, from 0 (left) to 1 (right). */
  at?: number;
  /** Text at the tail of the arrow. */
  label?: string;
  /** Alignment of the text with a vertical arrow. */
  align?: 'start' | 'middle';
  /** Length of the arrow in pixels. */
  length?: number;
  /** Space between the target and its frame in pixels. */
  padding?: number;
};

const OVERLAY_ID = 'tutorial-marks';

async function boundingBox(targets: Locator[]) {
  const boxes = [];
  for (const target of targets) {
    const box = await target.boundingBox();
    if (!box) throw new Error(`Not visible: ${target}`);
    boxes.push(box);
  }
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
}

/** Takes a screenshot with a red frame around each target. */
export async function screenshot(page: Page, path: string, marks: Mark[] = []) {
  const shapes = [];
  for (const { target, ...mark } of marks) {
    const box = await boundingBox([target].flat());
    shapes.push({
      padding: 4,
      length: 70,
      align: 'middle',
      at: 0.5,
      ...mark,
      box,
    });
  }
  await page.evaluate(
    ([id, items]) => {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.id = id;
      svg.setAttribute(
        'style',
        'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;pointer-events:none',
      );
      const add = (name: string, attrs: Record<string, string | number>) => {
        const node = document.createElementNS(ns, name);
        for (const [key, value] of Object.entries(attrs)) {
          node.setAttribute(key, String(value));
        }
        svg.appendChild(node);
        return node;
      };
      const red = '#e00000';
      for (const { box, padding, length, arrow, label, align, at } of items) {
        const x = box.x - padding;
        const y = box.y - padding;
        const w = box.width + 2 * padding;
        const h = box.height + 2 * padding;
        add('rect', {
          x,
          y,
          width: w,
          height: h,
          rx: 3,
          fill: 'none',
          stroke: red,
          'stroke-width': 3,
        });
        if (!arrow) continue;
        const [dx, dy] = {
          left: [-1, 0],
          right: [1, 0],
          top: [0, -1],
          bottom: [0, 1],
        }[arrow];
        const tipX = dx === 0 ? x + w * at : x + w / 2 + dx * (w / 2 + 5);
        const tipY = y + h / 2 + dy * (h / 2 + 5);
        const tailX = tipX + dx * length;
        const tailY = tipY + dy * length;
        add('line', {
          x1: tailX,
          y1: tailY,
          x2: tipX + dx * 10,
          y2: tipY + dy * 10,
          stroke: red,
          'stroke-width': 3,
        });
        const baseX = tipX + dx * 14;
        const baseY = tipY + dy * 14;
        add('polygon', {
          points: [
            [tipX, tipY],
            [baseX + dy * 7, baseY + dx * 7],
            [baseX - dy * 7, baseY - dx * 7],
          ].join(' '),
          fill: red,
        });
        if (!label) continue;
        const text = add('text', {
          x: tailX + dx * 8,
          y: tailY + (dy === 0 ? 6 : dy > 0 ? 20 : -8),
          'text-anchor': dx === 0 ? align : dx > 0 ? 'start' : 'end',
          fill: red,
          stroke: '#fff',
          'stroke-width': 5,
          'paint-order': 'stroke',
          'font-family': 'Arial, sans-serif',
          'font-size': 17,
          'font-weight': 'bold',
        });
        text.textContent = label;
      }
      document.body.appendChild(svg);
    },
    [OVERLAY_ID, shapes] as const,
  );
  await page.screenshot({ path, animations: 'disabled' });
  await page.evaluate(
    (id) => document.getElementById(id)?.remove(),
    OVERLAY_ID,
  );
}
