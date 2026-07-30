import {
  ArrowRight,
  ChartLineUp,
  Check,
  FileText,
  FlowArrow,
  HandCoins,
  PackageIcon,
  Truck,
} from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { API_URL } from "@/lib/api";

const STATS = [
  { value: "10", label: "Platform services" },
  { value: "1", label: "Shared database, tenant-isolated" },
  { value: "0", label: "Cross-tenant data leaks by design" },
] as const;

const FEATURES = [
  {
    icon: FlowArrow,
    title: "Workflow engine",
    description:
      "Configurable approval workflows for every business line — transport, agency, clearing & forwarding, procurement, travel — with SLA alerts and audit trails built in.",
  },
  {
    icon: PackageIcon,
    title: "Warehousing",
    description:
      "Receiving, putaway, dispatch audit trails, and prepaid or tiered storage billing, with QR-driven scanning flows for your floor staff.",
  },
  {
    icon: Truck,
    title: "Fleet & assets",
    description:
      "Vehicle master data, fuel and service logs, driver assignment history, and budget-vs-actual reporting for every asset you run.",
  },
  {
    icon: HandCoins,
    title: "Contracts & finance",
    description:
      "Frame agreements, multi-currency ledgers, vendor profit share, and payment schedules — the financial backbone tenants already trust.",
  },
  {
    icon: ChartLineUp,
    title: "Reporting & analytics",
    description:
      "Live KPI, WIP, and profit-share dashboards sliced by business line and department, updated in real time as work moves.",
  },
  {
    icon: FileText,
    title: "Documents & sync",
    description:
      "Automated per-case document folders, generated PDFs, and controlled external sync — so paperwork keeps pace with operations.",
  },
] as const;

const STEPS = [
  {
    number: "01",
    title: "Provision your workspace",
    description: "Your own isolated tenant, seeded with workflow templates for your business lines.",
  },
  {
    number: "02",
    title: "Configure your workflows",
    description: "Adjust stages, approvers, and document requirements to match how your team already works.",
  },
  {
    number: "03",
    title: "Go live",
    description: "Bring your team and your customers onto one platform — with their data isolated from every other tenant.",
  },
] as const;

const PLANNED_INTEGRATIONS = ["Paystack", "Flutterwave", "WorkOS"] as const;

const PLANS = [
  {
    name: "Starter",
    deposit: "$20",
    description: "For a single operator getting their first workflows onto Wrabase.",
    features: [
      "Full platform access — all six services",
      "Pay-as-you-go usage billing after your deposit",
      "Email support",
    ],
    highlighted: false,
  },
  {
    name: "Growth",
    deposit: "$80",
    description: "For multi-branch operations ready to run everything in one place.",
    features: [
      "Everything in Starter",
      "Higher usage headroom before top-up",
      "Priority support",
      "Onboarding assistance",
    ],
    highlighted: true,
  },
  {
    name: "Custom",
    deposit: "Custom",
    description: "For large-scale or multi-tenant operators with specific requirements.",
    features: [
      "Custom deposit and usage terms",
      "Volume-based usage rates",
      "Dedicated account manager",
      "SLA-backed support",
    ],
    highlighted: false,
  },
] as const;

const FAQS = [
  {
    question: "How is my data kept separate from other tenants?",
    answer:
      "Every tenant-scoped table enforces PostgreSQL row-level security keyed to your tenant ID. Isolation is a database-level guarantee, not an application-layer check that a bug could bypass.",
  },
  {
    question: "Can I bring the workflows we already use?",
    answer:
      "Yes — workflow templates are configurable per business line, with your own stages, approvers, SLA windows, and document requirements.",
  },
  {
    question: "What happens to our existing data if we're migrating from Odoo?",
    answer:
      "Migration tooling maps your existing records into the new schema before you go live, so nothing is re-entered by hand.",
  },
  {
    question: "How is pricing structured?",
    answer:
      "Wrabase is pay-as-you-go — you make a one-time initial deposit (like AWS or Azure), then usage on shipments and storage draws down from that balance. Top up whenever you're running low.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] opacity-[0.07]"
            style={{
              background:
                "radial-gradient(ellipse 60% 100% at 50% 0%, var(--color-fg) 0%, transparent 70%)",
            }}
            aria-hidden
          />
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-24 lg:grid-cols-2 lg:py-32">
            <div className="text-center lg:text-left">
              <h1 className="text-balance text-4xl font-bold tracking-tight text-[var(--color-fg)] sm:text-6xl lg:text-5xl">
                Run your transport, warehousing &amp; delivery business on one platform
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-balance text-lg leading-relaxed text-[var(--color-fg-muted)] lg:mx-0">
                Wrabase replaces spreadsheets and disconnected tools with a single multi-tenant
                platform for workflow, warehousing, fleet, and finance — built for logistics
                operators who serve their own customers at scale.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
                <a
                  href={`${API_URL}/auth/login`}
                  className="group inline-flex items-center gap-2 rounded-lg bg-[var(--color-fg)] px-6 py-3 text-sm font-semibold text-[var(--color-bg)] shadow-sm transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  Get started
                  <ArrowRight size={16} className="transition group-hover:translate-x-0.5" aria-hidden />
                </a>
                <a
                  href="#features"
                  className="rounded-lg border border-[var(--color-border)] px-6 py-3 text-sm font-semibold text-[var(--color-fg)] transition hover:bg-[var(--color-surface)]"
                >
                  See what&apos;s included
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-white shadow-2xl shadow-black/10">
              <Image
                src="/hero.png"
                alt="Illustration of a person configuring a workflow dashboard"
                width={1389}
                height={1132}
                priority
                className="h-auto w-full"
              />
            </div>
          </div>

          <div className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
            <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[var(--color-border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {STATS.map((stat) => (
                <div key={stat.label} className="px-8 py-8 text-center">
                  <p className="text-3xl font-bold text-[var(--color-fg)]">{stat.value}</p>
                  <p className="mt-1 text-sm text-[var(--color-fg-muted)]">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-[var(--color-fg)] sm:text-4xl">
              Everything your operation runs on, in one place
            </h2>
            <p className="mt-4 text-balance text-[var(--color-fg-muted)]">
              Six services, one shared data model — no more reconciling spreadsheets across
              departments.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-6 transition hover:border-[var(--color-fg-muted)]"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--color-surface)]">
                  <feature.icon size={22} className="text-[var(--color-fg)]" aria-hidden />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[var(--color-fg)]">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-fg-muted)]">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="mx-auto max-w-6xl px-6 py-16 text-center">
            <p className="text-sm font-medium text-[var(--color-fg-muted)]">Planned integrations</p>
            <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-x-10 gap-y-4">
              {PLANNED_INTEGRATIONS.map((name) => (
                <span key={name} className="text-lg font-semibold text-[var(--color-fg-muted)]">
                  {name}
                </span>
              ))}
            </div>
            <p className="mt-4 text-xs text-[var(--color-fg-muted)]">
              Confirmed architecture decisions, not yet live — payments via Paystack (Flutterwave
              secondary), authentication via WorkOS.
            </p>
          </div>
        </section>

        <section id="how-it-works" className="bg-[var(--color-surface)]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-[var(--color-fg)] sm:text-4xl">
                Up and running in three steps
              </h2>
            </div>

            <div className="mt-16 grid grid-cols-1 gap-10 sm:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.number}>
                  <span className="text-sm font-mono font-semibold text-[var(--color-fg-muted)]">
                    {step.number}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-[var(--color-fg)]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-fg-muted)]">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" className="border-t border-[var(--color-border)]">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-[var(--color-fg)] sm:text-4xl">
                Pay as you go
              </h2>
              <p className="mt-4 text-balance text-[var(--color-fg-muted)]">
                Like AWS or Azure, you make a one-time initial deposit to activate your workspace.
                Usage on shipments and storage draws down from that balance — no recurring
                subscription, top up whenever you need to.
              </p>
            </div>

            <div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-3">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-2xl border p-8 ${
                    plan.highlighted
                      ? "border-[var(--color-fg)] bg-[var(--color-surface-raised)] shadow-xl"
                      : "border-[var(--color-border)] bg-[var(--color-surface-raised)]"
                  }`}
                >
                  {plan.highlighted && (
                    <span className="inline-flex rounded-full bg-[var(--color-fg)] px-3 py-1 text-xs font-semibold text-[var(--color-bg)]">
                      Most popular
                    </span>
                  )}
                  <h3 className="mt-4 text-lg font-semibold text-[var(--color-fg)]">{plan.name}</h3>
                  <p className="mt-4 text-4xl font-bold text-[var(--color-fg)]">
                    {plan.deposit}
                    {plan.deposit !== "Custom" && (
                      <span className="text-base font-medium text-[var(--color-fg-muted)]"> initial deposit</span>
                    )}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--color-fg-muted)]">{plan.description}</p>
                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm text-[var(--color-fg-muted)]">
                        <Check size={16} className="mt-0.5 shrink-0 text-[var(--color-fg)]" aria-hidden />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={`${API_URL}/auth/login`}
                    className={`mt-8 flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition ${
                      plan.highlighted
                        ? "bg-[var(--color-fg)] text-[var(--color-bg)] hover:opacity-90"
                        : "border border-[var(--color-border)] text-[var(--color-fg)] hover:bg-[var(--color-surface)]"
                    }`}
                  >
                    {plan.deposit === "Custom" ? "Talk to us" : "Get started"}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="mx-auto max-w-3xl px-6 py-24 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-[var(--color-fg)] sm:text-4xl">
              Customer stories — coming soon
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-balance text-[var(--color-fg-muted)]">
              We&apos;re early. Once our first tenants are live on Wrabase, their stories will
              show up here.
            </p>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-6xl px-6 py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-white shadow-2xl shadow-black/10 lg:order-1">
              <Image
                src="/faq.png"
                alt="Illustration of two people next to a large question mark, surrounded by icons"
                width={1536}
                height={1024}
                className="h-auto w-full"
              />
            </div>

            <div>
              <h2 className="text-3xl font-bold tracking-tight text-[var(--color-fg)] sm:text-4xl">
                Frequently asked questions
              </h2>
              <div className="mt-8 divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
                {FAQS.map((faq) => (
                  <details key={faq.question} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-left text-base font-medium text-[var(--color-fg)]">
                      {faq.question}
                      <span className="ml-4 shrink-0 text-[var(--color-fg-muted)] transition group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--color-fg-muted)]">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--color-border)] px-6 py-24 text-center">
          <h2 className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight text-[var(--color-fg)] sm:text-4xl">
            Ready to bring your operation onto Wrabase?
          </h2>
          <div className="mt-8">
            <a
              href={`${API_URL}/auth/login`}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-fg)] px-6 py-3 text-sm font-semibold text-[var(--color-bg)] shadow-sm transition hover:opacity-90"
            >
              Get started
              <ArrowRight size={16} aria-hidden />
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
