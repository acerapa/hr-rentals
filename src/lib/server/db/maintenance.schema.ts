import { MaintenanceStatus, MaintenanceType } from '#lib/const/enum.ts';
import { date, integer, pgEnum, pgTable, text, uuid, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import type { InferSelectModel } from 'drizzle-orm';
import { timestamps } from './commom';
import { user } from './auth.schema';
import { vehicles } from './vehicles.schema';

export type MaintenanceRow = InferSelectModel<typeof maintenanceRecords>;

export const maintenanceTypeEnum = pgEnum('maintenance_type', [
	MaintenanceType.SERVICE,
	MaintenanceType.REPAIR,
	MaintenanceType.INSPECTION,
	MaintenanceType.BODYWORK
]);

export const maintenanceStatusEnum = pgEnum('maintenance_status', [
	MaintenanceStatus.SCHEDULED,
	MaintenanceStatus.IN_PROGRESS,
	MaintenanceStatus.COMPLETED,
	MaintenanceStatus.CANCELLED
]);

export const maintenanceRecords = pgTable('maintenance_records', {
	id: uuid('id').primaryKey().defaultRandom(),
	vehicleId: uuid('vehicle_id')
		.notNull()
		.references(() => vehicles.id),
	createdBy: text('created_by').references(() => user.id),
	type: maintenanceTypeEnum().notNull(),
	status: maintenanceStatusEnum().notNull().default(MaintenanceStatus.SCHEDULED),
	scheduledDate: date('scheduled_date', { mode: 'string' }).notNull(),
	completedDate: date('completed_date', { mode: 'string' }),
	odometerAtService: integer('odometer_at_service'),
	cost: integer(),
	vendor: varchar('vendor', { length: 100 }),
	notes: text().default('').notNull(),
	...timestamps
});

export const maintenanceRelations = relations(maintenanceRecords, ({ one }) => ({
	vehicle: one(vehicles, {
		fields: [maintenanceRecords.vehicleId],
		references: [vehicles.id]
	})
}));
