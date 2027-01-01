// The display size curve: sprite size grows slower than real size, so small animals read and big ones fit,
// but the order never flips. Only drawing uses it; the sim keeps real sizes.
export const TILE = 16;
const PERSON_M = 1.75, PERSON_PX = 28, POWER = 0.6, FLOOR_PX = 7;

// Length in pixels for a real length in meters.
export const displayPx = m => Math.max(FLOOR_PX, Math.round(PERSON_PX * Math.pow(m / PERSON_M, POWER)));
export const personPx = () => PERSON_PX;

// The row of art/people/staff.png (tools/sprites/people.py) for a member of staff: ten faces for each of these, in this order.
const STAFF_ART = ["keeper", "keeperFull", "keeperPush", "mechanic", "guard", "aquarist", "aquaristFull", "aquaristPush", "janitor", "janitorPush"], FACES = 10;
export const STAFF_SHEET = [648, STAFF_ART.length * FACES * 36];
// A job with no art of its own yet borrows another's, and its name is written over it on the map (renderer.js).
const BORROWS = { scientist: "guard" };
export const noStaffArt = role => !STAFF_ART.includes(role);
export const staffRow = (role, look = 0, pose = "") => { const as = BORROWS[role] || role; return Math.max(STAFF_ART.indexOf(as + pose), STAFF_ART.indexOf(as)) * FACES + look; };
// The row of art/people/guests.png a guest wears.
// kid: 1 a big one, 2 a little one, and how much shorter than a grown up each is, px.
export const GUEST_LOOKS = 40, KID_LOOKS = 10, GUEST_ROWS = GUEST_LOOKS + 2 * KID_LOOKS, KID_SHORT = [0, 5, 9];
export const guestLook = (id, kid = 0) => kid ? GUEST_LOOKS + (kid - 1) * KID_LOOKS + id * 7 % KID_LOOKS : id * 7 % GUEST_LOOKS;
