import { decode } from 'decode-formdata';
import type { Actions } from './$types';
import { VehicleSchema } from '#lib/validations/vehicle.validate.js';
import { safeParse } from 'valibot';

export const actions: Actions = {
	default: async ({ request }) => {
		try {
			const formData = await request.formData();
			const body = decode(formData, {
				numbers: ['year', 'daily_rate', 'security_deposit']
			});

			const result = safeParse(VehicleSchema, body);

			if (!result.success) {
				console.log(result.issues);
			}

			return { test: 'test' };
		} catch (err) {
			console.log(err);
		}
	}
};
