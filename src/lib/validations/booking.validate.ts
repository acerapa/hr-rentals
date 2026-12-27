import {
	nonEmpty,
	object,
	optional,
	pipe,
	regex,
	string,
	trim,
	uuid,
	type InferOutput
} from 'valibot';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// vehicle_ids arrives from the form as a comma-separated list; the action
// splits it and the query layer rejects ids that no longer exist.
export const CreateBookingSchema = object({
	vehicle_ids: pipe(
		string('Select at least one vehicle'),
		trim(),
		nonEmpty('Select at least one vehicle')
	),
	start_date: pipe(string('Start date is required'), trim(), regex(ISO_DATE, 'Invalid start date')),
	end_date: pipe(string('End date is required'), trim(), regex(ISO_DATE, 'Invalid end date')),
	notes: optional(pipe(string('Notes must be text'), trim()))
});

export type CreateBooking = InferOutput<typeof CreateBookingSchema>;

// Editing never changes the vehicle assignment (a group's vehicles move
// together); only the customer, the date range, and notes are editable.
export const UpdateBookingSchema = object({
	id: pipe(string('Booking id is required'), trim(), uuid('Booking id is not a valid uuid')),
	start_date: pipe(string('Start date is required'), trim(), regex(ISO_DATE, 'Invalid start date')),
	end_date: pipe(string('End date is required'), trim(), regex(ISO_DATE, 'Invalid end date')),
	notes: optional(pipe(string('Notes must be text'), trim()))
});

export type UpdateBooking = InferOutput<typeof UpdateBookingSchema>;

export const BookingIdSchema = object({
	id: pipe(string('Booking id is required'), trim(), uuid('Booking id is not a valid uuid'))
});

export type BookingId = InferOutput<typeof BookingIdSchema>;
