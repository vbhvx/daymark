import type { ISODate } from "./types";

const DAY_MS = 86_400_000;

function toISODate(d: Date): ISODate {
  return d.toISOString().slice(0, 10);
}

function parseISODate(s: ISODate): Date {
  return new Date(`${s}T00:00:00Z`);
}

export function addDays(day: ISODate, n: number): ISODate {
  return toISODate(new Date(parseISODate(day).getTime() + n * DAY_MS));
}

/** Whole days from a to b (positive when b is later). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / DAY_MS);
}

export function todayUTC(): ISODate {
  return toISODate(new Date());
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayMon0(day: ISODate): number {
  return (parseISODate(day).getUTCDay() + 6) % 7;
}

export function mondayOf(day: ISODate): ISODate {
  return addDays(day, -weekdayMon0(day));
}

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function fmtShort(day: ISODate): string {
  return short.format(parseISODate(day));
}

export function fmtLong(day: ISODate): string {
  return long.format(parseISODate(day));
}
