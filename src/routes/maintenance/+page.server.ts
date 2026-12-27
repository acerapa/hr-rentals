import {
	cancelMaintenanceRecord,
	completeMaintenanceRecord,
	createMaintenanceRecord,
	getMaintenanceRecords,
	startMaintenanceRecord
} from '#lib/server/queries/maintenance.js';
import { getVehicles } from '#lib/server/queries/vehicle.js';
import {
	CompleteMaintenanceSchema,
	MaintenanceIdSchema,
	MaintenanceRecordSchema
} from '#lib/validations/maintenance.validate.js';
import { VehicleStatus } from '#lib/const/enum.ts';
import { decode } from 'decode-formdata';
import { fail, type Actions } from '@sveltejs/kit';
import { safeParse } from 'valibot';
import type { PageServerLoad } from './$types';

const NUMERIC_FIELDS = { numbers: ['odometer_at_service', 'cost'] };

export const load: PageServerLoad = async () => {
	const [records, vehicles] = await Promise.all([getMaintenanceRecords(), getVehicles()]);
	return {
		records,
		vehicles: vehicles.filter((vehicle) => vehicle.status !== VehicleStatus.INACTIVE)
	};
};

function parseIdForm(request: Request) {
	return request
		.formData()
		.then((formData) => safeParse(MaintenanceIdSchema, { id: formData.get('id') }));
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const formData = await request.formData();
		const result = safeParse(MaintenanceRecordSchema, {
			vehicle_id: formData.get('vehicle_id'),
			type: formData.get('type'),
			scheduled_date: formData.get('scheduled_date'),
			vendor: formData.get('vendor') || undefined,
			notes: formData.get('notes') || undefined
		});
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}

		await createMaintenanceRecord({
			vehicleId: result.output.vehicle_id,
			type: result.output.type,
			scheduledDate: result.output.scheduled_date,
			vendor: result.output.vendor,
			notes: result.output.notes,
			createdBy: locals.user?.id ?? null
		});
		return { success: true };
	},

	start: async ({ request }) => {
		const result = await parseIdForm(request);
		if (!result.success) return fail(422, { message: 'Validation fails', issues: result.issues });
		try {
			await startMaintenanceRecord(result.output);
		} catch (error) {
			return fail(422, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	},

	complete: async ({ request }) => {
		const formData = await request.formData();
		const body = decode(formData, NUMERIC_FIELDS);
		// decode-formdata turns empty numeric fields into null; valibot's
		// optional() only passes undefined through.
		const result = safeParse(CompleteMaintenanceSchema, {
			id: body.id,
			completed_date: body.completed_date,
			odometer_at_service: body.odometer_at_service ?? undefined,
			cost: body.cost ?? undefined
		});
		if (!result.success) return fail(422, { message: 'Validation fails', issues: result.issues });
		try {
			await completeMaintenanceRecord(result.output);
		} catch (error) {
			return fail(422, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	},

	cancel: async ({ request }) => {
		const result = await parseIdForm(request);
		if (!result.success) return fail(422, { message: 'Validation fails', issues: result.issues });
		try {
			await cancelMaintenanceRecord(result.output);
		} catch (error) {
			return fail(422, { message: error instanceof Error ? error.message : 'Action failed' });
		}
		return { success: true };
	}
};
