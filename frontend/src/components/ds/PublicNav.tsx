import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LogoMark } from "@/components/brand/LogoMark";
import { PublicButton } from "@/components/ds/PublicButton";
import { LanguageSwitcher } from "@/components/ds/LanguageSwitcher";
import { cx, FOCUS_RING } from "@/components/ds/shared";

/**
 * Figma `EB/Public Nav` (page EduBranch AI – Design System, node 455:358) — Active None | "Cách hoạt động" | "Câu hỏi".
 *  - 1440x72, white, 1px bottom stroke #E1E8F5, padding 0 120, gap 40, items centred
 *  - Logo: EB/Logo Mark 32x32 + brand Roboto Medium 16/24 #202124, gap 10
 *  - Links gap 32: Roboto Regular 14/20 #696A70; the active link is Medium 14/20 #2A4E7F
 *  - Spacer fills; actions gap 12: EB/Button Ghost MD + Primary MD
 */
export interface PublicNavLink {
  label: ReactNode;
  /** Router path or in-page anchor ("#faq"). Anchors render as <a>. */
  to: string;
  active?: boolean;
}

export interface PublicNavAction {
  label: ReactNode;
  to?: string;
  onClick?: () => void;
}

export interface PublicNavProps {
  brandName: ReactNode;
  /** Where the logo goes (default "/"). */
  homeTo?: string;
  links: PublicNavLink[];
  /** Ghost action, e.g. "Đăng nhập". */
  secondaryAction?: PublicNavAction;
  /** Primary action, e.g. "Đăng ký". */
  primaryAction?: PublicNavAction;
  /** Accessible name of the <nav>. */
  ariaLabel?: string;
  className?: string;
}

export function PublicBrand({ brandName, homeTo = "/" }: { brandName: ReactNode; homeTo?: string }) {
  const { t } = useTranslation();
  const handleClick = (e: React.MouseEvent) => {
    if (window.location.pathname === homeTo) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <Link
      to={homeTo}
      onClick={handleClick}
      title={`${t("common.appName")} — ${t("common.backHome")}`}
      className={cx("flex shrink-0 items-center gap-2.5 rounded-eb-sm transition-opacity hover:opacity-90", FOCUS_RING)}
    >
      <LogoMark size={32} />
      <span className="text-[16px] leading-6 font-medium text-ink">{brandName}</span>
    </Link>
  );
}

function NavAnchor({ to, active, children, className }: { to: string; active?: boolean; children: ReactNode; className: string }) {
  if (to.startsWith("#") || /^[a-z]+:/i.test(to)) {
    return (
      <a href={to} aria-current={active ? "page" : undefined} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} aria-current={active ? "page" : undefined} className={className}>
      {children}
    </Link>
  );
}

export function PublicNav({ brandName, homeTo, links, secondaryAction, primaryAction, ariaLabel, className }: PublicNavProps) {
  return (
    <header className={cx("w-full border-b border-line bg-page", className)}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-2.5 sm:px-8 lg:h-[72px] lg:flex-nowrap lg:gap-3 lg:py-0 xl:px-12">
        <div className="order-1">
          <PublicBrand brandName={brandName} homeTo={homeTo} />
        </div>
        {links.length > 0 && (
          <nav
            aria-label={ariaLabel}
            className="order-3 flex basis-full flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-line/70 pt-2 sm:order-4 lg:order-2 lg:ml-3 lg:basis-auto lg:flex-nowrap lg:gap-6 lg:border-t-0 lg:pt-0 xl:ml-7 xl:gap-8"
          >
            {links.map((link, index) => (
              <NavAnchor
                key={index}
                to={link.to}
                active={link.active}
                className={cx(
                  "rounded-eb-sm text-[13px] leading-5 whitespace-nowrap transition-colors sm:text-[14px]",
                  link.active ? "font-medium text-primary" : "font-normal text-ink-secondary hover:text-ink",
                  FOCUS_RING,
                )}
              >
                {link.label}
              </NavAnchor>
            ))}
          </nav>
        )}
        <div aria-hidden="true" className="hidden flex-1 lg:order-3 lg:block" />
        <LanguageSwitcher className="order-2 ml-auto lg:order-4 lg:ml-0" />
        {(secondaryAction || primaryAction) && (
          <div className="order-4 flex basis-full items-center gap-2 sm:order-3 sm:basis-auto sm:gap-2.5 sm:border-l sm:border-line sm:pl-3 lg:order-5">
            {secondaryAction && (
              <PublicButton
                variant="secondary"
                size="md"
                to={secondaryAction.to}
                onClick={secondaryAction.onClick}
                className="flex-1 max-sm:h-9 max-sm:px-3 sm:flex-initial"
              >
                {secondaryAction.label}
              </PublicButton>
            )}
            {primaryAction && (
              <PublicButton
                variant="primary"
                size="md"
                to={primaryAction.to}
                onClick={primaryAction.onClick}
                className="flex-1 max-sm:h-9 max-sm:px-3 sm:flex-initial"
              >
                {primaryAction.label}
              </PublicButton>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
