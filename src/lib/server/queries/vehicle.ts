import type { Vehicle, VehicleId, VehicleStatusUpdate } from '#lib/validations/vehicle.validate.js';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { vehicles } from '../db/vehicles.schema';

export const getVehicles = async () => {
	return await db.select().from(vehicles).orderBy(desc(vehicles.created_at));
};

export const getFleetCount = async () => {
	const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(vehicles);
	return row.count;
};

export const addVehicle = async (data: Vehicle) => {
	return await db
		.insert(vehicles)
		.values({
			name: data.name,
			year: data.year,
			plateNumber: data.plate_number,
			category: data.category,
			transmission: data.transmission,
			fuelType: data.fuel_type,
			status: data.status,
			dailyRate: data.daily_rate,
			odometer: data.odometer ?? 0,
			vin: data.vin || null,
			notes: data.notes ?? ''
		})
		.returning();
};

export const updateVehicle = async ({ id, ...data }: VehicleId & Vehicle) => {
	return await db
		.update(vehicles)
		.set({
			name: data.name,
			year: data.year,
			plateNumber: data.plate_number,
			category: data.category,
			transmission: data.transmission,
			fuelType: data.fuel_type,
			status: data.status,
			dailyRate: data.daily_rate,
			odometer: data.odometer ?? 0,
			vin: data.vin || null,
			notes: data.notes ?? ''
		})
		.where(eq(vehicles.id, id))
		.returning();
};

export const deleteVehicle = async ({ id }: VehicleId) => {
	return await db.delete(vehicles).where(eq(vehicles.id, id)).returning();
};

export const updateVehicleStatus = async ({ id, status }: VehicleStatusUpdate) => {
	return await db.update(vehicles).set({ status }).where(eq(vehicles.id, id)).returning();
};
