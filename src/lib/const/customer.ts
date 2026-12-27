// Shape returned by getCustomers(): the customer columns plus a booking count.
export type CustomerWithCount = {
	id: string;
	name: string;
	email: string | null;
	phone: string | null;
	notes: string;
	bookingCount: number;
};
