/**
 * Walks through docs/tutorial.md and takes its screenshots.
 *
 * Start the backend with `make docs-backend-start`, then run
 * `make docs-screenshots`.
 */
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import path from 'node:path';

import { type Mark, screenshot } from './annotate';
import { addTaxonomy, open, openSite } from './site';

const IMAGES = path.join(__dirname, '..', '..', '..', 'docs', 'img');
const FIXTURES = path.join(__dirname, '..', 'fixtures');

const MUSEUMS = [
  ['Centraal Museum', 'https://www.centraalmuseum.nl/', 'Netherlands'],
  ['Zeeuws Museum', 'https://www.zeeuwsmuseum.nl/', 'Netherlands'],
  ['Kunsthal KAdE', 'http://www.kunsthalkade.nl/', 'Netherlands'],
  ['Louvre Museum', 'https://www.louvre.fr', 'France'],
];
const FILES: Record<string, string> = {
  'Centraal Museum': 'Centraal_Museum.png',
  'Zeeuws Museum': 'Zeeuws_Museum.png',
  'Kunsthal KAdE': 'Kunsthal_KAdE.png',
  'Louvre Museum': 'Musee_du_Louvre.png',
};

const CATEGORY = '#form-widgets-category-taxonomy_category';

async function shoot(page: Page, name: string, marks: Mark[] = []) {
  await screenshot(page, path.join(IMAGES, `${name}.png`), marks);
}

/** Scrolls so that the element is in the middle of the viewport. */
async function center(page: Page, selector: string) {
  await page
    .locator(selector)
    .first()
    .evaluate((node) =>
      node.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
}

async function openMenu(page: Page, menu: string, item: string) {
  await page.locator(`#plone-contentmenu-${menu} > a`).click();
  await expect(page.locator(item)).toBeVisible();
  await page.waitForTimeout(500);
}

async function openTab(page: Page, title: string) {
  const tab = page.locator('.autotoc-nav a', { hasText: title });
  await tab.click();
  return tab;
}

async function publish(page: Page) {
  await page.locator('#workflow-transition-publish').click();
  await expect(page.locator('body')).toContainText('Item state changed.');
}

async function fillNewsItem(page: Page, title: string, site: string) {
  await page.locator('#form-widgets-IDublinCore-title').fill(title);
  await page.locator('#form-widgets-IDublinCore-description').fill(site);
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(path.join(FIXTURES, FILES[title]));
}

async function saveAndPublish(page: Page) {
  await page.locator('#form-buttons-save').click();
  await expect(page.locator('body')).toContainText('Item created');
  await openMenu(page, 'workflow', '#workflow-transition-publish');
  await publish(page);
}

test('Take the tutorial screenshots', async ({ page, request, baseURL }) => {
  await openSite(page, request, baseURL);

  await test.step('Add taxonomy', async () => {
    const entry = '#content a.btn[href$="@@taxonomy-settings"]';
    await open(page, '@@overview-controlpanel');
    await center(page, entry);
    await shoot(page, 'add-taxonomy-001', [{ target: page.locator(entry) }]);

    await open(page, '@@taxonomy-settings');
    const add = page.locator('#form-buttons-add-taxonomy');
    await shoot(page, 'add-taxonomy-002', [{ target: add, arrow: 'bottom' }]);

    await add.click();
    await addTaxonomy(page, 'Category', 'Categorize your content type');
    await page.locator('#form-widgets-field_description').blur();
    await center(page, '#formfield-form-widgets-field_title');
    await shoot(page, 'add-taxonomy-003', [
      { target: page.locator('#form-widgets-taxonomy') },
      { target: page.locator('#form-widgets-field_title') },
      { target: page.locator('#form-widgets-field_description') },
    ]);

    const submit = page.locator('#form-buttons-add');
    await center(page, '#form-buttons-add');
    await shoot(page, 'add-taxonomy-004', [
      { target: submit, arrow: 'bottom' },
    ]);
    await submit.click();
  });

  await test.step('Add taxonomy data', async () => {
    await page.waitForLoadState('networkidle');
    const checkbox = page.locator('input[name="form.widgets.taxonomies:list"]');
    const edit = page.locator('#form-buttons-edit_data_taxonomy');
    await checkbox.check();
    await shoot(page, 'edit-taxonomy-data-001', [
      {
        target: [checkbox, page.locator('label', { hasText: 'Category' })],
        arrow: 'right',
        label: '1. check this',
      },
      { target: edit, arrow: 'bottom', label: '2. click here', length: 22 },
    ]);
    await edit.click();

    const start = page.locator('.tree-view_children > button');
    await start.waitFor();
    await shoot(page, 'edit-taxonomy-data-002', [
      { target: start, arrow: 'right', label: 'start clicking here' },
    ]);
    await start.click();

    const terms = page.locator('.input-field > input:not(.identifier-input)');
    const inside = page.locator('button[title="Add a term inside this node"]');
    const sibling = page.locator(
      'button[title="Add a node at the same level"]',
    );
    await center(page, '.input-field > input');
    await shoot(page, 'edit-taxonomy-data-003', [
      {
        target: terms.first(),
        arrow: 'top',
        label: 'Insert the category title here',
        length: 24,
        align: 'start',
      },
      {
        target: page.locator('.identifier-input').first(),
        arrow: 'bottom',
        label: 'Insert the desired identifier for the node here',
        length: 95,
      },
      {
        target: inside.first(),
        arrow: 'bottom',
        label: 'Add a new item in a sub-level',
        length: 50,
      },
      {
        target: sibling.first(),
        arrow: 'right',
        label: 'Add a new item in the same level',
      },
    ]);

    await terms.first().fill('Museums');
    await inside.last().click();
    await terms.last().fill('Netherlands');
    await sibling.last().click();
    await terms.last().fill('France');
    await sibling.last().click();
    await terms.last().fill('England');
    await sibling.first().click();
    await terms.last().fill('Companies');
    await inside.last().click();
    await terms.last().fill('Coca cola');
    await sibling.last().click();
    await terms.last().fill('Pepsi');
    const save = page.locator('#form-buttons-save');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await shoot(page, 'edit-taxonomy-data-004', [
      { target: save, arrow: 'bottom', length: 34 },
    ]);
    await save.click();
    await expect(page.locator('body')).toContainText(
      'Your taxonomy has been saved with success',
    );
  });

  await test.step('Enable behavior', async () => {
    const entry = '#content a.btn[href$="@@dexterity-types"]';
    await open(page, '@@overview-controlpanel');
    await center(page, entry);
    await shoot(page, 'enable-behavior-001', [{ target: page.locator(entry) }]);

    await open(page, '@@dexterity-types');
    const type =
      '#content a[href$="/News%20Item"], #content a[href$="/News Item"]';
    await center(page, type);
    await shoot(page, 'enable-behavior-002', [
      { target: page.locator(type).first(), arrow: 'right' },
    ]);

    await open(page, '@@dexterity-types/News%20Item');
    const behaviors = page.locator('#content a[href$="@@behaviors"]').first();
    await shoot(page, 'enable-behavior-003', [
      { target: behaviors, arrow: 'right' },
    ]);

    await behaviors.click();
    await page.waitForLoadState('networkidle');
    const id = '#form-widgets-collective-taxonomy-generated-category-0';
    await page.locator(id).check();
    await center(page, id);
    await shoot(page, 'enable-behavior-004', [
      {
        target: [page.locator(id), page.locator(`label[for="${id.slice(1)}"]`)],
        arrow: 'right',
      },
    ]);

    const apply = page.locator('#form-buttons-apply');
    await center(page, '#form-buttons-apply');
    await shoot(page, 'enable-behavior-005', [
      { target: apply, arrow: 'right' },
    ]);
    await apply.click();
    await expect(page.locator('body')).toContainText(
      'Behaviors successfully updated.',
    );
  });

  await test.step('Add categorized news items', async () => {
    await open(page, '');
    await openMenu(page, 'factories', '#folder');
    await shoot(page, 'create-portfolio-data-001', [
      { target: page.locator('#folder'), arrow: 'right' },
    ]);

    await open(page, '++add++Folder');
    const title = page.locator('#form-widgets-IDublinCore-title');
    await title.fill('Portfolio');
    await title.blur();
    await shoot(page, 'create-portfolio-data-002', [
      { target: title },
      {
        target: page.locator('#form-buttons-save'),
        arrow: 'bottom',
        length: 40,
      },
    ]);
    await page.locator('#form-buttons-save').click();
    await expect(page.locator('body')).toContainText('Item created');

    await open(page, 'portfolio');
    await openMenu(page, 'workflow', '#workflow-transition-publish');
    await shoot(page, 'create-portfolio-data-003', [
      { target: page.locator('#workflow-transition-publish') },
    ]);
    await publish(page);

    await open(page, 'portfolio');
    await openMenu(page, 'factories', '#news-item');
    await shoot(page, 'create-portfolio-data-004', [
      { target: page.locator('#news-item'), arrow: 'right' },
    ]);

    for (const [index, [name, site, country]] of MUSEUMS.entries()) {
      await open(page, 'portfolio/++add++News%20Item');
      await fillNewsItem(page, name, site);
      const tab = await openTab(page, 'Categorization');
      if (index === 0) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await shoot(page, 'create-portfolio-data-005', [{ target: tab }]);
      }
      const from = page.locator(`${CATEGORY}-from`);
      const move = page.locator('button[value="→"]');
      const label = `Museums » ${country}`;
      await from.selectOption({ label });
      if (index === 0) {
        await center(page, `${CATEGORY}-from`);
        await shoot(page, 'create-portfolio-data-006', [
          {
            target: from,
            arrow: 'bottom',
            label: '1. select the category',
            length: 34,
            at: 0.95,
          },
          { target: move, arrow: 'top', label: '2. click this button' },
        ]);
      }
      await move.click();
      await saveAndPublish(page);
    }
  });

  await test.step('Add a view to show the portfolio', async () => {
    await open(page, 'portal_types/Folder/manage_propertiesForm');
    const methods = page.locator('[name^="view_methods:"]');
    const value = (await methods.inputValue()).trim();
    await methods.fill(`${value}\nportfolio`);
    await center(page, '[name^="view_methods:"]');
    await shoot(page, 'add-portfolio-view-001', [
      { target: methods, arrow: 'left' },
    ]);

    const save = page.locator('[name="manage_editProperties:method"]');
    await center(page, '[name="manage_editProperties:method"]');
    await shoot(page, 'add-portfolio-view-002', [
      { target: save, arrow: 'right' },
    ]);
    await save.click();
    await page.waitForLoadState('networkidle');

    await open(page, 'portfolio');
    const view = '#plone-contentmenu-display-portfolio';
    await openMenu(page, 'display', view);
    await shoot(page, 'add-portfolio-view-003', [
      { target: page.locator(view), arrow: 'right' },
    ]);
    await page.locator(view).click();
    await expect(page.locator('body')).toContainText('Filters:');
    await open(page, 'portfolio');
    await shoot(page, 'add-portfolio-view-004');
  });
});
