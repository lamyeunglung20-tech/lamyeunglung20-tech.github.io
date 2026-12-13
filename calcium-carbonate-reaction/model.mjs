const SECONDS_PER_MINUTE = 60;
export const DURATION = 6 * SECONDS_PER_MINUTE;
export const END_REACTION = 4 * SECONDS_PER_MINUTE;
export const START_MASS = 150;
export const FINAL_MASS = 143.5;

export function measure(seconds) {
  const time = Math.max(0, Math.min(DURATION, seconds));
  const progress = Math.min(time / END_REACTION, 1);
  const remaining = 1 - progress;

  // The simulated escape rate is proportional to progress × remaining².
  // It starts slowly, peaks as gas escapes more readily, then falls to zero.
  const escapedFraction = progress ** 2 * (1 + 2 * remaining + 3 * remaining ** 2);
  const mass = START_MASS - (START_MASS - FINAL_MASS) * escapedFraction;

  // Dissolved CO₂ stays on the balance. The chips are consumed even before much gas escapes.
  const dissolvedFraction = progress * remaining ** 3;
  const remainingSolid = Math.max(0, 1 - escapedFraction - dissolvedFraction);
  return { time, mass, escapedFraction, remainingSolid };
}
