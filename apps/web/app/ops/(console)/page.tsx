import Link from "next/link";
import { Card } from "@/components/ui/card";

const SECTIONS = [
  { href: "/ops/tenants", label: "Tenants", description: "Provision, suspend, and reactivate tenants." },
  { href: "/ops/plans", label: "Plans", description: "Billing plans available to subscribe tenants to." },
  { href: "/ops/subscriptions", label: "Subscriptions", description: "Which plan each tenant is on." },
  { href: "/ops/billing-runs", label: "Billing runs", description: "Aggregate usage and issue a platform invoice for a period." },
  { href: "/ops/invoices", label: "Invoices", description: "Platform invoices and collection attempts." },
  { href: "/ops/usage-events", label: "Usage events", description: "Raw metered usage feeding billing runs." },
  { href: "/ops/support-grants", label: "Support grants", description: "Time-boxed platform staff access to a tenant." },
];

export default function OpsOverviewPage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[var(--color-fg)]">Platform ops console</h1>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">Cross-tenant billing and lifecycle operations.</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {SECTIONS.map((section) => (
          <Link key={section.href} href={section.href}>
            <Card className="p-4 transition hover:border-[var(--color-fg)]">
              <p className="font-medium text-[var(--color-fg)]">{section.label}</p>
              <p className="mt-1 text-sm text-[var(--color-fg-muted)]">{section.description}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
