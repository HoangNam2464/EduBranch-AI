import { LanguageSwitcher } from "./LanguageSwitcher";
import { useId, useRef, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LogoMark } from "@/components/brand/LogoMark";
import { PublicButton } from "@/components/ds/PublicButton";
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
  const { t } = useTranslation();
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className={cx("@container sticky top-0 z-30 w-full border-b border-line/85 bg-surface/90 shadow-[0_1px_3px_rgb(42_78_127/0.04)] backdrop-blur-xl", className)}>
      <div className="relative mx-auto flex min-h-[60px] max-w-7xl flex-wrap items-center gap-1.5 px-3 py-1.5 @min-[640px]:min-h-[68px] @min-[640px]:gap-3 @min-[640px]:px-8 @min-[1024px]:min-h-[72px] @min-[1024px]:flex-nowrap @min-[1280px]:px-12">
        <PublicBrand brandName={brandName} homeTo={homeTo} />
        {links.length > 0 && (
          <nav
            aria-label={ariaLabel}
            className="hidden items-center gap-1.5 @min-[1024px]:ml-4 @min-[1024px]:flex @min-[1024px]:flex-nowrap @min-[1024px]:gap-2 @min-[1280px]:ml-6"
          >
            {links.map((link, index) => (
              <NavAnchor
                key={index}
                to={link.to}
                active={link.active}
                className={cx(
                  "rounded-eb-md px-3 py-1.5 text-[13px] leading-5 whitespace-nowrap transition-colors duration-150 @min-[640px]:text-[14px]",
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
        {links.length > 0 && (
          <div
            className="order-last @min-[1024px]:hidden"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Escape" || !menuOpen) return;
              event.preventDefault();
              setMenuOpen(false);
              menuButton.current?.focus();
            }}
          >
            <button
              ref={menuButton}
              type="button"
              aria-label={menuOpen ? t("shell.closeNav") : ariaLabel ?? t("shell.mainNav")}
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
              className={cx("inline-flex size-9 cursor-pointer items-center justify-center rounded-eb-md border border-line bg-surface text-primary hover:bg-canvas", FOCUS_RING)}
            >
              {menuOpen ? <X aria-hidden="true" size={18} /> : <Menu aria-hidden="true" size={18} />}
            </button>
            <nav
              id={menuId}
              aria-label={ariaLabel}
              hidden={!menuOpen}
              className="absolute inset-x-3 top-full mt-2 max-h-[65dvh] overflow-y-auto rounded-eb-lg border border-line bg-surface p-1.5 shadow-eb-card @min-[640px]:left-auto @min-[640px]:right-8 @min-[640px]:w-72"
              onClick={() => {
                setMenuOpen(false);
                menuButton.current?.focus();
              }}
            >
              {links.map((link) => (
                <NavAnchor
                  key={link.to}
                  to={link.to}
                  active={link.active}
                  className={cx("block rounded-eb-md px-3 py-2.5 text-[14px] text-ink-secondary hover:bg-canvas", link.active && "bg-selected font-medium text-primary", FOCUS_RING)}
                >
                  {link.label}
                </NavAnchor>
              ))}
              <LanguageSwitcher className="mx-2 my-1 w-fit @min-[640px]:hidden" />
            </nav>
          </div>
        )}
        <LanguageSwitcher className="hidden @min-[640px]:flex" />
        {(secondaryAction || primaryAction) && (
          <>
            <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-line @min-[640px]:block" />
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 @min-[640px]:gap-2.5">
              {secondaryAction && (
                <PublicButton
                  variant="secondary"
                  size="md"
                  to={secondaryAction.to}
                  onClick={secondaryAction.onClick}
                  className="min-w-slot-action-secondary justify-center whitespace-nowrap @max-[640px]:h-9 @max-[640px]:min-w-slot-action-secondary-sm @max-[640px]:px-2.5 @max-[640px]:text-[12px]"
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
                  className="min-w-slot-action-primary justify-center whitespace-nowrap @max-[640px]:h-9 @max-[640px]:min-w-slot-action-primary-sm @max-[640px]:px-2.5 @max-[640px]:text-[12px]"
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
