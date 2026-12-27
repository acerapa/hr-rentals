import { BookingStatus, VehicleStatus } from '#lib/const/enum.ts';
import { ACTIVE_BOOKING_STATUSES, rentalDays, todayISO } from '#lib/const/booking.ts';
import { and, desc, eq, inArray, lt, gt, notInArray } from 'drizzle-orm';
import type { BookingId } from '#lib/validations/booking.validate.js';
import { db } from '../db';
import { blockedDates } from '../db/blocked-dates.schema';
import { bookings } from '../db/bookings.schema';
import { vehicles } from '../db/vehicles.schema';
import { findConflictingMaintenance } from './maintenance.js';

export const getBookings = async () => {
	return await db.query.bookings.findMany({
		orderBy: desc(bookings.startDate),
		with: {
			customer: true,
			vehicle: true
		}
	});
};

// Two ranges overlap iff a.start < b.end AND b.start < a.end.
export const findConflictingBookings = async ({
	vehicleId,
	startDate,
	endDate
}: {
	vehicleId: string;
	startDate: string;
	endDate: string;
}) => {
	return await db
		.select({ id: bookings.id, startDate: bookings.startDate, endDate: bookings.endDate })
		.from(bookings)
		.where(
			and(
				eq(bookings.vehicleId, vehicleId),
				inArray(bookings.status, ACTIVE_BOOKING_STATUSES),
				lt(bookings.startDate, endDate),
				gt(bookings.endDate, startDate)
			)
		);
};

async function loadBookingOrThrow(id: string) {
	const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
	if (!booking) throw new Error(`Booking ${id} not found`);
	return booking;
}

type TransactionClient = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Loads a booking plus every member of its group (a standalone booking is
// its own group). Accepts the shared db or a transaction client.
async function loadTransitionGroup(executor: typeof db | TransactionClient, bookingId: string) {
	const [booking] = await executor.select().from(bookings).where(eq(bookings.id, bookingId));
	if (!booking) throw new Error(`Booking ${bookingId} not found`);

	const memberIds = booking.parentId
		? (
				await executor
					.select({ id: bookings.id })
					.from(bookings)
					.where(eq(bookings.parentId, booking.parentId))
			).map((member) => member.id)
		: [booking.id];

	const group = await executor.select().from(bookings).where(inArray(bookings.id, memberIds));
	return { booking, group };
}

export const createBooking = async ({
	customerId,
	vehicleIds,
	startDate,
	endDate,
	notes,
	createdBy
}: {
	customerId: string;
	vehicleIds: string[];
	startDate: string;
	endDate: string;
	notes?: string;
	createdBy?: string | null;
}) => {
	const vehicleRows = await db
		.select({ id: vehicles.id, dailyRate: vehicles.dailyRate })
		.from(vehicles)
		.where(inArray(vehicles.id, vehicleIds));
	if (vehicleRows.length !== vehicleIds.length) {
		throw new Error('One or more selected vehicles no longer exist');
	}

	const days = rentalDays(startDate, endDate);
	const groupId = vehicleIds.length > 1 ? crypto.randomUUID() : null;

	return await db.transaction(async (tx) => {
		const inserted = [];
		for (const vehicle of vehicleRows) {
			const [row] = await tx
				.insert(bookings)
				.values({
					parentId: groupId,
					customerId,
					vehicleId: vehicle.id,
					startDate,
					endDate,
					status: BookingStatus.CONFIRMED,
					dailyRateSnapshot: vehicle.dailyRate,
					totalAmount: vehicle.dailyRate * days,
					notes: notes ?? '',
					createdBy: createdBy ?? null
				})
				.returning();
			inserted.push(row);
		}
		return inserted;
	});
};

// Edits apply to the whole group: members share customer and dates by design,
// and a half-edited group would break the availability math.
export const updateBooking = async ({
	id,
	customerId,
	startDate,
	endDate,
	notes
}: {
	id: string;
	customerId: string;
	startDate: string;
	endDate: string;
	notes?: string;
}) => {
	const { group } = await loadTransitionGroup(db, id);

	const editable = group.every(
		(member) => member.status === BookingStatus.PENDING || member.status === BookingStatus.CONFIRMED
	);
	if (!editable) {
		throw new Error('Only pending or confirmed bookings can be edited');
	}

	// A booking that already started may keep its past start date (operational
	// adjustment), but no edit may push a start further into the past.
	const today = todayISO();
	if (startDate < today && group.some((member) => startDate < member.startDate)) {
		throw new Error('Start date cannot be in the past');
	}

	const groupIds = group.map((member) => member.id);
	for (const member of group) {
		const conflicts = await db
			.select({ id: bookings.id })
			.from(bookings)
			.where(
				and(
					eq(bookings.vehicleId, member.vehicleId),
					inArray(bookings.status, ACTIVE_BOOKING_STATUSES),
					lt(bookings.startDate, endDate),
					gt(bookings.endDate, startDate),
					notInArray(bookings.id, groupIds)
				)
			);
		if (conflicts.length > 0) {
			throw new Error('One of the vehicles is already booked for part of that range');
		}
		const blocked = await db
			.select({ id: blockedDates.id })
			.from(blockedDates)
			.where(
				and(
					eq(blockedDates.vehicleId, member.vehicleId),
					lt(blockedDates.startDate, endDate),
					gt(blockedDates.endDate, startDate)
				)
			);
		if (blocked.length > 0) {
			throw new Error('One of the vehicles is blocked for maintenance over part of that range');
		}
		const inShop = await findConflictingMaintenance({
			vehicleId: member.vehicleId,
			startDate,
			endDate
		});
		if (inShop.length > 0) {
			throw new Error('One of the vehicles is in the shop for maintenance over part of that range');
		}
	}

	const days = rentalDays(startDate, endDate);
	await db.transaction(async (tx) => {
		for (const member of group) {
			await tx
				.update(bookings)
				.set({
					customerId,
					startDate,
					endDate,
					notes: notes ?? '',
					totalAmount: member.dailyRateSnapshot * days
				})
				.where(eq(bookings.id, member.id));
		}
	});
	return group;
};

export const confirmBooking = async ({ id }: BookingId) => {
	const booking = await loadBookingOrThrow(id);
	if (booking.status !== BookingStatus.PENDING) {
		throw new Error('Only pending bookings can be confirmed');
	}
	await db.update(bookings).set({ status: BookingStatus.CONFIRMED }).where(eq(bookings.id, id));
	return booking;
};

export const pickUpBooking = async ({ id }: BookingId) => {
	return await db.transaction(async (tx) => {
		const { group } = await loadTransitionGroup(tx, id);

		if (group.some((member) => member.status !== BookingStatus.CONFIRMED)) {
			throw new Error('Only confirmed bookings can be picked up');
		}

		// Fail the whole pickup if any vehicle is unavailable — the booking
		// statuses and vehicle statuses must not diverge.
		for (const member of group) {
			const updated = await tx
				.update(vehicles)
				.set({ status: VehicleStatus.RENTED })
				.where(and(eq(vehicles.id, member.vehicleId), eq(vehicles.status, VehicleStatus.AVAILABLE)))
				.returning({ id: vehicles.id });
			if (updated.length === 0) {
				throw new Error('A selected vehicle is no longer available for pickup');
			}
		}

		await tx
			.update(bookings)
			.set({ status: BookingStatus.PICKED_UP })
			.where(
				inArray(
					bookings.id,
					group.map((member) => member.id)
				)
			);
		return group;
	});
};

export const completeBooking = async ({ id }: BookingId) => {
	return await db.transaction(async (tx) => {
		const { group } = await loadTransitionGroup(tx, id);

		if (group.some((member) => member.status !== BookingStatus.PICKED_UP)) {
			throw new Error('Only picked-up bookings can be completed');
		}

		await tx
			.update(bookings)
			.set({ status: BookingStatus.COMPLETED })
			.where(
				inArray(
					bookings.id,
					group.map((member) => member.id)
				)
			);
		// A vehicle dragged to maintenance mid-rental stays there (approved
		// design); otherwise it returns to available.
		for (const member of group) {
			await tx
				.update(vehicles)
				.set({ status: VehicleStatus.AVAILABLE })
				.where(and(eq(vehicles.id, member.vehicleId), eq(vehicles.status, VehicleStatus.RENTED)));
		}
		return group;
	});
};

export const cancelBooking = async ({ id }: BookingId) => {
	const { group } = await loadTransitionGroup(db, id);

	if (group.some((member) => member.status === BookingStatus.PICKED_UP)) {
		throw new Error('A picked-up booking cannot be cancelled — complete it instead');
	}
	if (group.some((member) => member.status === BookingStatus.COMPLETED)) {
		throw new Error('A completed booking cannot be cancelled');
	}

	// Terminal members (cancelled / no-show) keep their status.
	const cancellableIds = group
		.filter(
			(member) =>
				member.status === BookingStatus.PENDING || member.status === BookingStatus.CONFIRMED
		)
		.map((member) => member.id);
	if (cancellableIds.length === 0) {
		throw new Error('This booking has no cancellable members');
	}

	await db
		.update(bookings)
		.set({ status: BookingStatus.CANCELLED })
		.where(inArray(bookings.id, cancellableIds));
	return group;
};

export const markNoShow = async ({ id }: BookingId) => {
	const booking = await loadBookingOrThrow(id);
	if (booking.status !== BookingStatus.CONFIRMED) {
		throw new Error('Only confirmed bookings can be marked as no-show');
	}
	await db.update(bookings).set({ status: BookingStatus.NO_SHOW }).where(eq(bookings.id, id));
	return booking;
};
