import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { platformFetch } from "../../platform-api";
import { createSubscriptionAction } from "./actions";

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]";

interface Tenant {
  id: string;
  name: string;
}

interface Plan {
  id: string;
  name: string;
}

interface Subscription {
  id: string;
  tenantId: string;
  cycleAnchor: string;
  paymentAuthorizationRef: string | null;
  plan: { name: string; currency: string; baseFee: string };
}

export default async function OpsSubscriptionsPage() {
  const [subscriptions, tenants, plans] = await Promise.all([
    platformFetch<Subscription[]>("/platform/subscriptions"),
    platformFetch<Tenant[]>("/tenants"),
    platformFetch<Plan[]>("/platform/plans"),
  ]);
  const tenantNameById = new Map(tenants.map((t) => [t.id, t.name]));

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[var(--color-fg)]">Subscriptions</h1>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">Which plan each tenant is on.</p>

      <Card className="mb-8 p-4">
        <p className="mb-3 text-sm font-medium text-[var(--color-fg)]">New subscription</p>
        <form action={createSubscriptionAction} className="grid grid-cols-2 gap-4">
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
            <Label htmlFor="planId">Plan</Label>
            <select id="planId" name="planId" className={SELECT_CLASS} required defaultValue="">
              <option value="" disabled>
                Choose a plan…
              </option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cycleAnchor">Cycle anchor</Label>
            <Input id="cycleAnchor" name="cycleAnchor" type="date" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="paymentAuthorizationRef">Payment authorization ref (optional)</Label>
            <Input id="paymentAuthorizationRef" name="paymentAuthorizationRef" />
          </div>
          <div className="col-span-2">
            <Button type="submit">Create subscription</Button>
          </div>
        </form>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tenant</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead>Cycle anchor</TableHead>
            <TableHead>Payment auth</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {subscriptions.map((sub) => (
            <TableRow key={sub.id}>
              <TableCell className="font-medium text-[var(--color-fg)]">{tenantNameById.get(sub.tenantId) ?? sub.tenantId.slice(0, 8)}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">
                {sub.plan.name} ({sub.plan.baseFee} {sub.plan.currency})
              </TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{new Date(sub.cycleAnchor).toLocaleDateString()}</TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">{sub.paymentAuthorizationRef ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
