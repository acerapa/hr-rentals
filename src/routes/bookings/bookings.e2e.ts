import { expect, test } from '@playwright/test';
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
		await sql`delete from bookings where vehicle_id in (select id from vehicles where plate_number like ${'E2E-%'})`;
		await sql`delete from bookings where customer_id in (select id from customers where name like ${'E2E %'})`;
		await sql`delete from vehicles where plate_number like ${'E2E-%'}`;
		await sql`delete from customers where name like ${'E2E %'}`;
	});
}

test.beforeAll(async () => {
	await cleanupE2ERows();
});

test.afterAll(async () => {
	await cleanupE2ERows();
});

test('creates a multi-vehicle booking from the UI and shows it as confirmed', async ({ page }) => {
	const plate = `E2E-A${runId}`;
	const customerName = `E2E Walker ${runId}`;
	await withDb(async (sql) => {
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Test Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now())`;
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Test Van', ${'E2E-B' + runId}, 'van', 'available', 3500, 0, '', '#6366f1', now(), now())`;
	});

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);

	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(customerName);

	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	await page
		.locator('label', { hasText: `E2E-B${runId}` })
		.locator('input[type=checkbox]')
		.check();

	await page.getByLabel('Starts *').fill('2030-06-01T09:00');
	await page.getByLabel('Ends (return) *').fill('2030-06-05T17:00');

	await page.getByRole('button', { name: 'Create Booking' }).click();

	await expect(page.getByRole('status')).toContainText('Booking created');
	// A group of 2 vehicles creates one row per vehicle.
	const rows = page.getByRole('row', { name: new RegExp(customerName) });
	await expect(rows).toHaveCount(2);
	await expect(rows.first()).toContainText('Confirmed');
	await expect(rows.first()).toContainText('Group of 2');
	// The table shows the booked times, not just the dates.
	await expect(rows.first()).toContainText('Jun 1, 2030');
	await expect(rows.first()).toContainText('9:00 AM');
});

test('rejects an overlapping booking for the same vehicle', async ({ page }) => {
	const plate = `E2E-C${runId}`;
	await withDb(async (sql) => {
		const [vehicle] =
			(await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Conflict Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now()) returning id`) as {
				id: string;
			}[];
		const [customer] = (await sql`insert into customers (name, notes, created_at, updated_at)
			values (${`E2E Existing ${runId}`}, '', now(), now()) returning id`) as { id: string }[];
		await sql`insert into bookings (parent_id, customer_id, vehicle_id, start_at, end_at, status, daily_rate_snapshot, total_amount, notes, created_by, created_at, updated_at)
			values (null, ${customer.id}, ${vehicle.id}, '2030-07-01T00:00:00', '2030-07-10T00:00:00', 'confirmed', 2500, 22500, '', null, now(), now())`;
	});

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(`E2E Overlapper ${runId}`);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	await page.getByLabel('Starts *').fill('2030-07-05T09:00');
	await page.getByLabel('Ends (return) *').fill('2030-07-08T17:00');
	await page.getByRole('button', { name: 'Create Booking' }).click();

	await expect(page.getByRole('status')).toContainText('already booked');
});

test('picks up and returns a booking, flipping the vehicle status on the fleet page', async ({
	page
}) => {
	const plate = `E2E-D${runId}`;
	const customerName = `E2E Renter ${runId}`;
	await withDb(async (sql) => {
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Lifecycle Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now())`;
	});

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(customerName);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	await page.getByLabel('Starts *').fill('2030-08-01T09:00');
	await page.getByLabel('Ends (return) *').fill('2030-08-03T17:00');
	await page.getByRole('button', { name: 'Create Booking' }).click();
	await expect(page.getByRole('status')).toContainText('Booking created');

	// Open the booking and pick it up.
	await page.getByRole('row', { name: new RegExp(customerName) }).click();
	await page.getByRole('button', { name: 'Pick up' }).click();
	await expect(page.getByRole('status')).toContainText('picked up');
	await expect(page.getByRole('dialog', { name: 'Booking details' })).toContainText('Picked up');

	// The fleet page must reflect the rented status.
	await page.keyboard.press('Escape');
	await page.goto('/');
	await expect(page.getByRole('cell', { name: new RegExp(plate) })).toBeVisible();
	const vehicleRow = page.getByRole('row', { name: new RegExp(plate) });
	await expect(vehicleRow).toContainText('Rented');

	// Return it and confirm the vehicle is available again.
	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('row', { name: new RegExp(customerName) }),
		page.getByRole('dialog', { name: 'Booking details' })
	);
	await page.getByRole('button', { name: 'Return' }).click();
	await expect(page.getByRole('status')).toContainText('Booking complete');

	await page.goto('/');
	await expect(page.getByRole('row', { name: new RegExp(plate) })).toContainText('Available');
});

test('blocks past dates in the booking form instead of submitting them', async ({ page }) => {
	const plate = `E2E-P${runId}`;
	await withDb(async (sql) => {
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Past Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now())`;
	});

	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	const tomorrow = new Date();
	tomorrow.setDate(tomorrow.getDate() + 1);
	const toIso = (date: Date) =>
		`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

	// The picker's min is "now" as of when the modal mounted — bracket it with
	// two samples so a minute rollover mid-test can't flake the assertion.
	const minuteString = (date: Date) =>
		`${toIso(date)}T${String(date.getHours()).padStart(2, '0')}:${String(
			date.getMinutes()
		).padStart(2, '0')}`;
	const beforeOpen = minuteString(new Date());

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	const afterOpen = minuteString(new Date());

	// The start picker refuses anything before the current minute.
	const min = await page
		.getByLabel('Starts *')
		.evaluate((input) => (input as HTMLInputElement).min);
	expect(min >= beforeOpen && min <= afterOpen).toBe(true);

	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(`E2E Paster ${runId}`);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	await page.getByLabel('Starts *').fill(`${toIso(yesterday)}T09:00`);
	await page.getByLabel('Ends (return) *').fill(`${toIso(tomorrow)}T17:00`);
	await page.getByRole('button', { name: 'Create Booking' }).click();

	// Browser validation blocks the submit — the dialog stays open, no booking.
	await expect(page.getByRole('dialog', { name: 'New booking' })).toBeVisible();
	await expect(page.getByRole('status')).toHaveCount(0);
});

// --- time-aware booking behavior -------------------------------------------

// Seeds a vehicle plus a confirmed morning rental (09:00–12:00 on
// 2030-06-10) for the turnover journeys.
async function seedMorningRental(plate: string): Promise<void> {
	await withDb(async (sql) => {
		const [vehicle] =
			(await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Time Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now()) returning id`) as {
				id: string;
			}[];
		const [customer] = (await sql`insert into customers (name, notes, created_at, updated_at)
			values (${`E2E Morning ${plate}`}, '', now(), now()) returning id`) as { id: string }[];
		await sql`insert into bookings (parent_id, customer_id, vehicle_id, start_at, end_at, status, daily_rate_snapshot, total_amount, notes, created_by, created_at, updated_at)
			values (null, ${customer.id}, ${vehicle.id}, '2030-06-10T09:00:00', '2030-06-10T12:00:00', 'confirmed', 2500, 2500, '', null, now(), now())`;
	});
}

test('allows a same-day second booking when the ranges do not overlap', async ({ page }) => {
	const plate = `E2E-T1${runId}`;
	const customerName = `E2E Turnover ${runId}`;
	await seedMorningRental(plate);

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(customerName);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();

	// The morning rental ends at 12:00; this one starts at 14:00 the same day.
	await page.getByLabel('Starts *').fill('2030-06-10T14:00');
	await page.getByLabel('Ends (return) *').fill('2030-06-10T17:00');
	await page.getByRole('button', { name: 'Create Booking' }).click();

	await expect(page.getByRole('status')).toContainText('Booking created');
	const rows = page.getByRole('row', { name: new RegExp(customerName) });
	await expect(rows).toHaveCount(1);
	await expect(rows.first()).toContainText('2:00 PM');
});

test('rejects a same-day booking that overlaps an existing one by hours', async ({ page }) => {
	const plate = `E2E-T2${runId}`;
	await seedMorningRental(plate);

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(`E2E Overlapper Hours ${runId}`);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();

	// The seeded rental runs 09:00–12:00; 11:00–17:00 overlaps it by the hour.
	await page.getByLabel('Starts *').fill('2030-06-10T11:00');
	await page.getByLabel('Ends (return) *').fill('2030-06-10T17:00');
	await page.getByRole('button', { name: 'Create Booking' }).click();

	await expect(page.getByRole('status')).toContainText('already booked');
});

test('bills a rental whose overage is within the grace window as one day', async ({ page }) => {
	const plate = `E2E-T3${runId}`;
	const customerName = `E2E Grace ${runId}`;
	await withDb(async (sql) => {
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Grace Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now())`;
	});

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(customerName);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();

	// 25h: one whole day plus 1h, inside the 2h grace window → one day.
	await page.getByLabel('Starts *').fill('2030-06-20T09:00');
	await page.getByLabel('Ends (return) *').fill('2030-06-21T10:00');
	await page.getByRole('button', { name: 'Create Booking' }).click();
	await expect(page.getByRole('status')).toContainText('Booking created');

	const rows = page.getByRole('row', { name: new RegExp(customerName) });
	await expect(rows.first()).toContainText('₱2,500');
});

test('bills a rental past the grace window as the extra day', async ({ page }) => {
	const plate = `E2E-T4${runId}`;
	const customerName = `E2E Past Grace ${runId}`;
	await withDb(async (sql) => {
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Past Grace Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now())`;
	});

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(customerName);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();

	// 27h: one whole day plus 3h, beyond the 2h grace window → two days.
	await page.getByLabel('Starts *').fill('2030-06-20T09:00');
	await page.getByLabel('Ends (return) *').fill('2030-06-21T12:00');
	await page.getByRole('button', { name: 'Create Booking' }).click();
	await expect(page.getByRole('status')).toContainText('Booking created');

	const rows = page.getByRole('row', { name: new RegExp(customerName) });
	await expect(rows.first()).toContainText('₱5,000');
});

test('estimates the total from the range with the same billing as save', async ({ page }) => {
	const plate = `E2E-T5${runId}`;
	await withDb(async (sql) => {
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('E2E Estimate Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now())`;
	});

	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	await page.getByLabel('Starts *').fill('2030-06-20T09:00');
	await page.getByLabel('Ends (return) *').fill('2030-06-21T12:00');

	const dialog = page.getByRole('dialog', { name: 'New booking' });
	await expect(dialog).toContainText('2 days');
	await expect(dialog).toContainText('₱5,000');
});
