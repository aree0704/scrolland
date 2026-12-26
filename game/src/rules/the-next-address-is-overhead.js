// The task: carry letters to their addresses, most of them over your head, and hand each over in person.
import { isSettled, rivalOf } from './letters-that-exclude-each-other.js';

/** Puts a letter in the satchel, if there is room. */
export function takeTheLetter(post, letterId, most) {
  if (post.satchel.includes(letterId) || post.delivered.includes(letterId) || post.satchel.length >= most) return false;
  post.satchel.push(letterId);
  post.inHand ??= letterId;
  return true;
}

/** Turns to the next letter in the satchel; the red line on the land follows it. */
export function turnToTheNextLetter(post) {
  if (!post.satchel.length) return (post.inHand = null);
  const n = post.satchel.indexOf(post.inHand);
  return (post.inHand = post.satchel[(n + 1) % post.satchel.length]);
}

/**
 * Hands a letter over at its door. isAtDoor and isDoorOpen are asked first. Returns what happened, or null.
 * Whoever gets a letter may have new ones to send: those are waiting from now on.
 */
export function handOverTheLetter(post, letters, isAtDoor, isDoorOpen, pay) {
  for (const id of post.satchel) {
    const letter = letters[id];
    if (!isAtDoor(letter)) continue;
    if (!isDoorOpen(letter)) return { letter, shut: true };
    post.satchel.splice(post.satchel.indexOf(id), 1);
    post.delivered.push(id);
    const stamps = pay(letter.stamps, post.satchel.length);
    post.stamps += stamps;
    if (post.inHand === id) post.inHand = post.satchel[0] ?? null;
    return { letter, stamps, change: letter.change };
  }
  return null;
}

/** The letters waiting to be collected now: every one whose earlier letters have all had their answer. */
export function lettersWaiting(post, letters) {
  return Object.values(letters).filter((letter) => !post.satchel.includes(letter.id) && !isSettled(post, letter.id)
    && (letter.after ?? []).every((id) => isSettled(post, id)));
}

/** Takes along whatever waits, as far as there is room; two letters that exclude each other come together or not yet. */
export function takeWhatWaits(post, letters, most) {
  return lettersWaiting(post, letters).filter(({ id }) => {
    const rival = rivalOf(id);
    const needsRoomForTwo = rival && !post.satchel.includes(rival) && !isSettled(post, rival);
    return takeTheLetter(post, id, needsRoomForTwo ? most - 1 : most);
  });
}

/** How far round the tube an address is: 'OVER YOUR HEAD', 'UP THE WALL', 'ON YOUR SIDE', or 'BELOW YOU' in the air. */
export function whereItHangs(degreesRound, height = 0) {
  const turn = Math.abs(degreesRound);
  if (height > 60 && turn < 100) return 'BELOW YOU';
  if (turn > 118) return 'OVER YOUR HEAD';
  return turn > 48 ? 'UP THE WALL' : 'ON YOUR SIDE';
}
