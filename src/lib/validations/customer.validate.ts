import {
	email,
	nonEmpty,
	object,
	optional,
	pipe,
	string,
	trim,
	uuid,
	type InferOutput
} from 'valibot';

export const CustomerSchema = object({
	name: pipe(string('Name is required'), trim(), nonEmpty('Name cannot be empty')),
	email: optional(pipe(string('Email must be text'), trim(), email('Email is not valid'))),
	phone: optional(pipe(string('Phone must be text'), trim())),
	notes: optional(pipe(string('Notes must be text'), trim()))
});

export type Customer = InferOutput<typeof CustomerSchema>;

export const CustomerIdSchema = object({
	id: pipe(string('Customer id is required'), trim(), uuid('Customer id is not a valid uuid'))
});

export type CustomerId = InferOutput<typeof CustomerIdSchema>;
