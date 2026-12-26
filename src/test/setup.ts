import { configure } from '@testing-library/react';
import '@testing-library/jest-dom';

class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
(globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = MockIntersectionObserver;

window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};

// Lazy route chunks transform slowly on a cold run.
configure({ asyncUtilTimeout: 5000 });
