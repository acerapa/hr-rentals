import {
	nonEmpty,
	object,
	optional,
	pipe,
	regex,
	string,
	transform,
	trim,
	uuid,
	type InferOutput
} from 'valibot';

// vehicle_ids arrives from the form as a comma-separated list; the action
// splits it and the query layer rejects ids that no longer exist.

// <input type="datetime-local"> submits "YYYY-MM-DDTHH:mm" (seconds appear
// only when a step forces them); normalize to the canonical
// "YYYY-MM-DDTHH:mm:ss" so every stored and compared value has one shape.
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

function canonicalTimestamp(message: string) {
	return pipe(
		string(message),
		trim(),
		regex(ISO_DATETIME, 'Invalid date/time'),
		transform((value) => (value.length === 16 ? `${value}:00` : value))
	);
}

export const CreateBookingSchema = object({
	vehicle_ids: pipe(
		string('Select at least one vehicle'),
		trim(),
		nonEmpty('Select at least one vehicle')
	),
	start_at: canonicalTimestamp('Start is required'),
	end_at: canonicalTimestamp('End is required'),
	notes: optional(pipe(string('Notes must be text'), trim()))
});

export type CreateBooking = InferOutput<typeof CreateBookingSchema>;

// Editing never changes the vehicle assignment (a group's vehicles move
// together); only the customer, the range, and notes are editable.
export const UpdateBookingSchema = object({
	id: pipe(string('Booking id is required'), trim(), uuid('Booking id is not a valid uuid')),
	start_at: canonicalTimestamp('Start is required'),
	end_at: canonicalTimestamp('End is required'),
	notes: optional(pipe(string('Notes must be text'), trim()))
});

export type UpdateBooking = InferOutput<typeof UpdateBookingSchema>;

export const BookingIdSchema = object({
	id: pipe(string('Booking id is required'), trim(), uuid('Booking id is not a valid uuid'))
});

export type BookingId = InferOutput<typeof BookingIdSchema>;
