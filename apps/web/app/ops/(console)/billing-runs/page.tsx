import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { platformFetch } from "../../platform-api";
import { runBillingAction } from "./actions";

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]";

interface Tenant {
  id: string;
  name: string;
}

export default async function OpsBillingRunsPage() {
  const tenants = await platformFetch<Tenant[]>("/tenants");

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[var(--color-fg)]">Billing runs</h1>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">
        Aggregates a tenant&apos;s metered usage for a period against their active subscription and issues a platform
        invoice. Running it takes you straight to the resulting invoice.
      </p>

      <Card className="p-4">
        <form action={runBillingAction} className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-1.5">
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
            <Label htmlFor="periodStart">Period start</Label>
            <Input id="periodStart" name="periodStart" type="date" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="periodEnd">Period end</Label>
            <Input id="periodEnd" name="periodEnd" type="date" required />
          </div>
          <div className="col-span-2">
            <Button type="submit">Run billing</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
