// Trips that cross midnight: a night shift leaves one evening and comes home the next morning.
// The usual days are the days a shift starts.

import { localStamp, minutesOf, stampToLocal } from "./format";

type Times = { leave: string; ret: string };

export const isOvernight = (p: Times) => minutesOf(p.ret) < minutesOf(p.leave);

export const addDays = (date: string, n: number) => stampToLocal(localStamp(`${date}T00:00`) + n * 1440).slice(0, 10);

/** The date of the trip home for trips that start on `date`. */
export const retDate = (date: string, p: Times) => (isOvernight(p) ? addDays(date, 1) : date);

/** True while last night's shift still has its trip home to come (or only just gone). */
export function shiftRunning(nowS: number, p: Times, graceMinutes = 60): boolean {
  return isOvernight(p) && nowS % 1440 <= minutesOf(p.ret) + graceMinutes;
}
