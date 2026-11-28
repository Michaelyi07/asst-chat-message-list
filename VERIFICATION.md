# Verification — S5-ASST-010 AssistantChat message list

## Environment
- Windows 10 Pro 19045; Node v22.22.2; npm 10.9.7
- Installed versions (npm registry, 2026-11-28): react 18.3.x, tdesign-react 1.18.6, react-window 2.5.4, dompurify 3.4.16, marked 15.0.12, vitest 3.x, vite 6.4.x, @playwright/test 1.49.x, chromium headless-shell 1243

## Unit/component tests (jsdom via Vitest)
$ npx tsc --noEmit            -> 0 errors
$ npx vitest run
  tests/sanitize.test.tsx (4) + tests/chat.test.tsx (8) = 12 passed
  AC-1: script/iframe/onerror/javascript:-href all stripped; table/strong/internal-route preserved; sup.cite[data-citation] survives (class allowlisted)
  AC-3: pin threshold pure-function cases + scroll-up stop-follow 「有新消息」 + pinned follow
  AC-4: disclaimer on every assistant row (AI 生成，仅供内部参考)
  streaming memo probe: untouched row rendered exactly once across streaming ticks

## Performance (AC-2, real Chromium; jsdom cannot measure fps)
$ npx vite build  -> dist/ (index 0.42kB, css 14.37kB, js 340.36kB)
$ npx playwright test --config=perf/playwright.config.ts
  -> 200 messages + streaming on; scroll exercised; rAF frame count over 10s
  -> perf/perf_result.json: avgFps = 60.2 (threshold 50) PASS
  -> perf/fps_panel.png (page screenshot; DevTools Performance-panel manual
     recording described in README performance section)
  -> DOM only mounts ~7 rows for 200 messages (virtualization active)

## Known jsdom caveats (documented, not defects)
- tests/mockVirtualList.ts replaces react-window List with a plain mapper
  (jsdom has no layout); the real virtualized List is exercised in Chromium above.
- TDesign Collapse keeps collapsed content mounted (height 0 + --collapsed class);
  the expand test asserts the class, not visibility.
