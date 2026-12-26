import { asc } from 'drizzle-orm';
import type { Customer } from '#lib/validations/booking.validate.js';
import { db } from '../db';
import { customers } from '../db/customers.schema';

export const getCustomers = async () => {
	return await db.select().from(customers).orderBy(asc(customers.name));
};

export const addCustomer = async (data: Customer) => {
	return await db
		.insert(customers)
		.values({
			name: data.name,
			email: data.email || null,
			phone: data.phone || null,
			notes: ''
		})
		.returning();
};
