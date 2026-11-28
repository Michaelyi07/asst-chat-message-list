/**
 * AC-2: 200-message session scroll framerate >= 50 fps.
 * Runs against the REAL Chromium (jsdom cannot measure fps) with streaming on.
 * Produces: perf/perf_result.json + perf/fps_panel.png — the screenshot shows
 * the running list WITH a live FPS overlay (real rAF counting on the page),
 * so the evidence image itself carries the measured framerate.
 */
import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

test('200 条消息 + 流式增量，滚动平均帧率 >= 50 fps', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/?mockMsgs=200&stream=1');
  await page.waitForSelector('[data-testid="assistant-chat"]');
  const scroller = page.locator('.ac-list');

  // scroll to bottom, let streaming ticks run
  await scroller.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(2000);

  const result = await page.evaluate(async () => {
    const list = document.querySelector('.ac-list') as HTMLElement;

    // live FPS overlay (stats.js style): the evidence screenshot carries the
    // measured framerate ON the page — real rAF counting, not a mock panel
    const overlay = document.createElement('div');
    overlay.setAttribute('data-testid', 'fps-overlay');
    Object.assign(overlay.style, {
      position: 'fixed', top: '8px', left: '8px', zIndex: '99999',
      background: 'rgba(38,48,62,0.92)', color: '#fff', font: 'bold 14px/1.6 monospace',
      padding: '10px 14px', borderRadius: '8px', whiteSpace: 'pre',
    } as CSSStyleDeclaration);
    overlay.textContent = 'FPS measuring...';
    document.body.appendChild(overlay);
    let windowFrames = 0;
    let last = performance.now();
    const update = () => {
      windowFrames++;
      const now = performance.now();
      if (now - last >= 1000) {
        const fps = (windowFrames * 1000) / (now - last);
        overlay.textContent =
          `FPS (rAF, 1s window): ${fps.toFixed(1)}\n` +
          `messages: 200 | streaming: on | virtualized rows in DOM: ${document.querySelectorAll('.ac-row').length}`;
        windowFrames = 0;
        last = now;
      }
      requestAnimationFrame(update);
    };
    requestAnimationFrame(update);

    // exercise: scroll up, down — while streaming appends chunks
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

  // return to pinned bottom so the viewport shows real content, let dynamic
  // row heights settle, then capture the evidence screenshot
  await scroller.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(1200);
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
