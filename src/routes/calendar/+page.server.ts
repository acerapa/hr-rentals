import { findConflictingBookings, getBookings } from '#lib/server/queries/booking.js';
import { getCustomers } from '#lib/server/queries/customer.js';
import { getMaintenanceRecords } from '#lib/server/queries/maintenance.js';
import { getVehicles } from '#lib/server/queries/vehicle.js';
import {
	createBlockedDate,
	deleteBlockedDate,
	findConflictingBlockedDates,
	getBlockedDates
} from '#lib/server/queries/blocked-date.js';
import { BlockedDateIdSchema, BlockedDateSchema } from '#lib/validations/blocked-date.validate.js';
import { VehicleStatus, MaintenanceStatus } from '#lib/const/enum.ts';
import { fail, type Actions } from '@sveltejs/kit';
import { safeParse } from 'valibot';
import type { PageServerLoad } from './$types';

// Same data as the bookings page — the calendar is another window onto it.
export const load: PageServerLoad = async () => {
	const [bookings, customers, vehicles, blockedDates, maintenanceRecords] = await Promise.all([
		getBookings(),
		getCustomers(),
		getVehicles(),
		getBlockedDates(),
		getMaintenanceRecords()
	]);
	return {
		bookings,
		customers,
		vehicles: vehicles.filter((vehicle) => vehicle.status !== VehicleStatus.INACTIVE),
		blockedDates,
		// Only upcoming/active work belongs on the calendar overview.
		maintenanceRecords: maintenanceRecords.filter(
			(record) =>
				record.status === MaintenanceStatus.SCHEDULED ||
				record.status === MaintenanceStatus.IN_PROGRESS
		)
	};
};

export const actions: Actions = {
	block: async ({ request, locals }) => {
		const formData = await request.formData();
		const result = safeParse(BlockedDateSchema, {
			vehicle_id: formData.get('vehicle_id'),
			start_date: formData.get('start_date'),
			end_date: formData.get('end_date'),
			reason: formData.get('reason') || undefined
		});
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}

		const { vehicle_id: vehicleId, start_date: startDate, end_date: endDate } = result.output;
		if (startDate >= endDate) {
			return fail(422, { message: 'End date must be after the start date' });
		}

		// Blocked days are whole-day ranges; express them as a timestamp window
		// [start 00:00, end 00:00) so the booking/blocked conflict checks line up
		// with time-aware bookings.
		const startAt = `${startDate}T00:00:00`;
		const endAt = `${endDate}T00:00:00`;

		const conflicts = await findConflictingBookings({ vehicleId, startAt, endAt });
		if (conflicts.length > 0) {
			return fail(409, {
				message: 'That vehicle is already booked for part of the blocked range'
			});
		}
		const overlapping = await findConflictingBlockedDates({ vehicleId, startAt, endAt });
		if (overlapping.length > 0) {
			return fail(409, { message: 'That vehicle is already blocked for part of that range' });
		}

		await createBlockedDate({
			vehicleId,
			startDate,
			endDate,
			reason: result.output.reason,
			createdBy: locals.user?.id ?? null
		});
		return { success: true };
	},

	unblock: async ({ request }) => {
		const parsed = await request
			.formData()
			.then((formData) => safeParse(BlockedDateIdSchema, { id: formData.get('id') }));
		if (!parsed.success) {
			return fail(422, { message: 'Validation fails', issues: parsed.issues });
		}
		await deleteBlockedDate(parsed.output);
		return { success: true };
	}
};
