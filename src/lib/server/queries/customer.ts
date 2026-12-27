import { asc, eq, sql } from 'drizzle-orm';
import { canonicalizeBookingTimes } from '#lib/const/booking.ts';
import type { Customer, CustomerId } from '#lib/validations/customer.validate.js';
import { db } from '../db';
import { bookings } from '../db/bookings.schema';
import { customers } from '../db/customers.schema';

export const getCustomers = async () => {
	return await db
		.select({
			id: customers.id,
			name: customers.name,
			email: customers.email,
			phone: customers.phone,
			notes: customers.notes,
			bookingCount: sql<number>`(select count(*)::int from ${bookings} where ${bookings.customerId} = ${customers.id})`
		})
		.from(customers)
		.orderBy(asc(customers.name));
};

export const addCustomer = async (data: Customer) => {
	return await db
		.insert(customers)
		.values({
			name: data.name,
			email: data.email || null,
			phone: data.phone || null,
			notes: data.notes ?? ''
		})
		.returning();
};

export const updateCustomer = async ({ id, ...data }: CustomerId & Customer) => {
	return await db
		.update(customers)
		.set({
			name: data.name,
			email: data.email || null,
			phone: data.phone || null,
			notes: data.notes ?? ''
		})
		.where(eq(customers.id, id))
		.returning();
};

export const deleteCustomer = async ({ id }: CustomerId) => {
	return await db.delete(customers).where(eq(customers.id, id)).returning();
};

// Shown in the delete guard: a customer with bookings can't be removed until
// their bookings are gone (bookings.customer_id is a non-cascading FK).
export const countCustomerBookings = async ({ id }: CustomerId) => {
	const [row] = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(bookings)
		.where(eq(bookings.customerId, id));
	return row.count;
};

export const getCustomerBookings = async ({ id }: CustomerId) => {
	const rows = await db.query.bookings.findMany({
		where: eq(bookings.customerId, id),
		orderBy: (bookings, { desc }) => [desc(bookings.startAt)],
		with: { vehicle: true }
	});
	return rows.map(canonicalizeBookingTimes);
};
