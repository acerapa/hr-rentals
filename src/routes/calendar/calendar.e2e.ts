import { expect, test, type Page } from '@playwright/test';
import 'dotenv/config';
import postgres from 'postgres';
import { clickUntil } from '../e2e-helpers';

// Test-only DB helper: DATABASE_URL comes from the project .env (dotenv is
// already a project dependency). Every run uses a unique runId so journeys
// never depend on rows left by earlier runs.
const runId = `${Date.now()}`;

async function withDb<T>(fn: (sql: postgres.Sql) => Promise<T>): Promise<T> {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error('DATABASE_URL is not set');
	const sql = postgres(url, { max: 1 });
	try {
		return await fn(sql);
	} finally {
		await sql.end();
	}
}

async function cleanupE2ERows() {
	await withDb(async (sql) => {
		await sql`delete from blocked_dates where vehicle_id in (select id from vehicles where plate_number like ${'ECL-%'})`;
		await sql`delete from maintenance_records where vehicle_id in (select id from vehicles where plate_number like ${'ECL-%'})`;
		await sql`delete from bookings where vehicle_id in (select id from vehicles where plate_number like ${'ECL-%'})`;
		await sql`delete from bookings where customer_id in (select id from customers where name like ${'E2E-CL %'})`;
		await sql`delete from vehicles where plate_number like ${'ECL-%'}`;
		await sql`delete from customers where name like ${'E2E-CL %'}`;
	});
}

test.beforeAll(async () => {
	await cleanupE2ERows();
});

test.afterAll(async () => {
	await cleanupE2ERows();
});

function toIso(date: Date): string {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function shiftDays(days: number): string {
	const date = new Date();
	date.setDate(date.getDate() + days);
	return toIso(date);
}

async function seedVehicle(name: string, plate: string): Promise<string> {
	return await withDb(async (sql) => {
		const [vehicle] =
			(await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values (${name}, ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now()) returning id`) as {
				id: string;
			}[];
		return vehicle.id;
	});
}

async function seedConfirmedBooking(
	vehicleId: string,
	customerName: string,
	startDate: string,
	endDate: string
): Promise<void> {
	await withDb(async (sql) => {
		const [customer] = (await sql`insert into customers (name, notes, created_at, updated_at)
			values (${customerName}, '', now(), now()) returning id`) as { id: string }[];
		// Seeded at midnight on the given days, matching the legacy backfill.
		const startAt = `${startDate}T00:00:00`;
		const endAt = `${endDate}T00:00:00`;
		await sql`insert into bookings (parent_id, customer_id, vehicle_id, start_at, end_at, status, daily_rate_snapshot, total_amount, notes, created_by, created_at, updated_at)
			values (null, ${customer.id}, ${vehicleId}, ${startAt}, ${endAt}, 'confirmed', 2500, 0, '', null, now(), now())`;
	});
}

const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

// The month label is the only "Month YYYY" text on the page; the calendar
// header renders it as a <p>.
function monthLabelOf(page: Page) {
	return page.getByText(/^[A-Z][a-z]+ \d{4}$/).first();
}

function labelToMonthIso(label: string): string {
	const [monthName, year] = label.trim().split(' ');
	const month = MONTHS.indexOf(monthName);
	return `${year}-${String(month + 1).padStart(2, '0')}-01`;
}

async function navigateToMonth(page: Page, isoDate: string) {
	const targetMonth = isoDate.slice(0, 7);
	// The UI only steps one month at a time; allow generous headroom for
	// far-future dates plus a few pre-hydration no-op clicks.
	for (let attempt = 0; attempt < 80; attempt++) {
		const label = ((await monthLabelOf(page).textContent()) ?? '').trim();
		const displayedMonth = labelToMonthIso(label);
		if (displayedMonth.slice(0, 7) === targetMonth) return;
		const direction = displayedMonth < `${targetMonth}-01` ? 'Next month' : 'Previous month';
		await page.getByRole('button', { name: direction }).click();
	}
	throw new Error(`Could not navigate the calendar to ${targetMonth}`);
}

test('opens from the sidebar link and shows the month overview', async ({ page }) => {
	await page.goto('/bookings');
	await page.getByRole('link', { name: 'Calendar' }).click();

	await expect(page).toHaveURL(/\/calendar$/);
	await expect(monthLabelOf(page)).toBeVisible();
	await expect(page.getByText("Today's pickups")).toBeVisible();
	await expect(page.getByText("Today's returns")).toBeVisible();
	// The legend covers every status the system uses.
	for (const status of ['Pending', 'Confirmed', 'Picked up', 'Completed', 'Cancelled', 'No show']) {
		await expect(page.getByText(status, { exact: true })).toBeVisible();
	}
});

test('past day cells on the calendar cannot start a booking', async ({ page }) => {
	const yesterday = shiftDays(-1);
	await page.goto('/calendar');

	// Yesterday may live in the previous month when today is the 1st.
	if (yesterday.slice(0, 7) !== shiftDays(0).slice(0, 7)) {
		await page.getByRole('button', { name: 'Previous month' }).click();
	}

	await expect(page.getByRole('button', { name: `New booking on ${yesterday}` })).toHaveCount(0);
	// Today remains bookable.
	await expect(page.getByRole('button', { name: `New booking on ${shiftDays(0)}` })).toHaveCount(1);
});

test('creates a booking from a clicked date, pre-filled, and shows it on the grid', async ({
	page
}) => {
	const plate = `ECL-K${runId}`;
	const customerName = `E2E-CL Calendar Renter ${runId}`;
	const startIso = shiftDays(1);
	const endIso = shiftDays(2);
	await seedVehicle('E2E Calendar Sedan', plate);

	await page.goto('/calendar');
	await navigateToMonth(page, startIso);

	// Clicking an empty day opens the form with that day filled in (09:00
	// business-hours default for future days).
	await clickUntil(
		page,
		page.getByRole('button', { name: `New booking on ${startIso}` }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await expect(page.getByLabel('Starts *')).toHaveValue(`${startIso}T09:00`);
	await expect(page.getByLabel('Ends (return) *')).toHaveValue(`${endIso}T09:00`);

	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(customerName);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	await page.getByRole('button', { name: 'Create Booking' }).click();
	await expect(page.getByRole('status')).toContainText('Booking created');

	// The booking appears as a chip on the grid and opens its details. Chips
	// repeat on every occupied day — scope to the start day's cell.
	const chip = page
		.getByRole('button', { name: `New booking on ${startIso}` })
		.getByRole('button', { name: `${customerName} - E2E Calendar Sedan`, exact: true });
	await expect(chip).toBeVisible();
	await chip.click();
	await expect(page.getByRole('dialog', { name: 'Booking details' })).toContainText(customerName);
});

test('rejects double-booking the same item from the calendar', async ({ page }) => {
	const plate = `ECL-D${runId}`;
	const vehicleId = await seedVehicle('E2E Double Sedan', plate);
	await seedConfirmedBooking(vehicleId, `E2E-CL Existing ${runId}`, '2030-07-01', '2030-07-10');

	await page.goto('/calendar');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking', exact: true }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(`E2E-CL Overlapper ${runId}`);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	await page.getByLabel('Starts *').fill('2030-07-05T09:00');
	await page.getByLabel('Ends (return) *').fill('2030-07-08T17:00');
	await page.getByRole('button', { name: 'Create Booking' }).click();

	await expect(page.getByRole('status')).toContainText('already booked');
});

test.setTimeout(90_000);

test('blocks dates for an item, refuses bookings over them, and removes them again', async ({
	page
}) => {
	const plate = `ECL-B${runId}`;
	const vehicleName = 'E2E Blocked Sedan';
	await seedVehicle(vehicleName, plate);

	await page.goto('/calendar');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'Block Dates' }),
		page.getByRole('dialog', { name: 'Block dates' })
	);
	await page.getByLabel('Vehicle *').selectOption({ label: vehicleName });
	await page.getByLabel('Start date *').fill('2030-09-10');
	await page.getByLabel('End date (back in service) *').fill('2030-09-15');
	await page.getByPlaceholder('e.g. Oil change, brake repair').fill('Oil change');
	await page
		.getByRole('dialog', { name: 'Block dates' })
		.getByRole('button', { name: 'Block Dates' })
		.click();
	await expect(page.getByRole('status')).toContainText('Dates blocked');

	const blockedRow = page.locator('li', { hasText: 'Oil change' });
	await expect(blockedRow).toContainText(vehicleName);
	await expect(blockedRow).toContainText('Sep 10, 2030');

	// A booking overlapping the blocked range is refused.
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking', exact: true }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(`E2E-CL Blocker ${runId}`);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	await page.getByLabel('Starts *').fill('2030-09-12T09:00');
	await page.getByLabel('Ends (return) *').fill('2030-09-14T17:00');
	await page.getByRole('button', { name: 'Create Booking' }).click();
	await expect(page.getByRole('status')).toContainText('blocked');

	// The failed attempt leaves the modal open — dismiss it before removing.
	await page
		.getByRole('dialog', { name: 'New booking' })
		.getByRole('button', { name: 'Cancel' })
		.click();
	await expect(page.getByRole('dialog', { name: 'New booking' })).toHaveCount(0);

	await blockedRow.getByRole('button', { name: 'Remove' }).click();
	await expect(page.getByRole('status')).toContainText('Blocked dates removed');
	await expect(blockedRow).toHaveCount(0);
});

test('edits a booking from the calendar drawer', async ({ page }) => {
	const plate = `ECL-E${runId}`;
	const customerName = `E2E-CL Editer ${runId}`;
	const vehicleId = await seedVehicle('E2E Edit Sedan', plate);
	await seedConfirmedBooking(vehicleId, customerName, '2030-10-01', '2030-10-05');

	await page.goto('/calendar');
	await navigateToMonth(page, '2030-10-03');

	// The booking occupies Oct 1–4; open the chip on Oct 3.
	const chip = page
		.getByRole('button', { name: 'New booking on 2030-10-03' })
		.getByRole('button', { name: `${customerName} - E2E Edit Sedan`, exact: true });
	await chip.click();
	await expect(page.getByRole('dialog', { name: 'Booking details' })).toContainText('Oct 5, 2030');

	await page.getByRole('button', { name: 'Edit', exact: true }).click();
	await expect(page.getByRole('dialog', { name: 'Edit booking' })).toBeVisible();
	await page.getByLabel('Ends (return) *').fill('2030-10-08T17:00');
	await page.getByRole('button', { name: 'Save Changes' }).click();
	await expect(page.getByRole('status')).toContainText('Booking updated');

	// The drawer stays open on the refreshed booking.
	await expect(page.getByRole('dialog', { name: 'Booking details' })).toContainText('Oct 8, 2030');
});

test('refuses an edit that moves a booking into an in-shop maintenance window', async ({
	page
}) => {
	const plate = `ECL-M${runId}`;
	const customerName = `E2E-CL Shop Renter ${runId}`;
	const vehicleId = await seedVehicle('E2E Shop Sedan', plate);
	await seedConfirmedBooking(vehicleId, customerName, '2030-11-01', '2030-11-05');
	await withDb(async (sql) => {
		await sql`insert into maintenance_records (vehicle_id, created_by, type, status, scheduled_date, completed_date, odometer_at_service, cost, vendor, notes, created_at, updated_at)
			values (${vehicleId}, null, 'repair', 'in_progress', '2030-01-01', null, null, null, null, '', now(), now())`;
	});

	await page.goto('/calendar');
	await navigateToMonth(page, '2030-11-03');

	const chip = page
		.getByRole('button', { name: 'New booking on 2030-11-03' })
		.getByRole('button', { name: `${customerName} - E2E Shop Sedan`, exact: true });
	await chip.click();
	await page.getByRole('button', { name: 'Edit', exact: true }).click();
	await page.getByLabel('Ends (return) *').fill('2030-11-08T17:00');
	await page.getByRole('button', { name: 'Save Changes' }).click();

	await expect(page.getByRole('status')).toContainText('in the shop');
});

test('allows editing a booking that already started', async ({ page }) => {
	const plate = `ECL-S${runId}`;
	const customerName = `E2E-CL Started Renter ${runId}`;
	const vehicleId = await seedVehicle('E2E Started Sedan', plate);
	await seedConfirmedBooking(vehicleId, customerName, shiftDays(-1), shiftDays(1));

	await page.goto('/calendar');

	// Today is always inside the [yesterday, tomorrow) range, so its cell
	// carries the chip.
	const chip = page
		.getByRole('button', { name: `New booking on ${shiftDays(0)}` })
		.getByRole('button', { name: `${customerName} - E2E Started Sedan`, exact: true });
	await chip.click();
	await page.getByRole('button', { name: 'Edit', exact: true }).click();
	await page.getByLabel('Notes').fill('Adjusted from the calendar');
	await page.getByRole('button', { name: 'Save Changes' }).click();

	await expect(page.getByRole('status')).toContainText('Booking updated');
});

test('rejects an edit that pushes the start date into the past', async ({ page }) => {
	const plate = `ECL-F${runId}`;
	const customerName = `E2E-CL Future Renter ${runId}`;
	const vehicleId = await seedVehicle('E2E Future Sedan', plate);
	await seedConfirmedBooking(vehicleId, customerName, '2030-12-01', '2030-12-05');

	await page.goto('/calendar');
	await navigateToMonth(page, '2030-12-03');

	const chip = page
		.getByRole('button', { name: 'New booking on 2030-12-03' })
		.getByRole('button', { name: `${customerName} - E2E Future Sedan`, exact: true });
	await chip.click();
	await page.getByRole('button', { name: 'Edit', exact: true }).click();
	await page.getByLabel('Starts *').fill(`${shiftDays(-1)}T09:00`);
	await page.getByRole('button', { name: 'Save Changes' }).click();

	// The date picker's min refuses the past start — the dialog stays open.
	await expect(page.getByRole('dialog', { name: 'Edit booking' })).toBeVisible();
	await expect(page.getByRole('status')).toHaveCount(0);
});

test('shows scheduled maintenance on the calendar and filters it by item', async ({ page }) => {
	const plateA = `ECL-MA${runId}`;
	const plateB = `ECL-MB${runId}`;
	const vehicleAName = 'E2E Maint Van A';
	const vehicleBName = 'E2E Maint Van B';
	const vehicleAId = await seedVehicle(vehicleAName, plateA);
	const vehicleBId = await seedVehicle(vehicleBName, plateB);
	await withDb(async (sql) => {
		await sql`insert into maintenance_records (vehicle_id, created_by, type, status, scheduled_date, completed_date, odometer_at_service, cost, vendor, notes, created_at, updated_at)
			values (${vehicleAId}, null, 'service', 'scheduled', '2030-10-20', null, null, null, null, '', now(), now())`;
		await sql`insert into maintenance_records (vehicle_id, created_by, type, status, scheduled_date, completed_date, odometer_at_service, cost, vendor, notes, created_at, updated_at)
			values (${vehicleAId}, null, 'inspection', 'in_progress', '2030-10-05', '2030-10-08', null, null, null, '', now(), now())`;
		await sql`insert into maintenance_records (vehicle_id, created_by, type, status, scheduled_date, completed_date, odometer_at_service, cost, vendor, notes, created_at, updated_at)
			values (${vehicleBId}, null, 'inspection', 'scheduled', '2030-10-20', null, null, null, null, '', now(), now())`;
	});

	await page.goto('/calendar');
	await expect(page.getByRole('main').getByText('Maintenance', { exact: true })).toBeVisible();
	await navigateToMonth(page, '2030-10-20');

	const dayCell = page.getByRole('button', { name: 'New booking on 2030-10-20' });
	await expect(dayCell.getByText('Service - E2E Maint Van A', { exact: true })).toBeVisible();
	// Oct 20's inspection chip is vehicle B's scheduled record; vehicle A's
	// inspection is the in-progress one on Oct 5–7.
	await expect(dayCell.getByText('Inspection - E2E Maint Van B', { exact: true })).toBeVisible();
	// The in-progress inspection occupies Oct 5–7, not its completion day.
	const repairCell = page.getByRole('button', { name: 'New booking on 2030-10-05' });
	await expect(repairCell.getByText('Inspection - E2E Maint Van A', { exact: true })).toBeVisible();

	await page.getByLabel('Filter by item').selectOption({ label: vehicleBName });
	await expect(dayCell.getByText('Inspection - E2E Maint Van B', { exact: true })).toBeVisible();
	await expect(dayCell.getByText('Service - E2E Maint Van A', { exact: true })).toHaveCount(0);
});

test('opens a maintenance record from the calendar and can start the work', async ({ page }) => {
	const plate = `ECL-MC${runId}`;
	const vehicleName = 'E2E Maint Click Van';
	const vehicleId = await seedVehicle(vehicleName, plate);
	await withDb(async (sql) => {
		await sql`insert into maintenance_records (vehicle_id, created_by, type, status, scheduled_date, completed_date, odometer_at_service, cost, vendor, notes, created_at, updated_at)
			values (${vehicleId}, null, 'bodywork', 'scheduled', '2030-10-25', null, null, null, null, 'Full panel respray before road trip', now(), now())`;
	});

	await page.goto('/calendar');
	await navigateToMonth(page, '2030-10-25');

	const chip = page
		.getByRole('button', { name: 'New booking on 2030-10-25' })
		.getByRole('button', { name: 'Bodywork - E2E Maint Click Van', exact: true });
	await chip.click();

	const drawer = page.getByRole('dialog', { name: 'Maintenance details' });
	await expect(drawer).toBeVisible();
	await expect(drawer).toContainText(vehicleName);
	await expect(drawer).toContainText('Full panel respray before road trip');

	await drawer.getByRole('button', { name: 'Start Work' }).click();
	await expect(page.getByRole('status')).toContainText('Work started');
	await expect(drawer).toContainText('In progress');
});

test('week view lists every vehicle per row, the item filter narrows it, and bars open details', async ({
	page
}) => {
	const plateA = `ECL-WA${runId}`;
	const plateB = `ECL-WB${runId}`;
	const customerName = `E2E-CL Week Renter ${runId}`;
	const vehicleAName = 'E2E Week Van A';
	const vehicleBName = 'E2E Week Van B';
	const vehicleAId = await seedVehicle(vehicleAName, plateA);
	await seedVehicle(vehicleBName, plateB);
	await seedConfirmedBooking(vehicleAId, customerName, shiftDays(1), shiftDays(3));

	await page.goto('/calendar');
	await page.getByRole('button', { name: 'Week view' }).click();

	// Rows identify vehicles by plate (names also appear in the filter select).
	await expect(page.getByText(plateA)).toBeVisible();
	await expect(page.getByText(plateB)).toBeVisible();
	const bar = page.getByRole('button', { name: new RegExp(`${customerName}.*Confirmed`, 'i') });
	await expect(bar).toBeVisible();
	await bar.click();
	await expect(page.getByRole('dialog', { name: 'Booking details' })).toContainText(customerName);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog', { name: 'Booking details' })).toHaveCount(0);

	await page.getByLabel('Filter by item').selectOption({ label: vehicleAName });
	await expect(page.getByText(plateA)).toBeVisible();
	await expect(page.getByText(plateB)).toHaveCount(0);
});
