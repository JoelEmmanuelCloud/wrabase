import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { platformFetch } from "../../platform-api";
import { createSupportGrantAction, revokeSupportGrantAction } from "./actions";

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]";

interface Tenant {
  id: string;
  name: string;
}

interface SupportGrant {
  id: string;
  tenantId: string;
  platformUser: string;
  reason: string;
  expiresAt: string;
  revokedAt: string | null;
}

export default async function OpsSupportGrantsPage() {
  const [grants, tenants] = await Promise.all([
    platformFetch<SupportGrant[]>("/support-grants"),
    platformFetch<Tenant[]>("/tenants"),
  ]);
  const tenantNameById = new Map(tenants.map((t) => [t.id, t.name]));

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[var(--color-fg)]">Support grants</h1>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">Time-boxed platform staff access to a tenant.</p>

      <Card className="mb-8 p-4">
        <p className="mb-3 text-sm font-medium text-[var(--color-fg)]">New grant</p>
        <form action={createSupportGrantAction} className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="tenantId">Tenant</Label>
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
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="platformUser">Platform user</Label>
            <Input id="platformUser" name="platformUser" required />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Input id="reason" name="reason" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expiresAt">Expires at</Label>
            <Input id="expiresAt" name="expiresAt" type="datetime-local" required />
          </div>
          <div className="col-span-2">
            <Button type="submit">Create grant</Button>
          </div>
        </form>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tenant</TableHead>
            <TableHead>Platform user</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead>Expires</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {grants.map((grant) => {
            const expired = new Date(grant.expiresAt).getTime() < Date.now();
            const active = !grant.revokedAt && !expired;
            return (
              <TableRow key={grant.id}>
                <TableCell className="font-medium text-[var(--color-fg)]">
                  {tenantNameById.get(grant.tenantId) ?? grant.tenantId.slice(0, 8)}
                </TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">{grant.platformUser}</TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">{grant.reason}</TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">{new Date(grant.expiresAt).toLocaleString()}</TableCell>
                <TableCell>
                  <Badge tone={active ? "success" : "neutral"}>{grant.revokedAt ? "revoked" : expired ? "expired" : "active"}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  {active ? (
                    <form action={revokeSupportGrantAction.bind(null, grant.id)}>
                      <Button size="sm" variant="secondary" type="submit">
                        Revoke
                      </Button>
                    </form>
                  ) : null}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
