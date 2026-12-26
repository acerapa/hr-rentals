import {
	email,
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

export const CustomerSchema = object({
	name: pipe(string('Name is required'), trim(), nonEmpty('Name cannot be empty')),
	email: optional(pipe(string('Email must be text'), trim(), email('Email is not valid'))),
	phone: optional(pipe(string('Phone must be text'), trim()))
});

export type Customer = InferOutput<typeof CustomerSchema>;

export const CustomerIdSchema = object({
	id: pipe(string('Customer id is required'), trim(), uuid('Customer id is not a valid uuid'))
});

export type CustomerId = InferOutput<typeof CustomerIdSchema>;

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

export const BookingIdSchema = object({
	id: pipe(string('Booking id is required'), trim(), uuid('Booking id is not a valid uuid'))
});

export type BookingId = InferOutput<typeof BookingIdSchema>;
