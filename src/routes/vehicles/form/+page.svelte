<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Card, CardContent } from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
</script>

<Card>
	<CardContent>
		<form>
			<div>
				<Label for="brand">Brand</Label>
				<Input id="brand" />
			</div>
			<div>
				<Label for="model">Model</Label>
				<Input id="model" />
			</div>
			<div>
				<Label for="year">Year</Label>
				<Input id="year" />
			</div>
			<div>
				<Label for="plate_number">Plate Number</Label>
				<Input id="plate_number" />
			</div>
			<div>
				<Label for="chassis_number">Chassis Number</Label>
				<Input id="chassis_number" />
			</div>
			<div>
				<Label for="engine_number">Engine Number</Label>
				<Input id="engine_number" />
			</div>
			<div>
				<Label for="daily_rate">Daily Rate</Label>
				<Input id="daily_rate" type="number" />
			</div>
			<div>
				<Label for="security_deposit">Security Deposit</Label>
				<Input id="security_deposit" type="number" />
			</div>

			<Button type="submit">Add</Button>
		</form>
	</CardContent>
</Card>
