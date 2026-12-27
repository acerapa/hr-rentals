import { BookingStatus } from '#lib/const/enum.ts';
import { integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import type { InferSelectModel } from 'drizzle-orm';
import { timestamps } from './commom';
import { user } from './auth.schema';
import { customers } from './customers.schema';
import { vehicles } from './vehicles.schema';

export type BookingRow = InferSelectModel<typeof bookings>;

export const bookingStatusEnum = pgEnum('booking_status', [
	BookingStatus.PENDING,
	BookingStatus.CONFIRMED,
	BookingStatus.PICKED_UP,
	BookingStatus.COMPLETED,
	BookingStatus.CANCELLED,
	BookingStatus.NO_SHOW
]);

export const bookings = pgTable('bookings', {
	id: uuid('id').primaryKey().defaultRandom(),
	// Group token shared by all bookings created together (multi-vehicle
	// rentals); NULL for standalone bookings. Deliberately not a row FK —
	// the group is an identifier, not a leader row.
	parentId: uuid('parent_id'),
	customerId: uuid('customer_id')
		.notNull()
		.references(() => customers.id),
	vehicleId: uuid('vehicle_id')
		.notNull()
		.references(() => vehicles.id),
	// Naive local wall clock; endAt is the return moment, when the vehicle is
	// bookable again. Reads normalize to the app's canonical T-separated form
	// (fromDbTimestamp in #lib/const/booking.ts).
	startAt: timestamp('start_at', { mode: 'string' }).notNull(),
	endAt: timestamp('end_at', { mode: 'string' }).notNull(),
	status: bookingStatusEnum().notNull().default(BookingStatus.PENDING),
	dailyRateSnapshot: integer('daily_rate_snapshot').notNull(),
	totalAmount: integer('total_amount').notNull(),
	notes: text().default('').notNull(),
	createdBy: text('created_by').references(() => user.id),
	...timestamps
});

export const bookingsRelations = relations(bookings, ({ one }) => ({
	customer: one(customers, {
		fields: [bookings.customerId],
		references: [customers.id]
	}),
	vehicle: one(vehicles, {
		fields: [bookings.vehicleId],
		references: [vehicles.id]
	})
}));
