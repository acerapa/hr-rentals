import {
	addVehicle,
	deleteVehicle,
	getVehicles,
	updateVehicle,
	updateVehicleStatus
} from '#lib/server/queries/vehicle.js';
import { findUpcomingBookings } from '#lib/server/queries/booking.js';
import { VehicleStatus } from '#lib/const/enum.ts';
import {
	VehicleIdSchema,
	VehicleSchema,
	VehicleStatusSchema
} from '#lib/validations/vehicle.validate.js';
import { decode } from 'decode-formdata';
import { fail, type Actions } from '@sveltejs/kit';
import { safeParse } from 'valibot';
import type { PageServerLoad } from './$types';

const NUMERIC_FIELDS = { numbers: ['year', 'daily_rate', 'odometer'] };

export const load: PageServerLoad = async () => {
	return { vehicles: await getVehicles() };
};

async function parseVehicleForm(request: Request) {
	const formData = await request.formData();
	const body = decode(formData, NUMERIC_FIELDS);
	return safeParse(VehicleSchema, body);
}

export const actions: Actions = {
	create: async ({ request }) => {
		const result = await parseVehicleForm(request);
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}
		await addVehicle(result.output);
		return { success: true };
	},

	update: async ({ request }) => {
		const formData = await request.formData();
		const idResult = safeParse(VehicleIdSchema, { id: formData.get('id') });
		if (!idResult.success) {
			return fail(422, { message: 'Validation fails', issues: idResult.issues });
		}

		const body = decode(formData, NUMERIC_FIELDS);
		const result = safeParse(VehicleSchema, body);
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}

		await updateVehicle({ id: idResult.output.id, ...result.output });
		return { success: true };
	},

	delete: async ({ request }) => {
		const formData = await request.formData();
		const result = safeParse(VehicleIdSchema, { id: formData.get('id') });
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}
		await deleteVehicle(result.output);
		return { success: true };
	},

	setStatus: async ({ request }) => {
		const formData = await request.formData();
		const result = safeParse(VehicleStatusSchema, {
			id: formData.get('id'),
			status: formData.get('status')
		});
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}
		if (result.output.status === VehicleStatus.MAINTENANCE) {
			const upcoming = await findUpcomingBookings(result.output.id);
			if (upcoming.length > 0) {
				return fail(409, {
					message: `Vehicle has ${upcoming.length} active booking(s) — cancel or complete them before moving to maintenance`
				});
			}
		}
		await updateVehicleStatus(result.output);
		return { success: true };
	}
};
