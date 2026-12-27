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

// Rental is charged per day: the start day counts, the end day is the return day.
// Same-day rentals bill as one day.
export function rentalDays(startDate: string, endDate: string): number {
	const days = daysBetween(startDate, endDate);
	return Math.max(1, days);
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
