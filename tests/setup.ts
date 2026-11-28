import '@testing-library/jest-dom/vitest';

// TDesign components depend on matchMedia in jsdom
// (see 知识卡-tDesign-React与Vitest组件测试实操_20261125.md §4)
Object.defineProperty(window, 'matchMedia', {
  value: () => ({
    matches: false, addListener() {}, removeListener() {},
    addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; },
  }),
});
// react-window 2.x dynamic row heights depend on ResizeObserver
window.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;
