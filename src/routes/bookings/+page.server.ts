import {
	cancelBooking,
	completeBooking,
	confirmBooking,
	createBooking,
	findConflictingBookings,
	getBookings,
	markNoShow,
	pickUpBooking,
	updateBooking
} from '#lib/server/queries/booking.js';
import { addCustomer, getCustomers } from '#lib/server/queries/customer.js';
import { findConflictingMaintenance } from '#lib/server/queries/maintenance.js';
import { findConflictingBlockedDates } from '#lib/server/queries/blocked-date.js';
import { getVehicles } from '#lib/server/queries/vehicle.js';
import {
	BookingIdSchema,
	CreateBookingSchema,
	UpdateBookingSchema
} from '#lib/validations/booking.validate.js';
import { CustomerIdSchema, CustomerSchema } from '#lib/validations/customer.validate.js';
import { VehicleStatus } from '#lib/const/enum.ts';
import { todayISO } from '#lib/const/booking.ts';
import { fail, type Actions } from '@sveltejs/kit';
import { safeParse } from 'valibot';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [bookings, customers, vehicles] = await Promise.all([
		getBookings(),
		getCustomers(),
		getVehicles()
	]);
	return {
		bookings,
		customers,
		vehicles: vehicles.filter((vehicle) => vehicle.status !== VehicleStatus.INACTIVE)
	};
};

function parseIdForm(request: Request) {
	return request
		.formData()
		.then((formData) => safeParse(BookingIdSchema, { id: formData.get('id') }));
}

// A booking references an existing customer, or creates one inline.
async function resolveCustomerId(
	formData: FormData
): Promise<{ id: string } | { issues: unknown }> {
	const existingCustomer = safeParse(CustomerIdSchema, { id: formData.get('customer_id') });
	if (existingCustomer.success) {
		return { id: existingCustomer.output.id };
	}
	const newCustomer = safeParse(CustomerSchema, {
		name: formData.get('customer_name'),
		email: formData.get('customer_email') || undefined,
		phone: formData.get('customer_phone') || undefined
	});
	if (!newCustomer.success) {
		return { issues: newCustomer.issues };
	}
	const [created] = await addCustomer(newCustomer.output);
	return { id: created.id };
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const formData = await request.formData();

		const customer = await resolveCustomerId(formData);
		if ('issues' in customer) {
			return fail(422, { message: 'Validation fails', issues: customer.issues });
		}
		const customerId = customer.id;

		const result = safeParse(CreateBookingSchema, {
			vehicle_ids: formData.get('vehicle_ids'),
			start_date: formData.get('start_date'),
			end_date: formData.get('end_date'),
			notes: formData.get('notes') || undefined
		});
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}

		const { start_date: startDate, end_date: endDate } = result.output;
		if (startDate >= endDate) {
			return fail(422, { message: 'End date must be after the start date' });
		}
		if (startDate < todayISO()) {
			return fail(422, { message: 'Start date cannot be in the past' });
		}

		const vehicleIds = result.output.vehicle_ids.split(',');
		for (const vehicleId of vehicleIds) {
			const conflicts = await findConflictingBookings({ vehicleId, startDate, endDate });
			if (conflicts.length > 0) {
				return fail(409, {
					message: 'One of the selected vehicles is already booked for part of that range'
				});
			}
			const inShop = await findConflictingMaintenance({ vehicleId, startDate, endDate });
			if (inShop.length > 0) {
				return fail(409, {
					message:
						'One of the selected vehicles is in the shop for maintenance over part of that range'
				});
			}
			const blocked = await findConflictingBlockedDates({ vehicleId, startDate, endDate });
			if (blocked.length > 0) {
				return fail(409, {
					message: 'One of the selected vehicles has blocked dates over part of that range'
				});
			}
		}

		await createBooking({
			customerId,
			vehicleIds,
			startDate,
			endDate,
			notes: result.output.notes,
			createdBy: locals.user?.id ?? null
		});
		return { success: true };
	},

	update: async ({ request }) => {
		const formData = await request.formData();

		const result = safeParse(UpdateBookingSchema, {
			id: formData.get('id'),
			start_date: formData.get('start_date'),
			end_date: formData.get('end_date'),
			notes: formData.get('notes') || undefined
		});
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}
		const { start_date: startDate, end_date: endDate } = result.output;
		if (startDate >= endDate) {
			return fail(422, { message: 'End date must be after the start date' });
		}

		const customer = await resolveCustomerId(formData);
		if ('issues' in customer) {
			return fail(422, { message: 'Validation fails', issues: customer.issues });
		}

		try {
			await updateBooking({
				id: result.output.id,
				customerId: customer.id,
				startDate,
				endDate,
				notes: result.output.notes
			});
		} catch (error) {
			return fail(409, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	},

	confirm: async ({ request }) => {
		const result = await parseIdForm(request);
		if (!result.success) return fail(422, { message: 'Validation fails', issues: result.issues });
		try {
			await confirmBooking(result.output);
		} catch (error) {
			return fail(422, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	},

	pickUp: async ({ request }) => {
		const result = await parseIdForm(request);
		if (!result.success) return fail(422, { message: 'Validation fails', issues: result.issues });
		try {
			await pickUpBooking(result.output);
		} catch (error) {
			return fail(422, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	},

	complete: async ({ request }) => {
		const result = await parseIdForm(request);
		if (!result.success) return fail(422, { message: 'Validation fails', issues: result.issues });
		try {
			await completeBooking(result.output);
		} catch (error) {
			return fail(422, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	},

	cancel: async ({ request }) => {
		const result = await parseIdForm(request);
		if (!result.success) return fail(422, { message: 'Validation fails', issues: result.issues });
		try {
			await cancelBooking(result.output);
		} catch (error) {
			return fail(422, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	},

	noShow: async ({ request }) => {
		const result = await parseIdForm(request);
		if (!result.success) return fail(422, { message: 'Validation fails', issues: result.issues });
		try {
			await markNoShow(result.output);
		} catch (error) {
			return fail(422, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	}
};
