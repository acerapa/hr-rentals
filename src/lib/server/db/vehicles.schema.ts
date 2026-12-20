import { VehicleStatus } from '#lib/const/enum.ts';
import { integer, pgEnum, pgTable, uuid, varchar } from 'drizzle-orm/pg-core';
import { timestamps } from './commom';

export const vehicleStatusEnum = pgEnum('vehicle_status', [
	VehicleStatus.AVAILABLE,
	VehicleStatus.RENTED,
	VehicleStatus.MAINTENANCE,
	VehicleStatus.INACTIVE
]);

export const vehicles = pgTable('vehicles', {
	id: uuid('id').primaryKey().defaultRandom(),
	brand: varchar({ length: 50 }).notNull(),
	model: varchar({ length: 50 }).notNull(),
	year: integer(),
	plateNumber: varchar('plate_number', { length: 20 }).notNull().unique(),
	chassisNumber: varchar('chassis_number', { length: 50 }).unique(),
	engineNumber: varchar('engine_number', { length: 50 }).unique(),
	dailyRate: integer('daily_rate').notNull(),
	securityDeposit: integer('security_deposit').default(0).notNull(),
	status: vehicleStatusEnum().default(VehicleStatus.AVAILABLE),
	...timestamps
});
