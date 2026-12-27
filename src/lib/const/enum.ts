export enum VehicleStatus {
	AVAILABLE = 'available',
	RENTED = 'rented',
	MAINTENANCE = 'maintenance',
	INACTIVE = 'inactive'
}

export enum VehicleCategory {
	SEDAN = 'sedan',
	SUV = 'suv',
	PICKUP = 'pickup',
	VAN = 'van',
	HATCHBACK = 'hatchback'
}

export enum VehicleTransmission {
	AUTOMATIC = 'automatic',
	MANUAL = 'manual',
	CVT = 'cvt'
}

export enum VehicleFuelType {
	GASOLINE = 'gasoline',
	DIESEL = 'diesel',
	HYBRID = 'hybrid',
	ELECTRIC = 'electric'
}

export enum BookingStatus {
	PENDING = 'pending',
	CONFIRMED = 'confirmed',
	PICKED_UP = 'picked_up',
	COMPLETED = 'completed',
	CANCELLED = 'cancelled',
	NO_SHOW = 'no_show'
}

export enum MaintenanceType {
	SERVICE = 'service',
	REPAIR = 'repair',
	INSPECTION = 'inspection',
	BODYWORK = 'bodywork'
}

export enum MaintenanceStatus {
	SCHEDULED = 'scheduled',
	IN_PROGRESS = 'in_progress',
	COMPLETED = 'completed',
	CANCELLED = 'cancelled'
}
