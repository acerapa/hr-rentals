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
		.from(vehicles);
};

export const addVehicle = async () => {
  // code ...
}
