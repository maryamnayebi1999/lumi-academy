export interface SM2Card { ease: number; interval: number; reps: number; due: string }
import { addDays, today } from './util';
export const newSM2 = (): SM2Card => ({ ease: 2.5, interval: 0, reps: 0, due: today() });
export function review(c: SM2Card, q: 0 | 1 | 2 | 3 | 4 | 5): SM2Card {
  let { ease, interval, reps } = c;
  if (q < 3) { reps = 0; interval = 1; }
  else { reps += 1; interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(interval * ease); }
  ease = Math.max(1.3, ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return { ease, interval, reps, due: addDays(today(), interval) };
}
