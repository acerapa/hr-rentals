<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Card, CardContent } from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { enhance } from '$app/forms';
</script>

<Card>
	<CardContent>
		<form method="post" action="/vehicles/form" use:enhance class="grid gap-4">
			<div class="grid gap-1.5">
				<Label for="brand">Brand</Label>
				<Input id="brand" name="brand" />
			</div>
			<div class="grid gap-1.5">
				<Label for="model">Model</Label>
				<Input id="model" name="model" />
			</div>
			<div class="grid gap-1.5">
				<Label for="year">Year</Label>
				<Input id="year" name="year" />
			</div>
			<div class="grid gap-1.5">
				<Label for="plate_number">Plate Number</Label>
				<Input id="plate_number" name="plate_number" />
			</div>
			<div class="grid gap-1.5">
				<Label for="chassis_number">Chassis Number</Label>
				<Input id="chassis_number" name="chassis_number" />
			</div>
			<div class="grid gap-1.5">
				<Label for="engine_number">Engine Number</Label>
				<Input id="engine_number" name="engine_number" />
			</div>
			<div class="grid gap-1.5">
				<Label for="daily_rate">Daily Rate</Label>
				<Input id="daily_rate" name="daily_rate" type="number" />
			</div>
			<div class="grid gap-1.5">
				<Label for="security_deposit">Security Deposit</Label>
				<Input id="security_deposit" name="security_deposit" type="number" />
			</div>

			<Button type="submit">Add</Button>
		</form>
	</CardContent>
</Card>
