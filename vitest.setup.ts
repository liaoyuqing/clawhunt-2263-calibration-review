import '@testing-library/jest-dom/vitest';

// jsdom 没有 canvas 2d 上下文，图表组件在这种环境下降级为可读摘要，测试只断言摘要与表格数据。
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
}

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = ResizeObserverStub;
