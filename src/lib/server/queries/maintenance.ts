import {
	BookingStatus,
	MaintenanceStatus,
	MaintenanceType,
	VehicleStatus
} from '#lib/const/enum.ts';
import { and, desc, eq, inArray, lt, or, sql } from 'drizzle-orm';
import type { CompleteMaintenance, MaintenanceId } from '#lib/validations/maintenance.validate.js';
import { db } from '../db';
import { bookings } from '../db/bookings.schema';
import { maintenanceRecords } from '../db/maintenance.schema';
import { vehicles } from '../db/vehicles.schema';

export const getMaintenanceRecords = async () => {
	return await db.query.maintenanceRecords.findMany({
		with: { vehicle: true },
		// Open records first so they can't be forgotten (design doc pitfall).
		orderBy: [
			sql`case when ${maintenanceRecords.status} = 'in_progress' then 0
				when ${maintenanceRecords.status} = 'scheduled' then 1
				else 2 end`,
			desc(maintenanceRecords.scheduledDate)
		]
	});
};

export const createMaintenanceRecord = async ({
	vehicleId,
	type,
	scheduledDate,
	vendor,
	notes,
	createdBy
}: {
	vehicleId: string;
	type: MaintenanceType;
	scheduledDate: string;
	vendor?: string;
	notes?: string;
	createdBy?: string | null;
}) => {
	return await db
		.insert(maintenanceRecords)
		.values({
			vehicleId,
			type,
			status: MaintenanceStatus.SCHEDULED,
			scheduledDate,
			vendor: vendor || null,
			notes: notes ?? '',
			createdBy: createdBy ?? null
		})
		.returning();
};

// The shared maintenance guard (design doc decision #3): future commitments
// (pending/confirmed bookings) block work from starting; a vehicle mid-rental
// (picked_up) may enter maintenance. Used by both the Fleet status control
// and the maintenance module's "Start work".
export const findBookingsBlockingMaintenance = async (vehicleId: string) => {
	const today = new Date().toISOString().slice(0, 10);
	return await db
		.select({ id: bookings.id })
		.from(bookings)
		.where(
			and(
				eq(bookings.vehicleId, vehicleId),
				inArray(bookings.status, [BookingStatus.PENDING, BookingStatus.CONFIRMED]),
				sql`${bookings.endAt} >= ${today}`
			)
		);
};

// An in_progress record occupies the vehicle from scheduled_date until
// completed_date — or indefinitely while still open (design doc decision #2).
// The date columns are cast to timestamps so time-aware booking ranges are
// compared against whole maintenance days.
export const findConflictingMaintenance = async ({
	vehicleId,
	startAt,
	endAt
}: {
	vehicleId: string;
	startAt: string;
	endAt: string;
}) => {
	return await db
		.select({ id: maintenanceRecords.id, scheduledDate: maintenanceRecords.scheduledDate })
		.from(maintenanceRecords)
		.where(
			and(
				eq(maintenanceRecords.vehicleId, vehicleId),
				eq(maintenanceRecords.status, MaintenanceStatus.IN_PROGRESS),
				lt(sql`${maintenanceRecords.scheduledDate}::timestamp`, endAt),
				or(
					sql`${maintenanceRecords.completedDate} is null`,
					sql`${maintenanceRecords.completedDate}::timestamp > ${startAt}`
				)
			)
		);
};

// Releases a vehicle after work ends: back to the customer if a picked_up
// booking is still active, otherwise available. Only flips a vehicle that is
// actually in maintenance.
async function releaseVehicle(
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
	vehicleId: string
) {
	const [pickedUp] = await tx
		.select({ id: bookings.id })
		.from(bookings)
		.where(and(eq(bookings.vehicleId, vehicleId), eq(bookings.status, BookingStatus.PICKED_UP)));

	const target = pickedUp ? VehicleStatus.RENTED : VehicleStatus.AVAILABLE;
	await tx
		.update(vehicles)
		.set({ status: target })
		.where(and(eq(vehicles.id, vehicleId), eq(vehicles.status, VehicleStatus.MAINTENANCE)));
}

export const startMaintenanceRecord = async ({ id }: MaintenanceId) => {
	return await db.transaction(async (tx) => {
		const [record] = await tx
			.select()
			.from(maintenanceRecords)
			.where(eq(maintenanceRecords.id, id));
		if (!record) throw new Error('Maintenance record not found');
		if (record.status !== MaintenanceStatus.SCHEDULED) {
			throw new Error('Only scheduled records can be started');
		}

		const blocking = await findBookingsBlockingMaintenance(record.vehicleId);
		if (blocking.length > 0) {
			throw new Error(
				`Vehicle has ${blocking.length} booking(s) — complete or cancel them before starting work`
			);
		}

		await tx
			.update(maintenanceRecords)
			.set({ status: MaintenanceStatus.IN_PROGRESS })
			.where(eq(maintenanceRecords.id, id));
		await tx
			.update(vehicles)
			.set({ status: VehicleStatus.MAINTENANCE })
			.where(eq(vehicles.id, record.vehicleId));
		return record;
	});
};

export const completeMaintenanceRecord = async ({
	id,
	completed_date: completedDate,
	odometer_at_service: odometerAtService,
	cost
}: CompleteMaintenance) => {
	return await db.transaction(async (tx) => {
		const [record] = await tx
			.select()
			.from(maintenanceRecords)
			.where(eq(maintenanceRecords.id, id));
		if (!record) throw new Error('Maintenance record not found');
		if (record.status !== MaintenanceStatus.IN_PROGRESS) {
			throw new Error('Only in-progress records can be completed');
		}

		const [vehicle] = await tx
			.select({ odometer: vehicles.odometer })
			.from(vehicles)
			.where(eq(vehicles.id, record.vehicleId));
		if (odometerAtService !== undefined && vehicle && odometerAtService < vehicle.odometer) {
			throw new Error(`Odometer cannot be lower than the current reading (${vehicle.odometer} km)`);
		}

		await tx
			.update(maintenanceRecords)
			.set({
				status: MaintenanceStatus.COMPLETED,
				completedDate,
				odometerAtService: odometerAtService ?? null,
				cost: cost ?? null
			})
			.where(eq(maintenanceRecords.id, id));

		if (odometerAtService !== undefined) {
			await tx
				.update(vehicles)
				.set({ odometer: odometerAtService })
				.where(eq(vehicles.id, record.vehicleId));
		}
		await releaseVehicle(tx, record.vehicleId);
		return record;
	});
};

export const cancelMaintenanceRecord = async ({ id }: MaintenanceId) => {
	return await db.transaction(async (tx) => {
		const [record] = await tx
			.select()
			.from(maintenanceRecords)
			.where(eq(maintenanceRecords.id, id));
		if (!record) throw new Error('Maintenance record not found');
		if (
			record.status !== MaintenanceStatus.SCHEDULED &&
			record.status !== MaintenanceStatus.IN_PROGRESS
		) {
			throw new Error('This record can no longer be cancelled');
		}

		await tx
			.update(maintenanceRecords)
			.set({ status: MaintenanceStatus.CANCELLED })
			.where(eq(maintenanceRecords.id, id));
		if (record.status === MaintenanceStatus.IN_PROGRESS) {
			await releaseVehicle(tx, record.vehicleId);
		}
		return record;
	});
};
