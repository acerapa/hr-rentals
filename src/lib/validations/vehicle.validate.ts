import { VehicleStatus } from '#lib/const/enum.js';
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
	trim
} from 'valibot';

const currentYear = new Date().getFullYear();

export const VehicleSchema = object({
	brand: pipe(string('Brand is required'), trim(), nonEmpty('Brand cannot be empty')),
	model: pipe(string('Model is required'), trim(), nonEmpty('Model cannot be empty')),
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
	chassis_number: pipe(
		string('Chassis number is required'),
		trim(),
		nonEmpty('Chassis number cannot be empty')
	),
	engine_number: pipe(
		string('Engine number is required'),
		trim(),
		nonEmpty('Engine number cannot be empty')
	),
	daily_rate: pipe(number('Daily rate is required'), minValue(0, 'Daily rate cannot be negative')),
	security_deposit: pipe(
		number('Security deposit is required'),
		minValue(0, 'Security deposit cannot be negative')
	),
	status: optional(
		enum_(VehicleStatus, 'Status is required and should be with in the selection'),
		VehicleStatus.AVAILABLE
	)
});

export type Vehicle = InferOutput<typeof VehicleSchema>;
