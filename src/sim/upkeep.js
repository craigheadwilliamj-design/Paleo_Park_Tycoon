// What it costs a day to keep the park running, on top of wages, food and the buildings' own upkeep: so much for every exhibit with animals in it
// and every visitor, past the first few of each. A park with few stars, young or fallen on hard
// times, never owes more than a share of what it took that day, or more than it has.
import { UPKEEP } from "./config.js";
import { animalsIn } from "./animals.js";

export function upkeepOf(state, day = state.books.today) {
  const U = UPKEEP, pens = state.exhibits.filter(e => animalsIn(state, e.id).length).length, cap = U.most.find(m => state.prestige.stars < m.under);
  const full = Math.max(0, pens - U.freeExhibits) * U.exhibit + Math.max(0, day.visitors - U.freeVisitors) * U.visitor;
  return Math.round(Math.min(full, cap ? Math.min(cap.share * (day.tickets + day.shops), Math.max(0, state.money)) : Infinity));
}
