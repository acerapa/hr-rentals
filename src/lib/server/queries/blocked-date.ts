import { and, asc, eq, gt, lt } from 'drizzle-orm';
import type { BlockedDateId } from '#lib/validations/blocked-date.validate.js';
import { db } from '../db';
import { blockedDates } from '../db/blocked-dates.schema';

export const getBlockedDates = async () => {
	return await db.query.blockedDates.findMany({
		with: { vehicle: true },
		orderBy: asc(blockedDates.startDate)
	});
};

// Same overlap rule as bookings: a.start < b.end AND b.start < a.end.
export const findConflictingBlockedDates = async ({
	vehicleId,
	startDate,
	endDate
}: {
	vehicleId: string;
	startDate: string;
	endDate: string;
}) => {
	return await db
		.select({ id: blockedDates.id })
		.from(blockedDates)
		.where(
			and(
				eq(blockedDates.vehicleId, vehicleId),
				lt(blockedDates.startDate, endDate),
				gt(blockedDates.endDate, startDate)
			)
		);
};

export const createBlockedDate = async ({
	vehicleId,
	startDate,
	endDate,
	reason,
	createdBy
}: {
	vehicleId: string;
	startDate: string;
	endDate: string;
	reason?: string;
	createdBy?: string | null;
}) => {
	const [row] = await db
		.insert(blockedDates)
		.values({
			vehicleId,
			startDate,
			endDate,
			reason: reason ?? '',
			createdBy: createdBy ?? null
		})
		.returning();
	return row;
};

export const deleteBlockedDate = async ({ id }: BlockedDateId) => {
	await db.delete(blockedDates).where(eq(blockedDates.id, id));
};
