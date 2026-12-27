import { object, optional, pipe, regex, string, trim, uuid, type InferOutput } from 'valibot';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const BlockedDateSchema = object({
	vehicle_id: pipe(string('Vehicle is required'), trim(), uuid('Vehicle is not a valid uuid')),
	start_date: pipe(string('Start date is required'), trim(), regex(ISO_DATE, 'Invalid start date')),
	end_date: pipe(string('End date is required'), trim(), regex(ISO_DATE, 'Invalid end date')),
	reason: optional(pipe(string('Reason must be text'), trim()))
});

export type BlockedDate = InferOutput<typeof BlockedDateSchema>;

export const BlockedDateIdSchema = object({
	id: pipe(
		string('Blocked date id is required'),
		trim(),
		uuid('Blocked date id is not a valid uuid')
	)
});

export type BlockedDateId = InferOutput<typeof BlockedDateIdSchema>;
