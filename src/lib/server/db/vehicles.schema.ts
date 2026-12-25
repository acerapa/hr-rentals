import {
	VehicleCategory,
	VehicleFuelType,
	VehicleStatus,
	VehicleTransmission
} from '#lib/const/enum.ts';
import { integer, pgEnum, pgTable, text, uuid, varchar } from 'drizzle-orm/pg-core';
import type { InferSelectModel } from 'drizzle-orm';
import { timestamps } from './commom';

export type VehicleRow = InferSelectModel<typeof vehicles>;

export const vehicleStatusEnum = pgEnum('vehicle_status', [
	VehicleStatus.AVAILABLE,
	VehicleStatus.RENTED,
	VehicleStatus.MAINTENANCE,
	VehicleStatus.INACTIVE
]);

export const vehicleCategoryEnum = pgEnum('vehicle_category', [
	VehicleCategory.SEDAN,
	VehicleCategory.SUV,
	VehicleCategory.PICKUP,
	VehicleCategory.VAN,
	VehicleCategory.HATCHBACK
]);

export const vehicleTransmissionEnum = pgEnum('vehicle_transmission', [
	VehicleTransmission.AUTOMATIC,
	VehicleTransmission.MANUAL,
	VehicleTransmission.CVT
]);

export const vehicleFuelTypeEnum = pgEnum('vehicle_fuel_type', [
	VehicleFuelType.GASOLINE,
	VehicleFuelType.DIESEL,
	VehicleFuelType.HYBRID,
	VehicleFuelType.ELECTRIC
]);

export const vehicles = pgTable('vehicles', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 100 }).notNull(),
	year: integer(),
	plateNumber: varchar('plate_number', { length: 20 }).notNull().unique(),
	category: vehicleCategoryEnum().notNull(),
	transmission: vehicleTransmissionEnum(),
	fuelType: vehicleFuelTypeEnum('fuel_type'),
	status: vehicleStatusEnum().notNull().default(VehicleStatus.AVAILABLE),
	dailyRate: integer('daily_rate').notNull(),
	odometer: integer().default(0).notNull(),
	vin: varchar('vin', { length: 50 }).unique(),
	notes: text().default('').notNull(),
	color: varchar('color', { length: 7 }).default('#6366f1').notNull(),
	...timestamps
});
