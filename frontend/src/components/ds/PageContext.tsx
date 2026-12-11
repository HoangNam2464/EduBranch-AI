import type { ElementType } from "react";
import { Breadcrumb, type BreadcrumbItem } from "@/components/ds/Breadcrumb";
import { cx } from "@/components/ds/shared";

/**
 * Shared page context block — title + breadcrumb in the shell header.
 */
export interface PageContextProps {
  title: string;
  breadcrumb: BreadcrumbItem[];
  /** aria-label of the breadcrumb <nav>. */
  breadcrumbLabel: string;
  /** Heading element for the title (default h1). */
  titleAs?: ElementType;
  className?: string;
}

export function PageContext({ title, breadcrumb, breadcrumbLabel, titleAs: Title = "h1", className }: PageContextProps) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-0.5", className)}>
      <Title className="truncate text-[22px] leading-7 font-semibold tracking-[-0.015em] text-ink">{title}</Title>
      <Breadcrumb label={breadcrumbLabel} items={breadcrumb} />
    </div>
  );
}
