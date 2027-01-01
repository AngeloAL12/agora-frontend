import { formatRouteSummary } from '@/utils/formatRouteSummary';

describe('formatRouteSummary', () => {
  it.each([
    [3, '10 m · 1 min caminando'],
    [84, '80 m · 1 min caminando'],
    [281, '280 m · 4 min caminando'],
    [512, '510 m · 6 min caminando'],
  ])('formats %d meters', (meters, expected) => {
    expect(formatRouteSummary(meters)).toBe(expected);
  });
});
