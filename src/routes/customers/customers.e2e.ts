import { expect, test } from '@playwright/test';
import 'dotenv/config';
import postgres from 'postgres';
import { clickUntil } from '../e2e-helpers';

// Test-only DB helper: DATABASE_URL comes from the project .env (dotenv is
// already a project dependency). Fixtures use the 'E2E-CUS' / 'ECC-' prefixes
// so they never collide with the bookings suite's 'E2E ' / 'E2E-' rows.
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
		await sql`delete from bookings where customer_id in (select id from customers where name like ${'E2E-CUS%'})`;
		await sql`delete from customers where name like ${'E2E-CUS%'}`;
		await sql`delete from vehicles where plate_number like ${'ECC-%'}`;
	});
}

test.beforeAll(async () => {
	await cleanupE2ERows();
});

test.afterAll(async () => {
	await cleanupE2ERows();
});

test('creates, edits, and deletes a customer through the UI', async ({ page }) => {
	const customerName = `E2E-CUS Walker ${runId}`;
	const updatedName = `E2E-CUS Walker-Reyes ${runId}`;

	await page.goto('/customers');
	await clickUntil(
		page,
		page.getByRole('button', { name: 'New Customer' }),
		page.getByRole('dialog', { name: 'Add customer' })
	);
	await page.getByLabel('Full Name *').fill(customerName);
	await page.getByLabel('Email').fill(`walker-${runId}@example.com`);
	await page.getByLabel('Phone').fill('0917 000 1111');
	await page.getByRole('button', { name: 'Add Customer' }).click();

	await expect(page.getByRole('status')).toContainText(`Added ${customerName}`);
	await expect(page.getByRole('row', { name: new RegExp(customerName) })).toBeVisible();

	// Edit through the table's pencil action.
	await page.getByRole('button', { name: `Edit ${customerName}` }).click();
	await page.getByLabel('Full Name *').fill(updatedName);
	await page.getByRole('button', { name: 'Save Changes' }).click();
	await expect(page.getByRole('status')).toContainText(`Updated ${updatedName}`);
	await expect(page.getByRole('row', { name: new RegExp(updatedName) })).toBeVisible();

	// Delete with no bookings — confirm modal, then the row is gone.
	await page.getByRole('button', { name: `Delete ${updatedName}` }).click();
	await expect(page.getByRole('alertdialog')).toBeVisible();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
	await expect(page.getByRole('status')).toContainText(`Removed ${updatedName}`);
	await expect(page.getByRole('row', { name: new RegExp(updatedName) })).toHaveCount(0);
});

test('shows rental history in the drawer and blocks deletion while bookings exist', async ({
	page
}) => {
	const customerName = `E2E-CUS Renter ${runId}`;
	const plate = `ECC-${runId}`;

	await withDb(async (sql) => {
		const [vehicle] =
			(await sql`insert into vehicles (name, plate_number, category, status, daily_rate, odometer, notes, color, created_at, updated_at)
			values ('ECC History Sedan', ${plate}, 'sedan', 'available', 2500, 0, '', '#6366f1', now(), now()) returning id`) as {
				id: string;
			}[];
		const [customer] = (await sql`insert into customers (name, notes, created_at, updated_at)
			values (${customerName}, '', now(), now()) returning id`) as { id: string }[];
		await sql`insert into bookings (parent_id, customer_id, vehicle_id, start_at, end_at, status, daily_rate_snapshot, total_amount, notes, created_by, created_at, updated_at)
			values (null, ${customer.id}, ${vehicle.id}, '2030-07-01T00:00:00', '2030-07-05T00:00:00', 'confirmed', 2500, 10000, '', null, now(), now())`;
	});

	await page.goto('/customers');
	await page.getByLabel('Search customers').fill(customerName);
	await expect(page.getByRole('row', { name: new RegExp(customerName) })).toBeVisible();

	// The drawer must show the seeded rental in history.
	await clickUntil(
		page,
		page.getByRole('row', { name: new RegExp(customerName) }),
		page.getByRole('dialog', { name: 'Customer details' })
	);
	const drawer = page.getByRole('dialog', { name: 'Customer details' });
	await expect(drawer).toBeVisible();
	await expect(drawer).toContainText('ECC History Sedan');
	await expect(drawer).toContainText('Confirmed');
	await page.keyboard.press('Escape');

	// Deletion is blocked while the booking exists.
	await page.getByRole('button', { name: `Delete ${customerName}` }).click();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
	await expect(page.getByRole('status')).toContainText('1 booking(s)');
	await expect(page.getByRole('row', { name: new RegExp(customerName) })).toBeVisible();
});
