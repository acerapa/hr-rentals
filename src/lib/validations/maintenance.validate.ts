import { MaintenanceType } from '#lib/const/enum.ts';
import {
	enum_,
	integer,
	minValue,
	nonEmpty,
	number,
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

export const MaintenanceRecordSchema = object({
	vehicle_id: pipe(string('Vehicle is required'), trim(), uuid('Vehicle is not a valid uuid')),
	type: enum_(MaintenanceType, 'Type must be a valid selection'),
	scheduled_date: pipe(
		string('Scheduled date is required'),
		trim(),
		regex(ISO_DATE, 'Invalid scheduled date')
	),
	vendor: optional(pipe(string('Vendor must be text'), trim(), nonEmpty('Vendor cannot be empty'))),
	notes: optional(pipe(string('Notes must be text'), trim()))
});

export type MaintenanceRecord = InferOutput<typeof MaintenanceRecordSchema>;

export const MaintenanceIdSchema = object({
	id: pipe(string('Maintenance id is required'), trim(), uuid('Maintenance id is not a valid uuid'))
});

export type MaintenanceId = InferOutput<typeof MaintenanceIdSchema>;

// Completion captures the work outcome. Numeric fields arrive as form strings
// and are decoded by the action (decode-formdata), matching the vehicle pattern.
export const CompleteMaintenanceSchema = object({
	id: pipe(
		string('Maintenance id is required'),
		trim(),
		uuid('Maintenance id is not a valid uuid')
	),
	completed_date: pipe(
		string('Completed date is required'),
		trim(),
		regex(ISO_DATE, 'Invalid completed date')
	),
	odometer_at_service: optional(
		pipe(
			number('Odometer must be a number'),
			integer('Odometer must be a whole number'),
			minValue(0, 'Odometer cannot be negative')
		)
	),
	cost: optional(
		pipe(
			number('Cost must be a number'),
			integer('Cost must be a whole number'),
			minValue(0, 'Cost cannot be negative')
		)
	)
});

export type CompleteMaintenance = InferOutput<typeof CompleteMaintenanceSchema>;
