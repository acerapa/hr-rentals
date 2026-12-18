import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

async function runMigrations() {
	const connectionString = process.env.DATABASE_URL;

	if (!connectionString) {
		throw new Error('DATABASE_URL environment variable is not set');
	}

	console.log('⏳ Running database migrations...');

	// max: 1 is required by Drizzle for running migrations safely
	const migrationClient = postgres(connectionString, { max: 1 });
	const db = drizzle(migrationClient);

	try {
		await migrate(db, {
			migrationsFolder: './drizzle' // Make sure this matches `out` in your drizzle.config.ts
		});
		console.log('✅ Migrations completed successfully.');
	} finally {
		// Always close the connection even if migration fails so the process exits cleanly
		await migrationClient.end();
	}
}

runMigrations().catch((err) => {
	console.error('❌ Migration failed:');
	console.error(err);
	process.exit(1);
});
