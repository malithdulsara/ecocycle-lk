// Runs before every test file
import '@testing-library/jest-dom/vitest'; // adds toBeInTheDocument(), toBeDisabled() ...
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup(); // remove what the last test rendered
  localStorage.clear();
  vi.useRealTimers();
});