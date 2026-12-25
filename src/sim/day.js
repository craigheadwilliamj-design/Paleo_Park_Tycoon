// The time of day. The sim counts DAY_MIN park minutes a day from midnight; the clock on the wall shows them as 24 hours.
import { DAY_MIN, HOURS, GUESTS } from "./config.js";

export const hourOf = clock => clock * 24 / DAY_MIN;         // park minutes since midnight -> 0 to 24
export const minuteAt = hour => hour * DAY_MIN / 24;         // and back
const within = (clock, [from, to]) => { const h = hourOf(clock); return h >= from && h < to; };
export const isDay = state => within(state.clock, HOURS.day);     // when day animals are up
export const isOpen = state => within(state.clock, HOURS.open);   // when guests can be here

// A value between the points of a curve [[hour, value], ...]: 0 before the first and from the last on.
export function onCurve(curve, h) {
  for (let i = 1; i < curve.length; i++) {
    const [h0, a] = curve[i - 1], [h1, b] = curve[i];
    if (h >= h0 && h < h1) return a + (b - a) * (h - h0) / (h1 - h0);
  }
  return 0;
}
// How busy the gates are now: times the average rate. Over a whole day it averages 1.
export const gateRush = clock => onCurve(GUESTS.rush, hourOf(clock));
