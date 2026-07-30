import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "About — Wrabase",
};

export default function AboutPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <h1 className="text-4xl font-bold tracking-tight text-[var(--color-fg)]">About Wrabase</h1>

          <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--color-fg-muted)]">
            <p>
              Wrabase is a multi-tenant platform for transport, warehousing, and delivery
              operators — built to replace spreadsheets, disconnected tools, and fragile
              point solutions with one system that runs your workflow, warehousing, fleet,
              contracts, finance, and reporting in one place.
            </p>
            <p>
              The platform is built around a shared-database, row-level-security architecture:
              every tenant&apos;s data is isolated at the database layer, not just behind
              application-level checks. That isolation is the foundation everything else is
              built on top of.
            </p>
            <p>
              Wrabase is designed for operators who run their own transport, warehousing, or
              delivery business and serve their own customers — giving each operator their own
              isolated workspace, configurable to how their teams already work, without having
              to build or maintain the infrastructure themselves.
            </p>
            <p>We&apos;re early, and building in the open as the platform comes online.</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
