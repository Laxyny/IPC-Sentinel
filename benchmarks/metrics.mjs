const ratio = (a, b) => (b ? a / b : null);
export function metrics(rows) {
  const scored = rows.filter(
    (r) => r.expect === 'present' || r.expect === 'absent',
  );
  const count = (positive, matched) =>
    scored.filter(
      (r) =>
        (r.expect === 'present') === positive &&
        r.matched === matched &&
        !r.error,
    ).length;
  const tp = count(true, true),
    fn = count(true, false),
    fp = count(false, true),
    tn = count(false, false);
  return {
    evaluated: scored.length,
    failed: scored.filter((r) => r.error).length,
    tp,
    tn,
    fp,
    fn,
    precision: ratio(tp, tp + fp),
    recall: ratio(tp, tp + fn),
    f1: ratio(2 * tp, 2 * tp + fp + fn),
    falsePositiveRate: ratio(fp, fp + tn),
    falseNegativeRate: ratio(fn, fn + tp),
    accuracy: ratio(tp + tn, tp + tn + fp + fn),
  };
}
