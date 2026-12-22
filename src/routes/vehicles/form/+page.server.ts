import { decode } from 'decode-formdata';
import type { Actions } from './$types';
import { VehicleSchema } from '#lib/validations/vehicle.validate.js';
import { safeParse } from 'valibot';
import { fail } from '@sveltejs/kit';
import { addVehicle } from '#lib/server/queries/vehicle.js';

export const actions: Actions = {
	default: async ({ request }) => {
		try {
			const formData = await request.formData();
			const body = decode(formData, {
				numbers: ['year', 'daily_rate', 'security_deposit']
			});

			const result = safeParse(VehicleSchema, body);

			if (!result.success) {
				return fail(422, {
					message: 'Validation fails',
					issues: result.issues
				});
			}

			return await addVehicle(result.output);
		} catch (err) {
			console.log(err);
		}
	}
};
