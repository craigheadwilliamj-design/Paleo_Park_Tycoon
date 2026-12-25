// The display size curve: sprite size grows slower than real size, so small animals read and big ones fit,
// but the order never flips. Only drawing uses it; the sim keeps real sizes.
export const TILE = 16;
const PERSON_M = 1.75, PERSON_PX = 28, POWER = 0.6, FLOOR_PX = 7;

// Length in pixels for a real length in meters.
export const displayPx = m => Math.max(FLOOR_PX, Math.round(PERSON_PX * Math.pow(m / PERSON_M, POWER)));
export const personPx = () => PERSON_PX;

// The row of art/people/staff.png (tools/sprites/people.py) for a member of staff: ten faces for each of these, in this order.
const STAFF_ART = ["keeper", "keeperFull", "keeperPush", "mechanic", "guard"], FACES = 10;
export const STAFF_SHEET = [648, STAFF_ART.length * FACES * 36];
export const staffRow = (role, look = 0, pose = "") => Math.max(STAFF_ART.indexOf(role + pose), STAFF_ART.indexOf(role)) * FACES + look;
// The row of art/people/guests.png a guest wears.
export const GUEST_LOOKS = 40;
export const guestLook = id => id * 7 % GUEST_LOOKS;
