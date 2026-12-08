import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PublicBrand } from "@/components/ds/PublicNav";
import { cx, FOCUS_RING } from "@/components/ds/shared";

export interface PublicFooterLink {
  label: ReactNode;
  /** Router path, in-page anchor ("#faq") or URL. */
  to: string;
}

export interface PublicFooterColumn {
  title: ReactNode;
  links: PublicFooterLink[];
}

export interface PublicFooterProps {
  brandName: ReactNode;
  homeTo?: string;
  description: ReactNode;
  columns: PublicFooterColumn[];
  copyright: ReactNode;
  contactEmail?: string;
  className?: string;
}

const LINK = cx(
  "inline-flex items-center rounded-eb-sm text-[14px] leading-5 font-medium text-ink transition-colors duration-150 hover:text-primary",
  FOCUS_RING,
);

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  if (to.startsWith("#") || /^[a-z]+:/i.test(to)) {
    return (
      <a href={to} className={LINK}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={LINK}>
      {children}
    </Link>
  );
}

export function PublicFooter({ brandName, homeTo, description, columns, copyright, contactEmail, className }: PublicFooterProps) {
  const { t } = useTranslation();
  return (
    <footer className={cx("w-full bg-transparent px-4 pt-6 pb-10 sm:px-8 lg:px-12", className)}>
      <div className="mx-auto flex max-w-7xl flex-col gap-10 rounded-eb-xl bg-surface/96 p-7 shadow-eb-card sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 lg:gap-12">
          <div className="flex flex-col items-start gap-4 md:col-span-5">
            <PublicBrand brandName={brandName} homeTo={homeTo} />
            <p className="max-w-[38ch] text-[14px] leading-6 font-normal text-ink-secondary">{description}</p>
            <span className="inline-flex items-center rounded-full bg-canvas px-3 py-1 text-[12px] leading-4 font-medium text-primary">
              {t("shell.footer.project")}
            </span>
          </div>

          <div
            className={cx(
              "grid gap-8 md:col-span-7",
              columns.length >= 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2",
            )}
          >
            {columns.map((column, index) => (
              <nav
                key={index}
                className="flex flex-col items-start gap-3"
                aria-label={typeof column.title === "string" ? column.title : undefined}
              >
                <p className="text-[12px] leading-4 font-semibold tracking-[0.04em] text-ink-secondary uppercase">
                  {column.title}
                </p>
                <div className="flex flex-col items-start gap-2.5">
                  {column.links.map((link, linkIndex) => (
                    <FooterLink key={linkIndex} to={link.to}>
                      {link.label}
                    </FooterLink>
                  ))}
                </div>
              </nav>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-5">
          <p className="min-w-0 text-[12.5px] leading-4 font-normal text-ink-secondary">{copyright}</p>
          {contactEmail && (
            <a
              href={`mailto:${contactEmail}`}
              className={cx(
                "rounded-full bg-canvas px-3.5 py-1.5 text-[12.5px] leading-4 font-medium text-ink-secondary transition-colors hover:bg-selected hover:text-primary",
                FOCUS_RING,
              )}
            >
              {contactEmail}
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
