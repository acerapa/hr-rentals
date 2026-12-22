import { Vehicle } from '#lib/validations/vehicle.validate.js';
import { desc } from 'drizzle-orm';
import { db } from '../db';
import { vehicles } from '../db/vehicles.schema';

export const getVehicles = async () => {
	return await db
		.select({
			id: vehicles.id,
			brand: vehicles.brand,
			model: vehicles.model,
			year: vehicles.year,
			plateNumber: vehicles.plateNumber,
			dailyRate: vehicles.dailyRate,
			status: vehicles.status
    })
    .from(vehicles)
    .orderBy(desc(vehicles.created_at));
};

export const addVehicle = async (data: Vehicle) => {
	return await db
		.insert(vehicles)
		.values({
			brand: data.brand,
			model: data.model,
			year: data.year,
			plateNumber: data.plate_number,
			chassisNumber: data.chassis_number,
			engineNumber: data.engine_number,
			dailyRate: data.daily_rate,
			securityDeposit: data.security_deposit,
			status: data.status
		})
		.returning();
};
