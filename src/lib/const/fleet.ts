import { VehicleStatus } from './enum.ts';

export type FleetStatusFilter = 'All' | VehicleStatus;

export type FleetCounts = {
	total: number;
	available: number;
	rented: number;
	maintenance: number;
};

export function countFleetStatuses(vehicles: { status: VehicleStatus }[]): FleetCounts {
	return {
		total: vehicles.length,
		available: vehicles.filter((vehicle) => vehicle.status === VehicleStatus.AVAILABLE).length,
		rented: vehicles.filter((vehicle) => vehicle.status === VehicleStatus.RENTED).length,
		maintenance: vehicles.filter((vehicle) => vehicle.status === VehicleStatus.MAINTENANCE).length
	};
}
