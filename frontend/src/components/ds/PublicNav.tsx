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
      title={`${t("common.appName")}: ${t("common.backHome")}`}
      className={cx("flex shrink-0 items-center gap-2 rounded-eb-sm transition-opacity hover:opacity-90 sm:gap-2.5", FOCUS_RING)}
    >
      <LogoMark size={28} />
      <span className="max-[430px]:hidden text-[14px] leading-6 font-medium whitespace-nowrap text-ink sm:text-[16px]">
        {brandName}
      </span>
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
    <header className={cx("sticky top-0 z-30 w-full border-b border-line/85 bg-surface/90 shadow-[0_1px_3px_rgb(42_78_127/0.04)] backdrop-blur-xl", className)}>
      <div className="mx-auto flex h-[60px] max-w-7xl flex-nowrap items-center gap-1.5 px-4 sm:h-[68px] sm:gap-3 sm:px-8 lg:h-[72px] xl:px-12">
        <PublicBrand brandName={brandName} homeTo={homeTo} />
        {links.length > 0 && (
          <nav
            aria-label={ariaLabel}
            className="hidden items-center gap-1.5 lg:ml-4 lg:flex lg:flex-nowrap lg:gap-2 xl:ml-6"
          >
            {links.map((link, index) => (
              <NavAnchor
                key={index}
                to={link.to}
                active={link.active}
                className={cx(
                  "rounded-eb-md px-3 py-1.5 text-[13px] leading-5 whitespace-nowrap transition-colors duration-150 sm:text-[14px]",
                  link.active
                    ? "bg-selected/70 font-medium text-primary"
                    : "font-medium text-ink-secondary hover:bg-canvas hover:text-ink",
                  FOCUS_RING,
                )}
              >
                {link.label}
              </NavAnchor>
            ))}
          </nav>
        )}
        <div aria-hidden="true" className="flex-1" />
        <LanguageSwitcher className="shrink-0" />
        {(secondaryAction || primaryAction) && (
          <>
            <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-line sm:block" />
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              {secondaryAction && (
                <PublicButton
                  variant="secondary"
                  size="md"
                  to={secondaryAction.to}
                  onClick={secondaryAction.onClick}
                  className="min-w-slot-action-secondary justify-center whitespace-nowrap max-sm:h-9 max-sm:min-w-slot-action-secondary-sm max-sm:px-2.5 max-sm:text-[12px]"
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
                  className="min-w-slot-action-primary justify-center whitespace-nowrap max-sm:h-9 max-sm:min-w-slot-action-primary-sm max-sm:px-2.5 max-sm:text-[12px]"
                >
                  {primaryAction.label}
                </PublicButton>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
