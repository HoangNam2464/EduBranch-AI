import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { cx, FOCUS_RING } from "@/components/ds/shared";

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface BreadcrumbProps {
  label: string;
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ label, items, className }: BreadcrumbProps) {
  return (
    <nav aria-label={label} className={className}>
      <ol className="flex min-w-0 items-center gap-1.5 text-[12px] leading-4">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <Fragment key={`${index}-${item.label}`}>
              {index > 0 && (
                <li aria-hidden="true" className="inline-flex shrink-0">
                  <ChevronRight size={10} absoluteStrokeWidth strokeWidth={1.333} className="text-ink-secondary" />
                </li>
              )}
              <li className={cx("whitespace-nowrap", last && "min-w-0 truncate")}>
                {last ? (
                  <span aria-current="page" className="text-link">
                    {item.label}
                  </span>
                ) : item.to !== undefined ? (
                  <Link to={item.to} className={cx("rounded-sm text-ink-secondary hover:text-link", FOCUS_RING)}>
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-ink-secondary">{item.label}</span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
