import { MaintenanceStatus } from './enum.ts';
import type { MaintenanceRow } from '#lib/server/db/maintenance.schema.ts';

export type MaintenanceStatusFilter = 'All' | MaintenanceStatus;

// A maintenance record joined with its vehicle (drizzle `with: {...}` shape).
export type MaintenanceWithVehicle = MaintenanceRow & {
	vehicle: { name: string; plateNumber: string; odometer: number } | null;
};

// Chip color for maintenance on calendar surfaces; kept distinct from every
// booking status and from blocked dates.
export const MAINTENANCE_CHIP_STYLE =
	'bg-violet-500/15 text-violet-700 ring-violet-500/30 dark:text-violet-300';
