import { getFleetCount } from '#lib/server/queries/vehicle.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async () => {
	return { fleetCount: await getFleetCount() };
};
