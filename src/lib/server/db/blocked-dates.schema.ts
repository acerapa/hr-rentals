import { date, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import type { InferSelectModel } from 'drizzle-orm';
import { timestamps } from './commom';
import { user } from './auth.schema';
import { vehicles } from './vehicles.schema';

export type BlockedDateRow = InferSelectModel<typeof blockedDates>;

// Whole-day closures (maintenance, repairs) that occupy a vehicle's date
// range exactly like an active booking does. Range is [start, end).
export const blockedDates = pgTable('blocked_dates', {
	id: uuid('id').primaryKey().defaultRandom(),
	vehicleId: uuid('vehicle_id')
		.notNull()
		.references(() => vehicles.id),
	startDate: date('start_date', { mode: 'string' }).notNull(),
	endDate: date('end_date', { mode: 'string' }).notNull(),
	reason: text().default('').notNull(),
	createdBy: text('created_by').references(() => user.id),
	...timestamps
});

export const blockedDatesRelations = relations(blockedDates, ({ one }) => ({
	vehicle: one(vehicles, {
		fields: [blockedDates.vehicleId],
		references: [vehicles.id]
	})
}));
