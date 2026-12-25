import {
	VehicleCategory,
	VehicleFuelType,
	VehicleStatus,
	VehicleTransmission
} from '#lib/const/enum.js';
import {
	enum_,
	type InferOutput,
	integer,
	maxValue,
	minValue,
	nonEmpty,
	number,
	object,
	optional,
	pipe,
	string,
	trim,
	uuid
} from 'valibot';

const currentYear = new Date().getFullYear();

export const VehicleSchema = object({
	name: pipe(string('Name is required'), trim(), nonEmpty('Name cannot be empty')),
	year: pipe(
		number('Year is required'),
		integer('Year must be a whole number'),
		minValue(1900, 'Year must be 1900 or later'),
		maxValue(currentYear, `Year cannot be after ${currentYear}`)
	),
	plate_number: pipe(
		string('Plate number is required'),
		trim(),
		nonEmpty('Plate number cannot be empty')
	),
	category: enum_(VehicleCategory, 'Category must be a valid selection'),
	transmission: optional(enum_(VehicleTransmission, 'Transmission must be a valid selection')),
	fuel_type: optional(enum_(VehicleFuelType, 'Fuel type must be a valid selection')),
	status: optional(
		enum_(VehicleStatus, 'Status is required and should be with in the selection'),
		VehicleStatus.AVAILABLE
	),
	daily_rate: pipe(number('Daily rate is required'), minValue(0, 'Daily rate cannot be negative')),
	odometer: optional(
		pipe(
			number('Odometer must be a number'),
			integer('Odometer must be a whole number'),
			minValue(0, 'Odometer cannot be negative')
		)
	),
	vin: optional(pipe(string('VIN must be text'), trim())),
	notes: optional(pipe(string('Notes must be text'), trim()))
});

export type Vehicle = InferOutput<typeof VehicleSchema>;

export const VehicleIdSchema = object({
	id: pipe(string('Vehicle id is required'), trim(), uuid('Vehicle id is not a valid uuid'))
});

export type VehicleId = InferOutput<typeof VehicleIdSchema>;

export const VehicleStatusSchema = object({
	id: pipe(string('Vehicle id is required'), trim(), uuid('Vehicle id is not a valid uuid')),
	status: enum_(VehicleStatus, 'Status must be a valid selection')
});

export type VehicleStatusUpdate = InferOutput<typeof VehicleStatusSchema>;
