/**
 * AC-2: 200-message session scroll framerate >= 50 fps.
 * Runs against the REAL Chromium (jsdom cannot measure fps) with streaming on.
 * Produces: perf/perf_result.json + perf/fps_panel.png (DevTools-independent
 * rAF counting; DevTools Performance screenshots are described in README).
 */
import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

test('200 条消息 + 流式增量，滚动平均帧率 >= 50 fps', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/?mockMsgs=200&stream=1');
  await page.waitForSelector('[data-testid="assistant-chat"]');
  const scroller = page.locator('.ac-list');

  // scroll to bottom then exercise scroll up/down while streaming runs
  await scroller.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(2000); // settle, streaming ticks running

  const result = await page.evaluate(async () => {
    const list = document.querySelector('.ac-list') as HTMLElement;
    // exercise: scroll up, down, up — while streaming appends chunks
    const exercise = async () => {
      for (let i = 0; i < 6; i++) {
        list.scrollTop = Math.max(0, list.scrollHeight - list.clientHeight - 300 * (i % 2));
        await new Promise((r) => setTimeout(r, 300));
      }
    };
    const fpsPromise = new Promise<number>((resolve) => {
      let frames = 0;
      const t0 = performance.now();
      (function tick() {
        frames++;
        if (performance.now() - t0 < 10000) requestAnimationFrame(tick);
        else resolve(frames / 10);
      })();
    });
    await exercise();
    // keep rAF counting through the remaining streaming window
    const avgFps = await fpsPromise;
    return { avgFps, scrollHeight: list.scrollHeight, msgRows: document.querySelectorAll('.ac-row').length };
  });

  mkdirSync('perf', { recursive: true });
  await page.screenshot({ path: 'perf/fps_panel.png', fullPage: false });
  writeFileSync('perf/perf_result.json', JSON.stringify({
    ...result,
    threshold: 50,
    pass: result.avgFps >= 50,
    timestamp: new Date().toISOString(),
  }, null, 2));

  expect(result.avgFps).toBeGreaterThanOrEqual(50);
});
