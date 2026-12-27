// Money checks shared by the sim and the view. In sandbox mode (state.sandbox) everything is affordable and nothing
// is taken out of the bank; the books still record what it would have cost.
import { BUILDINGS } from "./data.js";

// What a building costs now. The park's first of each essential (food shed, feeder, food, drink, restroom) is free, and so is replacing the last one,
// so what every park has to have never sinks it.
export function buildPrice(state, type) {
  const { essential: kind, price } = BUILDINGS[type];
  return kind && !state.buildings.some(b => BUILDINGS[b.type].essential === kind) ? 0 : price;
}
// Out of business: the bank shut it (World.checkDebt). Sandbox money keeps a closed park open.
export const isClosed = state => !!state.closed && !state.sandbox;
export const afford = (state, n) => n <= 0 || !!state.sandbox || state.money >= n;   // what's free is free in debt too
export function charge(state, n) { if (!state.sandbox) state.money -= n; }
