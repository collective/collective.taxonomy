import type { APIRequestContext, Page } from '@playwright/test';

import { login } from '../tests/login';
import { setup, teardown } from '../tests/reset-fixture';

const LAYER = 'tutorial_backend.TUTORIAL';

/** Resets the site of tutorial_backend.py and logs in as its owner. */
export async function openSite(
  page: Page,
  request: APIRequestContext,
  baseURL: string | undefined,
) {
  const apiURL = (baseURL || '').replace(/\/$/, '');
  await teardown(request, apiURL, LAYER);
  await setup(request, apiURL, LAYER);
  await login(page);
}

export async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}

export async function addTaxonomy(
  page: Page,
  title: string,
  description: string,
) {
  await page.locator('#form-widgets-taxonomy').fill(title);
  await page.locator('#form-widgets-field_title').fill(title);
  await page.locator('#form-widgets-field_description').fill(description);
}
