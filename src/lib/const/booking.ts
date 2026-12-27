import { BookingStatus } from './enum.ts';
import type { BookingRow } from '#lib/server/db/bookings.schema.ts';

export type BookingStatusFilter = 'All' | BookingStatus;

// A booking row joined with its customer and vehicle (drizzle `with: {...}` shape).
export type BookingWithRelations = BookingRow & {
	customer: { name: string } | null;
	vehicle: { name: string; plateNumber: string } | null;
};

// Statuses that occupy a vehicle's date range (a confirmed booking is a promise).
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
	BookingStatus.PENDING,
	BookingStatus.CONFIRMED,
	BookingStatus.PICKED_UP
];

// Chip colors for every calendar surface (month grid, week timeline, legend)
// so a status always looks the same across the app.
export const BOOKING_STATUS_CHIP_STYLES: Record<BookingStatus, string> = {
	[BookingStatus.PENDING]: 'bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300',
	[BookingStatus.CONFIRMED]:
		'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300',
	[BookingStatus.PICKED_UP]: 'bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300',
	[BookingStatus.COMPLETED]:
		'bg-indigo-500/15 text-indigo-700 ring-indigo-500/30 dark:text-indigo-300',
	[BookingStatus.CANCELLED]: 'bg-muted text-muted-foreground ring-transparent',
	[BookingStatus.NO_SHOW]: 'bg-rose-500/15 text-rose-700 ring-rose-500/30 dark:text-rose-300'
};

// A leftover of at most this many hours past a whole 24-hour unit is not
// billed as an extra day (e.g. a 25h rental still bills as 1 day).
export const LATE_RETURN_GRACE_HOURS = 2;

// Rentals bill per 24-hour unit of the [startAt, endAt) interval; the leftover
// is billed as a full day only when it exceeds the grace window. Sub-day
// rentals bill as one day. Expects canonical timestamps (fromDbTimestamp).
export function rentalDays(startAt: string, endAt: string): number {
	const hours = (Date.parse(endAt) - Date.parse(startAt)) / 3_600_000;
	const wholeDays = Math.floor(hours / 24);
	const leftoverHours = hours - wholeDays * 24;
	return Math.max(1, wholeDays + (leftoverHours > LATE_RETURN_GRACE_HOURS ? 1 : 0));
}

export function toISODate(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

export function todayISO(): string {
	return toISODate(new Date());
}

export function addDays(isoDate: string, days: number): string {
	const date = new Date(`${isoDate}T00:00:00`);
	date.setDate(date.getDate() + days);
	return toISODate(date);
}

export function daysBetween(fromIso: string, toIso: string): number {
	return Math.round(
		(Date.parse(`${toIso}T00:00:00`) - Date.parse(`${fromIso}T00:00:00`)) / 86_400_000
	);
}

// --- canonical timestamp helpers -------------------------------------------
// Booking datetimes are naive local wall-clock values. Drizzle returns them
// space-separated ("2030-06-01 09:30:00"); the app's canonical form is
// T-separated so values match <input type="datetime-local"> and sort
// lexicographically against the generated "…T00:00:00" day bounds.

export function fromDbTimestamp(value: string): string {
	return value.replace(' ', 'T');
}

// Applies fromDbTimestamp to a booking row's datetimes. Every read that
// surfaces booking rows passes through here so the rest of the app only ever
// sees the canonical form.
export function canonicalizeBookingTimes<T extends { startAt: string; endAt: string }>(row: T): T {
	return { ...row, startAt: fromDbTimestamp(row.startAt), endAt: fromDbTimestamp(row.endAt) };
}

export function dayOf(timestamp: string): string {
	return timestamp.slice(0, 10);
}

export function nowLocalDateTime(): string {
	const now = new Date();
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${toISODate(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

// datetime-local inputs work at minute granularity; every past-start check
// compares at the same granularity so a booking may start "this minute".
export function nowMinute(): string {
	return nowLocalDateTime().slice(0, 16);
}

// The calendar days a booking's [startAt, endAt) interval touches, as
// { from, until } with `until` exclusive. A return at exactly 00:00 does not
// touch the return day — the vehicle is bookable from midnight, matching the
// legacy date-only behaviour.
export function bookingDaySpan(startAt: string, endAt: string): { from: string; until: string } {
	const returnDay = dayOf(endAt);
	const touchesReturnDay = endAt > `${returnDay}T00:00:00`;
	return {
		from: dayOf(startAt),
		until: touchesReturnDay ? addDays(returnDay, 1) : returnDay
	};
}
