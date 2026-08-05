import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { platformFetch } from "../../platform-api";
import { recordShipmentUsageAction, recordStorageUsageAction } from "./actions";

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]";

interface Tenant {
  id: string;
  name: string;
}

interface UsageEvent {
  id: string;
  tenantId: string;
  meter: "shipment" | "storage";
  quantity: string;
  sourceRef: string;
  createdAt: string;
}

function TenantSelect({ tenants }: { tenants: Tenant[] }) {
  return (
    <select id="tenantId" name="tenantId" className={SELECT_CLASS} required defaultValue="">
      <option value="" disabled>
        Choose a tenant…
      </option>
      {tenants.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
        </option>
      ))}
    </select>
  );
}

export default async function OpsUsageEventsPage() {
  const [events, tenants] = await Promise.all([
    platformFetch<UsageEvent[]>("/platform/usage-events"),
    platformFetch<Tenant[]>("/tenants"),
  ]);
  const tenantNameById = new Map(tenants.map((t) => [t.id, t.name]));

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[var(--color-fg)]">Usage events</h1>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">Raw metered usage feeding billing runs.</p>

      <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Card>
          <CardContent>
            <p className="mb-3 text-sm font-medium text-[var(--color-fg)]">Record shipment usage</p>
            <form action={recordShipmentUsageAction} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="tenantId">Tenant</Label>
                <TenantSelect tenants={tenants} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="caseFileId">Case ID</Label>
                <Input id="caseFileId" name="caseFileId" required />
              </div>
              <Button type="submit" size="sm">
                Record
              </Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="mb-3 text-sm font-medium text-[var(--color-fg)]">Record storage usage</p>
            <form action={recordStorageUsageAction} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="tenantId">Tenant</Label>
                <TenantSelect tenants={tenants} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="year">Year</Label>
                  <Input id="year" name="year" type="number" min={2000} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="month">Month</Label>
                  <Input id="month" name="month" type="number" min={1} max={12} required />
                </div>
              </div>
              <Button type="submit" size="sm">
                Record
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tenant</TableHead>
            <TableHead>Meter</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Recorded</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell className="font-medium text-[var(--color-fg)]">{tenantNameById.get(event.tenantId) ?? event.tenantId.slice(0, 8)}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{event.meter}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{event.quantity}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{event.sourceRef}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{new Date(event.createdAt).toLocaleString()}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
