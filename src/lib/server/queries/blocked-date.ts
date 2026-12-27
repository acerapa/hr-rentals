import { and, asc, eq, gt, lt, sql } from 'drizzle-orm';
import type { BlockedDateId } from '#lib/validations/blocked-date.validate.js';
import { db } from '../db';
import { blockedDates } from '../db/blocked-dates.schema';

export const getBlockedDates = async () => {
	return await db.query.blockedDates.findMany({
		with: { vehicle: true },
		orderBy: asc(blockedDates.startDate)
	});
};

// Same overlap rule as bookings: a.start < b.end AND b.start < a.end. Blocked
// days stay date-based; the ::timestamp casts make the comparison explicit so
// a time-aware booking range is tested against whole blocked days (a bare
// date column would otherwise truncate the datetime parameter's time).
export const findConflictingBlockedDates = async ({
	vehicleId,
	startAt,
	endAt
}: {
	vehicleId: string;
	startAt: string;
	endAt: string;
}) => {
	return await db
		.select({ id: blockedDates.id })
		.from(blockedDates)
		.where(
			and(
				eq(blockedDates.vehicleId, vehicleId),
				lt(sql`${blockedDates.startDate}::timestamp`, endAt),
				gt(sql`${blockedDates.endDate}::timestamp`, startAt)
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
