import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { platformFetch } from "../../platform-api";
import { createPlanAction } from "./actions";

interface Plan {
  id: string;
  name: string;
  baseFee: string;
  perShipmentRate: string;
  perStorageUnitRate: string;
  currency: string;
}

export default async function OpsPlansPage() {
  const plans = await platformFetch<Plan[]>("/platform/plans");

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[var(--color-fg)]">Plans</h1>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">Billing plans available to subscribe tenants to.</p>

      <Card className="mb-8 p-4">
        <p className="mb-3 text-sm font-medium text-[var(--color-fg)]">New plan</p>
        <form action={createPlanAction} className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="currency">Currency</Label>
            <Input id="currency" name="currency" maxLength={3} defaultValue="NGN" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="baseFee">Base fee</Label>
            <Input id="baseFee" name="baseFee" type="number" step="0.01" min={0} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="perShipmentRate">Per-shipment rate</Label>
            <Input id="perShipmentRate" name="perShipmentRate" type="number" step="0.01" min={0} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="perStorageUnitRate">Per-storage-unit rate</Label>
            <Input id="perStorageUnitRate" name="perStorageUnitRate" type="number" step="0.01" min={0} required />
          </div>
          <div className="col-span-2">
            <Button type="submit">Create plan</Button>
          </div>
        </form>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Base fee</TableHead>
            <TableHead>Per shipment</TableHead>
            <TableHead>Per storage unit</TableHead>
            <TableHead>Currency</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {plans.map((plan) => (
            <TableRow key={plan.id}>
              <TableCell className="font-medium text-[var(--color-fg)]">{plan.name}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{plan.baseFee}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{plan.perShipmentRate}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{plan.perStorageUnitRate}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{plan.currency}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
