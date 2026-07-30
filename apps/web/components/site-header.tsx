"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { WrabaseWordmark } from "@/components/logo";
import { API_URL } from "@/lib/api";

const NAV_LINKS = [
  { href: "/#features", label: "Features", sectionId: "features" },
  { href: "/services", label: "Services", sectionId: null },
  { href: "/#how-it-works", label: "How it works", sectionId: "how-it-works" },
  { href: "/#pricing", label: "Pricing", sectionId: "pricing" },
  { href: "/#faq", label: "FAQ", sectionId: "faq" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) return;

    const sections = NAV_LINKS.flatMap((link) => {
      if (link.sectionId === null) return [];
      const el = document.getElementById(link.sectionId);
      return el ? [el] : [];
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSectionId(entry.target.id);
          }
        }
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isHome]);

  return (
    <header
      className={`sticky top-0 z-10 transition-colors duration-300 ${
        scrolled
          ? "border-b border-[var(--color-border)] bg-[var(--color-bg)]/80 backdrop-blur"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <WrabaseWordmark height={22} />
        <nav className="hidden items-center gap-8 sm:flex">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.sectionId !== null
                ? isHome && activeSectionId === link.sectionId
                : pathname === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                className={`text-sm transition ${
                  isActive
                    ? "font-medium text-[var(--color-fg)]"
                    : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>
        <a
          href={`${API_URL}/auth/login`}
          className="rounded-lg bg-[var(--color-fg)] px-4 py-2 text-sm font-medium text-[var(--color-bg)] transition hover:opacity-90"
        >
          Get started
        </a>
      </div>
    </header>
  );
}
