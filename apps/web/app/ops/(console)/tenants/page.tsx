import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { platformFetch } from "../../platform-api";
import { provisionTenantAction, reactivateTenantAction, suspendTenantAction } from "./actions";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  baseCurrency: string;
  status: "active" | "suspended";
  createdAt: string;
}

const STATUS_TONE: Record<Tenant["status"], "success" | "danger"> = {
  active: "success",
  suspended: "danger",
};

export default async function OpsTenantsPage() {
  const tenants = await platformFetch<Tenant[]>("/tenants");

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[var(--color-fg)]">Tenants</h1>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">{tenants.length} tenant{tenants.length === 1 ? "" : "s"}.</p>

      <Card className="mb-8 p-4">
        <p className="mb-3 text-sm font-medium text-[var(--color-fg)]">Provision tenant</p>
        <form action={provisionTenantAction} className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="slug">Slug</Label>
            <Input id="slug" name="slug" pattern="[a-z0-9-]{2,60}" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="baseCurrency">Base currency (optional, default NGN)</Label>
            <Input id="baseCurrency" name="baseCurrency" maxLength={3} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sessionTimeoutMinutes">Session timeout minutes (optional)</Label>
            <Input id="sessionTimeoutMinutes" name="sessionTimeoutMinutes" type="number" min={1} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="authOrgId">Auth org ID (optional)</Label>
            <Input id="authOrgId" name="authOrgId" />
          </div>
          <div className="col-span-2">
            <Button type="submit">Provision</Button>
          </div>
        </form>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Currency</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {tenants.map((tenant) => (
            <TableRow key={tenant.id}>
              <TableCell className="font-medium text-[var(--color-fg)]">{tenant.name}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{tenant.slug}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{tenant.baseCurrency}</TableCell>
              <TableCell>
                <Badge tone={STATUS_TONE[tenant.status]}>{tenant.status}</Badge>
              </TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{new Date(tenant.createdAt).toLocaleDateString()}</TableCell>
              <TableCell className="text-right">
                {tenant.status === "active" ? (
                  <form action={suspendTenantAction.bind(null, tenant.id)}>
                    <Button size="sm" variant="secondary" type="submit">
                      Suspend
                    </Button>
                  </form>
                ) : (
                  <form action={reactivateTenantAction.bind(null, tenant.id)}>
                    <Button size="sm" variant="secondary" type="submit">
                      Reactivate
                    </Button>
                  </form>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
