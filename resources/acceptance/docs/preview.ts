/**
 * Records images/edit_taxonomy_data.gif, the preview in the README.
 *
 * Runs with `make docs-screenshots`, like tutorial.ts. Needs ffmpeg.
 */
import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { execFileSync, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { addTaxonomy, open, openSite } from './site';

const GIF = path.join(
  __dirname,
  '..',
  '..',
  '..',
  'images',
  'edit_taxonomy_data.gif',
);
const SIZE = { width: 1000, height: 686 };
// The toolbar ends 12 pixels left of the heading.
const MARGIN = { left: 12, top: 16 };
const CURSOR_ID = 'preview-cursor';

const GERMAN = ['Europa', 'Österreich', 'Frankreich', 'Deutschland', 'Asien'];

/** Collects screenshots and joins them to an animated GIF. */
class Recorder {
  private frames: { file: string; seconds: number }[] = [];
  private mouse = { x: 0, y: 0 };
  private clip = { x: 0, y: 0, ...SIZE };

  constructor(
    private page: Page,
    private dir: string,
  ) {}

  async start() {
    // Only the editor is in the picture. Without the messages above it, it
    // stays in place.
    await this.page.addStyleTag({
      content: `#portal-footer-wrapper { visibility: hidden }
        .portalMessage { display: none }`,
    });
    const heading = await this.page
      .locator('h1', { hasText: 'Edit taxonomy data' })
      .boundingBox();
    if (!heading) throw new Error('The editor is not visible');
    this.clip.x = heading.x - MARGIN.left;
    this.clip.y = heading.y - MARGIN.top;
    this.mouse = { x: this.clip.x + 420, y: this.clip.y + 300 };
    await this.page.evaluate((id) => {
      const cursor = document.createElement('div');
      cursor.id = id;
      cursor.innerHTML = `<svg width="18" height="26" viewBox="0 0 18 26">
        <path d="M1 1v20l5-5 3 8 4-2-3-7h7z" fill="#000" stroke="#fff"/></svg>`;
      cursor.style.cssText =
        'position:absolute;left:0;top:0;z-index:99999;pointer-events:none;line-height:0';
      document.body.appendChild(cursor);
    }, CURSOR_ID);
    await this.moveTo(this.mouse.x, this.mouse.y);
    await this.frame(0.8);
  }

  async frame(seconds: number) {
    const name = `${String(this.frames.length).padStart(4, '0')}.png`;
    const file = path.join(this.dir, name);
    await this.page.screenshot({
      path: file,
      clip: this.clip,
      caret: 'initial',
    });
    this.frames.push({ file, seconds });
  }

  private async moveTo(x: number, y: number) {
    this.mouse = { x, y };
    await this.page.mouse.move(x, y);
    await this.page.evaluate(
      ([id, left, top]) => {
        const cursor = document.getElementById(id as string);
        if (cursor) cursor.style.transform = `translate(${left}px, ${top}px)`;
      },
      [CURSOR_ID, x, y],
    );
  }

  async point(target: Locator) {
    const box = await target.boundingBox();
    if (!box) throw new Error(`Not visible: ${target}`);
    const from = { ...this.mouse };
    const to = {
      x: box.x + Math.min(box.width / 2, 40),
      // Low enough to leave the text of an input readable.
      y: box.y + box.height * 0.8,
    };
    const steps = 6;
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      const eased = t * t * (3 - 2 * t);
      await this.moveTo(
        from.x + (to.x - from.x) * eased,
        from.y + (to.y - from.y) * eased,
      );
      await this.frame(0.05);
    }
  }

  async click(target: Locator) {
    await this.point(target);
    await this.frame(0.2);
    await this.page.mouse.click(this.mouse.x, this.mouse.y);
    await this.frame(0.4);
  }

  async type(target: Locator, text: string) {
    await this.click(target);
    for (const character of text) {
      await this.page.keyboard.type(character);
      await this.frame(0.08);
    }
    await this.frame(0.3);
  }

  save(target: string) {
    const list = path.join(this.dir, 'frames.txt');
    const last = this.frames[this.frames.length - 1];
    writeFileSync(
      list,
      [...this.frames, last]
        .map(({ file, seconds }) => `file '${file}'\nduration ${seconds}\n`)
        .join(''),
    );
    execFileSync('ffmpeg', [
      ...['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list],
      '-filter_complex',
      'split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
      ...['-fps_mode', 'vfr', target],
    ]);
  }
}

test('Record the preview of the taxonomy editor', async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  test.skip(
    spawnSync('ffmpeg', ['-version']).status !== 0,
    'ffmpeg is missing',
  );
  await page.setViewportSize({ width: 1440, height: 1100 });
  await openSite(page, request, baseURL);
  const response = await page.request.patch('@registry', {
    headers: { Accept: 'application/json' },
    data: { 'plone.available_languages': ['en', 'de'] },
  });
  expect(response.ok()).toBeTruthy();

  await open(page, '@@taxonomy-settings');
  await page.locator('#form-buttons-add-taxonomy').click();
  await addTaxonomy(page, 'Taxonomy Test', '');
  await page.locator('#form-buttons-add').click();
  await page.locator('input[name="form.widgets.taxonomies:list"]').check();
  await page.locator('#form-buttons-edit_data_taxonomy').click();

  const terms = page.locator('.input-field > input:not(.identifier-input)');
  const inside = page.locator('button[title="Add a term inside this node"]');
  const sibling = page.locator('button[title="Add a node at the same level"]');
  const up = page.locator('button[title="Move node up"]');
  const languages = page.locator('select.form-select');
  await page.locator('.tree-view_children > button').waitFor();
  await page.waitForLoadState('networkidle');

  const recorder = new Recorder(page, testInfo.outputPath());
  await recorder.start();

  await recorder.click(page.locator('.tree-view_children > button'));
  await recorder.type(terms.nth(0), 'Europe');
  await recorder.click(sibling.nth(0));
  await recorder.type(terms.nth(1), 'Asia');
  await recorder.click(inside.nth(0));
  await recorder.type(terms.nth(1), 'France');
  await recorder.click(sibling.nth(1));
  await recorder.type(terms.nth(2), 'Germany');
  await recorder.click(sibling.nth(2));
  await recorder.type(terms.nth(3), 'Austria');
  await recorder.click(up.nth(3));
  await recorder.click(up.nth(2));
  await recorder.frame(0.8);

  await recorder.click(page.locator('input[type=checkbox]').first());
  await recorder.point(languages.first());
  await languages.first().selectOption('de');
  await recorder.frame(0.8);
  for (const [index, term] of GERMAN.entries()) {
    await recorder.type(terms.nth(index), term);
  }
  await recorder.click(page.locator('#form-buttons-save'));
  await expect(page.locator('body')).toContainText(
    'Your taxonomy has been saved with success',
  );
  await recorder.frame(2.5);
  recorder.save(GIF);
});
