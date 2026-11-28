/**
 * jsdom has no layout engine: react-window measures nothing and renders zero
 * rows. These tests target OUR components and logic, so replace List with a
 * plain mapper that renders every row (the real virtualized List is exercised
 * by the Playwright perf run against a real Chromium — see perf/fps.spec.ts).
 */
import { vi } from 'vitest';

vi.mock('react-window', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-window')>();
  const React = await import('react');
  const FakeList = (props: {
    rowComponent: React.ComponentType<Record<string, unknown>>;
    rowCount: number;
    rowProps: Record<string, unknown>;
    className?: string;
    style?: React.CSSProperties;
    onScroll?: React.UIEventHandler<HTMLDivElement>;
  }) => {
    const { rowComponent: Row, rowCount, rowProps, className, style, onScroll } = props;
    return React.createElement(
      'div',
      { className, style, onScroll, 'data-testid': 'fake-virtual-list' },
      Array.from({ length: rowCount }, (_v, i) =>
        React.createElement(Row, { key: i, index: i, style: {}, ...rowProps })),
    );
  };
  return { ...actual, List: FakeList, useDynamicRowHeight: () => 88 };
});
