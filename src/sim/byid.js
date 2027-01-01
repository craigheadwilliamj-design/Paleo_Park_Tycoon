// Finding something by its id without looking through the whole list: where each was last found is remembered for each list, and checked
// before it's believed, so adding, taking out or swapping things never gives a wrong answer, only a slower one.
const kept = new WeakMap();   // list -> id -> its place
export function byId(list, id) {
  let at = kept.get(list); if (!at) kept.set(list, at = new Map());
  const k = at.get(id); if (k !== undefined && k < list.length && list[k].id === id) return list[k];
  const n = list.findIndex(x => x.id === id);
  if (n < 0) { at.delete(id); return undefined; }
  at.set(id, n); return list[n];
}
