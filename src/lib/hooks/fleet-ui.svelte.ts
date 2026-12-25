// Shared between the app header (search + add CTA) and the fleet page.
class FleetUi {
	search = $state('');
	isAddVehicleOpen = $state(false);

	clearSearch() {
		this.search = '';
	}

	openAddVehicle() {
		this.isAddVehicleOpen = true;
	}

	closeAddVehicle() {
		this.isAddVehicleOpen = false;
	}
}

export const fleetUi = new FleetUi();
