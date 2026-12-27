import { expect, test } from '@playwright/test';
import 'dotenv/config';
import postgres from 'postgres';
import { clickUntil } from '../e2e-helpers';

// Test-only DB helper: DATABASE_URL comes from the project .env (dotenv is
// already a project dependency). Fixtures use the 'EMN-' plate prefix and
// 'E2E-MNT ' customer prefix so they never collide with other suites' rows.
const runId = `${Date.now()}`;

function localToday(): string {
	const date = new Date();
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
		date.getDate()
	).padStart(2, '0')}`;
}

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
		await sql`delete from maintenance_records where vehicle_id in (select id from vehicles where plate_number like ${'EMN-%'})`;
		await sql`delete from bookings where vehicle_id in (select id from vehicles where plate_number like ${'EMN-%'})`;
		await sql`delete from bookings where customer_id in (select id from customers where name like ${'E2E-MNT %'})`;
		await sql`delete from customers where name like ${'E2E-MNT %'}`;
		await sql`delete from vehicles where plate_number like ${'EMN-%'}`;
	});
}

test.beforeAll(async () => {
	await cleanupE2ERows();
});

test.afterAll(async () => {
	await cleanupE2ERows();
});

test('runs a maintenance record through its full lifecycle and updates the vehicle', async ({
	page
}) => {
	const plate = `EMN-A${runId}`;
	const vehicleName = `E2E Maint Sedan ${runId}`;
	await withDb(async (sql) => {
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values (${vehicleName}, ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now())`;
	});

	// Log the work.
	await page.goto('/maintenance');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'Log Maintenance' }),
		page.getByRole('dialog', { name: 'Log maintenance' })
	);
	await page.getByLabel('Vehicle *').selectOption({ label: `${vehicleName} (${plate})` });
	await page.getByLabel('Scheduled date *').fill(localToday());
	await page.getByRole('button', { name: 'Save Record' }).click();
	await expect(page.getByRole('status')).toContainText('Maintenance logged');
	await expect(page.getByRole('row', { name: new RegExp(plate) })).toContainText('Scheduled');

	// Start work — the vehicle leaves rotation.
	await page.getByRole('row', { name: new RegExp(plate) }).click();
	await page.getByRole('button', { name: 'Start Work' }).click();
	await expect(page.getByRole('status')).toContainText('Work started');

	await page.goto('/');
	await expect(page.getByRole('row', { name: new RegExp(plate) })).toContainText('Maintenance');

	// Complete the work with a new odometer reading.
	await page.goto('/maintenance');
	await clickUntil(
		page,
		page.getByRole('row', { name: new RegExp(plate) }),
		page.getByRole('dialog', { name: 'Maintenance details' })
	);
	const drawer = page.getByRole('dialog', { name: 'Maintenance details' });
	await drawer.getByRole('button', { name: 'Complete' }).click();
	await page.getByLabel('Odometer (km)').fill('500');
	await page.getByRole('button', { name: 'Mark Completed' }).click();
	await expect(page.getByRole('status')).toContainText('Work completed');

	// The vehicle is back in rotation and its odometer moved.
	await page.goto('/');
	await expect(page.getByRole('row', { name: new RegExp(plate) })).toContainText('Available');
	await clickUntil(
		page,
		page.getByRole('row', { name: new RegExp(plate) }),
		page.getByRole('dialog', { name: 'Vehicle details' })
	);
	await expect(page.getByRole('dialog', { name: 'Vehicle details' })).toContainText('500 km');
});

test('blocks starting work while the vehicle has future bookings', async ({ page }) => {
	const plate = `EMN-B${runId}`;
	await withDb(async (sql) => {
		const [vehicle] =
			(await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('EMN Guard Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now()) returning id`) as {
				id: string;
			}[];
		const [customer] = (await sql`insert into customers (name, notes, created_at, updated_at)
			values (${`E2E-MNT Holder ${runId}`}, '', now(), now()) returning id`) as { id: string }[];
		await sql`insert into bookings (parent_id, customer_id, vehicle_id, start_at, end_at, status, daily_rate_snapshot, total_amount, notes, created_by, created_at, updated_at)
			values (null, ${customer.id}, ${vehicle.id}, '2030-07-01T00:00:00', '2030-07-10T00:00:00', 'confirmed', 2500, 22500, '', null, now(), now())`;
	});

	await page.goto('/maintenance');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'Log Maintenance' }),
		page.getByRole('dialog', { name: 'Log maintenance' })
	);
	await page.getByLabel('Vehicle *').selectOption({ label: `EMN Guard Sedan (${plate})` });
	await page.getByLabel('Scheduled date *').fill(localToday());
	await page.getByRole('button', { name: 'Save Record' }).click();
	await expect(page.getByRole('status')).toContainText('Maintenance logged');

	await page.getByRole('row', { name: new RegExp(plate) }).click();
	await page.getByRole('button', { name: 'Start Work' }).click();
	await expect(page.getByRole('status')).toContainText('booking(s)');
	await expect(page.getByRole('dialog', { name: 'Maintenance details' })).toContainText(
		'Scheduled'
	);
});

test('rejects bookings that overlap an in-progress maintenance window', async ({ page }) => {
	const plate = `EMN-C${runId}`;
	const customerName = `E2E-MNT Booker ${runId}`;
	await withDb(async (sql) => {
		await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('EMN Shop Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now())`;
	});

	// Put the vehicle in the shop.
	await page.goto('/maintenance');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'Log Maintenance' }),
		page.getByRole('dialog', { name: 'Log maintenance' })
	);
	await page.getByLabel('Vehicle *').selectOption({ label: `EMN Shop Sedan (${plate})` });
	await page.getByLabel('Scheduled date *').fill(localToday());
	await page.getByRole('button', { name: 'Save Record' }).click();
	await expect(page.getByRole('status')).toContainText('Maintenance logged');
	await page.getByRole('row', { name: new RegExp(plate) }).click();
	await page.getByRole('button', { name: 'Start Work' }).click();
	await expect(page.getByRole('status')).toContainText('Work started');

	// A booking over the work window must be rejected.
	await page.goto('/bookings');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Booking' }),
		page.getByRole('dialog', { name: 'New booking' })
	);
	await page.getByRole('button', { name: 'New customer' }).click();
	await page.getByPlaceholder('Customer name *').fill(customerName);
	await page.locator('label', { hasText: plate }).locator('input[type=checkbox]').check();
	// Start tomorrow — a start of "today" races the past-start check once the
	// clock passes the chosen time of day.
	const start = new Date();
	start.setDate(start.getDate() + 1);
	const end = new Date();
	end.setDate(end.getDate() + 4);
	const toIso = (date: Date) =>
		`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
			date.getDate()
		).padStart(2, '0')}`;
	await page.getByLabel('Starts *').fill(`${toIso(start)}T09:00`);
	await page.getByLabel('Ends (return) *').fill(`${toIso(end)}T17:00`);
	await page.getByRole('button', { name: 'Create Booking' }).click();
	await expect(page.getByRole('status')).toContainText('in the shop');
});
