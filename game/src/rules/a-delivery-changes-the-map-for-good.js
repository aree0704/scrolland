// Every delivered letter changes the land for good: canals fill, bridges drop, ropes are strung, woods open, towns light up.
import { isGone } from './every-letter-opens-and-closes.js';

/** Starts a change. It then grows by itself until it is done, and it never goes back. */
export function changeTheMap(land, changeId) {
  if (land.changes[changeId] !== undefined || isGone(land, changeId)) return false;
  land.changes[changeId] = 0;
  return true;
}

/** Lets every started change grow; water needs longest to run round the world. Returns the changes finished now. */
export function growTheChanges(land, secondsNeeded, seconds) {
  const finished = [];
  for (const [id, grown] of Object.entries(land.changes)) {
    if (grown >= 1) continue;
    land.changes[id] = Math.min(1, grown + seconds / (secondsNeeded(id) || 5));
    if (land.changes[id] >= 1) finished.push(id);
  }
  return finished;
}

/** How far a change has come: 0 not begun, 1 done. */
export const howFar = (land, changeId) => land.changes[changeId] ?? 0;

/** A new way may be used once its change is nearly complete. */
export const isOpenNow = (land, changeId) => !changeId || howFar(land, changeId) > 0.97;

/** How many of the changes made so far have opened a new way to travel. */
export function newWaysOpened(land, changeList) {
  return changeList.filter((change) => change.opens && isOpenNow(land, change.id)).length;
}
