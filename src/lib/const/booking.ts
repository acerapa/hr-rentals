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
