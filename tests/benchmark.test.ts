import { expect, it } from 'vitest';
// Original evaluator tested against hand-counted confusion matrices.
// @ts-expect-error The dependency-free evaluator is also runnable directly in Node.
import { metrics } from '../benchmarks/metrics.mjs';
it('counts negatives and undefined ratios without treating review or unsupported labels as binary truth', () => {
  const rows = [
    { expect: 'present', matched: true },
    { expect: 'present', matched: false },
    { expect: 'absent', matched: true },
    { expect: 'absent', matched: false },
    { expect: 'review', matched: true },
    { expect: 'unsupported', matched: false },
  ];
  expect(metrics(rows)).toMatchObject({
    tp: 1,
    fn: 1,
    fp: 1,
    tn: 1,
    precision: 0.5,
    recall: 0.5,
    f1: 0.5,
    falsePositiveRate: 0.5,
    falseNegativeRate: 0.5,
    accuracy: 0.5,
    evaluated: 4,
  });
  expect(metrics([])).toMatchObject({
    precision: null,
    recall: null,
    f1: null,
    accuracy: null,
  });
  expect(
    metrics([{ expect: 'present', error: 'timeout', matched: false }]).failed,
  ).toBe(1);
});
