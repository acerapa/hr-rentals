import type { BookingWithRelations } from '#lib/const/booking.ts';
import type { MaintenanceWithVehicle } from '#lib/const/maintenance.ts';

export function formatPeso(amount: number): string {
	return `₱${amount.toLocaleString('en-PH')}`;
}

export function toLabel(value: string): string {
	const humanized = value.replaceAll('_', ' ');
	return humanized.charAt(0).toUpperCase() + humanized.slice(1);
}

export function formatDate(isoDate: string): string {
	return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-PH', {
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	});
}

// Expects a canonical timestamp ("YYYY-MM-DDTHH:mm:ss", no zone): a bare
// datetime without an offset parses as local time, which is what bookings
// store.
export function formatDateTime(timestamp: string): string {
	return new Date(timestamp).toLocaleString('en-PH', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		hour: 'numeric',
		minute: '2-digit'
	});
}

export function formatTime(timestamp: string): string {
	return new Date(timestamp).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

// Calendar event labels identify the party and the item: "Renter - Vehicle"
// for bookings, "Type - Vehicle" for maintenance. The item is omitted only
// when the relation is missing (notNull in the DB, nullable in the types).
export function bookingEventLabel(booking: BookingWithRelations): string {
	const renter = booking.customer?.name ?? 'Booking';
	const vehicle = booking.vehicle?.name;
	return vehicle ? `${renter} - ${vehicle}` : renter;
}

export function maintenanceEventLabel(record: MaintenanceWithVehicle): string {
	const type = toLabel(record.type);
	const vehicle = record.vehicle?.name;
	return vehicle ? `${type} - ${vehicle}` : type;
}
