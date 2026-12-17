// Regression tests for the calisthenics app.
// Every feature that works today gets a test here, so a change in one place
// cannot quietly break another. Add a test for each new feature or fixed bug.
import { test, expect } from '@playwright/test';
import { watchErrors, compareBaseline } from './helpers.mjs';

const tab = (page, v) => page.locator(`#tabs .tab[data-v="${v}"]`).click();

test.describe('app basics', () => {
  test('loads with no JavaScript errors', async ({ page }) => {
    const err = watchErrors(page);
    await page.goto('/');
    await expect(page.locator('#tabs .tab')).toHaveCount(4);
    await page.waitForTimeout(1000);
    err.check();
  });

  test('every tab opens with no errors', async ({ page }) => {
    const err = watchErrors(page);
    await page.goto('/');
    for (const [v, sec] of [['plan', '#v-plan'], ['ses', '#v-ses'], ['tmr', '#v-tmr'], ['lib', '#v-lib']]) {
      await tab(page, v);
      await expect(page.locator(sec)).toBeVisible();
      await expect(page.locator(`#tabs .tab[data-v="${v}"]`)).toHaveAttribute('aria-pressed', 'true');
    }
    err.check();
  });
});

test.describe('library', () => {
  test('search finds an exercise and opens it in its ladder', async ({ page }) => {
    const err = watchErrors(page);
    await page.goto('/');
    await page.locator('#q').fill('pull');
    const first = page.locator('#qres li button').first();
    await expect(first).toBeVisible();
    await first.click();
    await expect(page.locator('#llad')).toBeVisible();
    await expect(page.locator('#llad .step').first()).toBeVisible();
    err.check();
  });

  test('search with no match says so', async ({ page }) => {
    await page.goto('/');
    await page.locator('#q').fill('zzzzqq');
    await expect(page.locator('#qres .none')).toBeVisible();
  });
});

test.describe('timer', () => {
  // start every timer test from a known 4-second setting
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('cal-timer', JSON.stringify({ h: 0, m: 0, s: 4, run: null, rec: [] }));
        sessionStorage.setItem('seeded', '1');
      }
    });
    await page.goto('/');
    await tab(page, 'tmr');
  });

  test('start, pause holds the time, resume counts down again', async ({ page }) => {
    const err = watchErrors(page);
    await page.locator('#tgo').click();
    await expect(page.locator('#tdig')).toBeVisible();
    await expect(page.locator('#tpp')).toHaveText('השהה');

    await page.locator('#tpp').click();
    await expect(page.locator('#tpp')).toHaveText('המשך');
    const frozen = await page.locator('#tdig').textContent();
    await page.waitForTimeout(1500);
    await expect(page.locator('#tdig'), 'paused timer must not move').toHaveText(frozen);

    await page.locator('#tpp').click();
    await expect(page.locator('#tpp')).toHaveText('השהה');
    await expect(page.locator('#tdig'), 'resumed timer must count down').not.toHaveText(frozen, { timeout: 2500 });
    err.check();
  });

  test('a paused timer stays paused after the app is reopened', async ({ page }) => {
    await page.locator('#tgo').click();
    await page.locator('#tpp').click();
    const frozen = await page.locator('#tdig').textContent();
    await page.reload();
    await tab(page, 'tmr');
    await expect(page.locator('#tpp')).toHaveText('המשך');
    await page.waitForTimeout(1200);
    await expect(page.locator('#tdig')).toHaveText(frozen);
  });

  test('reset goes back to the full time', async ({ page }) => {
    await page.locator('#tgo').click();
    await page.waitForTimeout(1600);
    await page.locator('#trst').click();
    await expect(page.locator('#tdig')).toHaveText('00:04');
  });

  test('cancel returns to the number wheels', async ({ page }) => {
    await page.locator('#tgo').click();
    await page.locator('#tcan').click();
    await expect(page.locator('.tpk')).toBeVisible();
    await expect(page.locator('#tgo')).toBeEnabled();
  });

  test('time up shows the alarm banner, and its button silences it', async ({ page }) => {
    await page.locator('#tgo').click();
    const banner = page.locator('.galarm');
    await expect(banner).toBeVisible({ timeout: 8000 });
    await expect(banner).toContainText('הטיימר נגמר');
    await banner.locator('button').click();
    await expect(banner).toHaveCount(0);
  });

  test('a finished time is listed under recent timers', async ({ page }) => {
    await page.locator('#tgo').click();
    await page.locator('#tcan').click();
    await expect(page.locator('.trec .trp').first()).toContainText('00:04');
  });
});

test.describe('exercise pop-up and 3D', () => {
  test('opens an exercise with its texts, and the 3D play / pause button works', async ({ page }) => {
    const err = watchErrors(page);
    await page.goto('/');
    await page.waitForTimeout(1000); // let the start-up screens settle (they close any open pop-up)
    await tab(page, 'ses'); // this pop-up lives in the group-class screen
    // first exercise with a moving 3D animation (a one-pose hold has no play button)
    await page.evaluate(() => {
      for (const L of LADS) for (let i = 0; i < L.steps.length; i++) {
        const ring = L.ci === 1 || !!L.steps[i].ring;
        if (ILLV.has(L.steps[i].ex, ring) && ILLV.frames3d(L.steps[i].ex, ring).length > 1) { openEx(L.key, i); return; }
      }
    });
    await expect(page.locator('#modal')).toBeVisible();
    await expect(page.locator('#mbody .mtitle')).not.toBeEmpty();
    await expect(page.locator('#mbody .how')).not.toBeEmpty();

    const msg = page.locator('#mbody .tdmsg');
    await expect(msg).not.toHaveText('טוען תלת-ממד…', { timeout: 20000 });
    if ((await msg.textContent()).trim()) {
      // the 3D library comes from the internet; on CI it must load
      expect(process.env.CI ? 'no 3D on CI: ' + (await msg.textContent()) : '').toBe('');
      test.skip(true, '3D library unreachable from this machine');
    }
    const play = page.locator('#mbody .tdplay');
    await expect(play).toBeVisible();
    await expect(play).toHaveText('⏸ עצירה');
    await play.click();
    await expect(play).toHaveText('▶ הפעלה');
    await play.click();
    await expect(play).toHaveText('⏸ עצירה');
    err.check();
  });
});

test.describe('nothing changed by accident', () => {
  // Every exercise's text (name, how-to, cues, mistakes...). Catches content that got deleted or overwritten.
  test('exercise texts', async ({ page }) => {
    await page.goto('/');
    const data = await page.evaluate(() => {
      const o = {};
      for (const L of LADS) L.steps.forEach((s, i) => {
        const t = {};
        for (const [k, v] of Object.entries(s)) if (typeof v !== 'object' && typeof v !== 'function') t[k] = v;
        o[`${L.key} #${i + 1} ${s.ex}`] = t;
      });
      return o;
    });
    compareBaseline('exercise-texts', data);
  });

  // Every exercise's animation keyframes (joint positions, props, view). When one animation
  // is fixed, this shows whether any other exercise's movement changed too.
  test('exercise animations', async ({ page }) => {
    await page.goto('/');
    const data = await page.evaluate(() => {
      const o = {};
      for (const L of LADS) for (const s of L.steps) {
        const ring = L.ci === 1 || !!s.ring;
        if (!ILLV.has(s.ex, ring)) continue;
        o[s.ex + (ring ? ' (rings)' : '')] = ILLV.frames3d(s.ex, ring);
      }
      return JSON.parse(JSON.stringify(o));
    });
    compareBaseline('exercise-animations', data);
  });
});
