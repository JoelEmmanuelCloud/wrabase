import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", {
  variants: {
    tone: {
      neutral: "bg-[var(--color-surface-raised)] text-[var(--color-fg-muted)]",
      info: "bg-[var(--color-info-500)]/10 text-[var(--color-info-500)]",
      success: "bg-[var(--color-success-500)]/10 text-emerald-600 dark:text-emerald-400",
      warning: "bg-[var(--color-warning-500)]/10 text-amber-600 dark:text-amber-400",
      danger: "bg-[var(--color-danger-500)]/10 text-red-600 dark:text-red-400",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
