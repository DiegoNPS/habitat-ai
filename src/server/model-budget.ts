// Process-local budget: bounds provider spend per instance without trusting spoofable IP headers.
// Configure provider hard spending limits and distributed limits before a public model deployment.
let windowStarted = 0;
let used = 0;
export function takeModelBudget(now = Date.now()) {
  if (now - windowStarted >= 60_000) {
    windowStarted = now;
    used = 0;
  }
  if (used >= 10) return false;
  used += 1;
  return true;
}
