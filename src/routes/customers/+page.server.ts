import {
	addCustomer,
	countCustomerBookings,
	deleteCustomer,
	getCustomerBookings,
	getCustomers,
	updateCustomer
} from '#lib/server/queries/customer.js';
import { CustomerIdSchema, CustomerSchema } from '#lib/validations/customer.validate.js';
import { fail, type Actions } from '@sveltejs/kit';
import { safeParse } from 'valibot';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	return { customers: await getCustomers() };
};

function parseCustomerForm(formData: FormData) {
	return safeParse(CustomerSchema, {
		name: formData.get('name'),
		email: formData.get('email') || undefined,
		phone: formData.get('phone') || undefined,
		notes: formData.get('notes') || undefined
	});
}

function parseId(formData: FormData) {
	return safeParse(CustomerIdSchema, { id: formData.get('id') });
}

export const actions: Actions = {
	create: async ({ request }) => {
		const result = parseCustomerForm(await request.formData());
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}
		await addCustomer(result.output);
		return { success: true };
	},

	update: async ({ request }) => {
		const formData = await request.formData();
		const idResult = parseId(formData);
		if (!idResult.success) {
			return fail(422, { message: 'Validation fails', issues: idResult.issues });
		}

		const result = parseCustomerForm(formData);
		if (!result.success) {
			return fail(422, { message: 'Validation fails', issues: result.issues });
		}

		await updateCustomer({ id: idResult.output.id, ...result.output });
		return { success: true };
	},

	delete: async ({ request }) => {
		const idResult = parseId(await request.formData());
		if (!idResult.success) {
			return fail(422, { message: 'Validation fails', issues: idResult.issues });
		}

		const bookingCount = await countCustomerBookings(idResult.output);
		if (bookingCount > 0) {
			return fail(409, {
				message: `This customer has ${bookingCount} booking(s) — remove them before deleting the customer`
			});
		}

		await deleteCustomer(idResult.output);
		return { success: true };
	},

	getBookings: async ({ request }) => {
		const idResult = parseId(await request.formData());
		if (!idResult.success) {
			return fail(422, { message: 'Validation fails', issues: idResult.issues });
		}
		return { bookings: await getCustomerBookings(idResult.output) };
	}
};
