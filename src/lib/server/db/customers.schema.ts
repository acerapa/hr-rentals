import { pgTable, text, uuid, varchar } from 'drizzle-orm/pg-core';
import type { InferSelectModel } from 'drizzle-orm';
import { timestamps } from './commom';

export type CustomerRow = InferSelectModel<typeof customers>;

export const customers = pgTable('customers', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 100 }).notNull(),
	email: varchar('email', { length: 255 }).unique(),
	phone: varchar('phone', { length: 30 }),
	notes: text().default('').notNull(),
	...timestamps
});
