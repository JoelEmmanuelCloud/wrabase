import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Terms of Use — Wrabase",
};

const SECTIONS = [
  {
    title: "1. Acceptance of terms",
    body: "By creating a workspace or otherwise accessing Wrabase, you agree to these Terms of Use. If you are accepting on behalf of an organization, you confirm you have authority to bind that organization.",
  },
  {
    title: "2. Accounts and workspaces",
    body: "Each tenant workspace is provisioned for one organization. You are responsible for the accuracy of information you provide, for the users you grant access to your workspace, and for maintaining the confidentiality of any credentials or API keys issued to your workspace.",
  },
  {
    title: "3. Billing — pay as you go",
    body: "Wrabase is billed on a pay-as-you-go basis. Activating a workspace requires an initial one-time deposit. Usage charges for metered services (including shipment and storage activity) are drawn down against your deposit balance. You are responsible for maintaining a sufficient balance; access to metered features may be paused if your balance is exhausted until you top up.",
  },
  {
    title: "4. Acceptable use",
    body: "You agree not to use the platform to store or process unlawful content, to attempt to circumvent tenant isolation or access another tenant's data, or to interfere with the platform's operation or security.",
  },
  {
    title: "5. Data ownership",
    body: "You retain ownership of the data you submit to your workspace. We do not use your tenant data to train models or share it with other tenants. Your data is scoped to your workspace by database-level row-level security tied to your tenant identifier.",
  },
  {
    title: "6. Third-party services",
    body: "Wrabase integrates with third-party providers to operate the platform, including payment processing and authentication providers. Your use of those integrations is also subject to those providers' own terms.",
  },
  {
    title: "7. Termination",
    body: "You may stop using Wrabase at any time. We may suspend or terminate a workspace for breach of these terms, non-payment, or unlawful use, with notice where reasonably possible.",
  },
  {
    title: "8. Limitation of liability",
    body: "The platform is provided on an \"as is\" basis during this early stage of availability. To the maximum extent permitted by law, Wrabase is not liable for indirect, incidental, or consequential damages arising from use of the platform.",
  },
  {
    title: "9. Changes to these terms",
    body: "We may update these terms as the platform evolves. Material changes will be communicated to workspace administrators before taking effect.",
  },
] as const;

export default function TermsPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <h1 className="text-4xl font-bold tracking-tight text-[var(--color-fg)]">Terms of use</h1>
          <p className="mt-4 text-sm text-[var(--color-fg-muted)]">Last updated: {new Date().getFullYear()}</p>

          <div className="mt-10 space-y-8">
            {SECTIONS.map((section) => (
              <div key={section.title}>
                <h2 className="text-lg font-semibold text-[var(--color-fg)]">{section.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-fg-muted)]">{section.body}</p>
              </div>
            ))}
          </div>

          <p className="mt-12 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-xs leading-relaxed text-[var(--color-fg-muted)]">
            This is a draft template reflecting Wrabase&apos;s current product and billing model.
            It has not been reviewed by legal counsel and should be reviewed before being relied
            upon as binding terms.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
