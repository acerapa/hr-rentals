import { getVehicles } from "#lib/server/queries/vehicle.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
  const vehicles = await getVehicles();

  return { vehicles };
}
