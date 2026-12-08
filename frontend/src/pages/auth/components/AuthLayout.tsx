import { useId, useState, useEffect, useRef, type InputHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Eye,
  EyeOff,
  GitBranch,
  GraduationCap,
  Search,
  ShieldCheck,
} from "lucide-react";
import { LogoMark } from "@/components/brand/LogoMark";
import { PATHS } from "@/routes/paths";
import { cx, FOCUS_RING } from "@/components/ds";

/**
 * Building blocks shared by the auth frames on Figma page EduBranch AI – Screens
 * (00.3 Đăng nhập, 00.4/00.5 Đăng ký, 10.1 Đăng nhập quản trị).
 *
 * Frame 1440x1024: row, padding 20 84 20 20, gap 84, items centred.
 *  - "Product showcase" 690 fixed x fill height, radius 20, clips, padding-top 64,
 *    linear gradient #2B4F80 → #1474C6 → #00A6F6 (Figma transform → CSS 101deg, stops 0 / 43.5 / 87%).
 *    Brand (logo 26 + Roboto Regular 22/28 white, gap 8) · 64 · title Medium 28/36 (560 wide)
 *    · 16 · subtitle Regular 16/24. The device mockup ("Product preview", 690x734 at y 250,
 *    top 12% faded by a mask) is a static illustration exported from the frame.
 *  - Form column fills (562), content centred vertically.
 * The auth inputs/buttons are detached frames in Figma (h44, Roboto 15/22) — not
 * `Forms/Field` (h40, 14/20) or `Actions/Button` (h40, Medium 14/20) — hence local pieces.
 */
const SHOWCASE_GRADIENT = "bg-[linear-gradient(135deg,#1b3253_0%,#2a4e7f_52%,#0c6fb8_100%)]";

export function AuthSplitLayout({
  wide = false,
  children,
}: {
  wide?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const cardWidth = wide ? "max-w-[540px]" : "max-w-[480px]";

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-canvas/70 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-center gap-8 lg:gap-10 xl:gap-14">
        <aside
          className={cx(
            "relative hidden min-h-[640px] w-[440px] shrink-0 flex-col justify-between overflow-hidden rounded-[22px] p-6 text-ink-inverse shadow-eb-card lg:flex xl:min-h-[680px] xl:w-[530px] 2xl:w-[570px]",
            SHOWCASE_GRADIENT,
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff16_1px,transparent_1px)] [background-size:18px_18px]"
          />

          {/* Top bar: Back home link + EduBranch AI brand mark */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <Link
              to={PATHS.HOME}
              className={cx(
                "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[12.5px] leading-4 font-medium text-white/95 transition-colors hover:bg-white/18",
                FOCUS_RING,
              )}
            >
              <ArrowLeft aria-hidden="true" size={14} strokeWidth={1.75} />
              <span>{t("common.backHome")}</span>
            </Link>
            <Link
              to={PATHS.HOME}
              title={`${t("g1.brand")} — ${t("common.backHome")}`}
              className={cx("flex items-center gap-2 rounded-eb-sm", FOCUS_RING)}
            >
              <LogoMark size={24} />
              <span className="font-display text-[17px] leading-6 font-semibold tracking-[-0.015em] text-white">
                {t("g1.brand")}
              </span>
            </Link>
          </div>

          {/* Value Proposition Header */}
          <div className="relative z-10 mt-5 flex flex-col gap-2.5">
            <span className="inline-flex max-w-full items-center gap-1.5 self-start rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11.5px] leading-4 font-medium text-sky-200">
              <GraduationCap aria-hidden="true" size={13} className="shrink-0 text-accent" />
              <span className="truncate">{t("g1.landing.hero.category")}</span>
            </span>
            <h2 className="font-display text-[22px] leading-[1.26] font-semibold tracking-[-0.02em] text-white xl:text-[25px]">
              {t("g1.showcase.title")}
            </h2>
            <p className="text-[13.5px] leading-5 font-normal text-white/85">
              {t("g1.showcase.subtitle")}
            </p>
          </div>

          {/* Live Architectural Case-Tree & Governance Showcase */}
          <div
            aria-hidden="true"
            className="relative z-10 my-5 flex flex-col gap-3 rounded-[16px] border border-white/16 bg-[#132540]/80 p-4 shadow-xl backdrop-blur-md"
          >
            {/* Root Situation Node */}
            <div className="rounded-eb-lg border border-white/14 bg-white/10 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] leading-4 font-semibold tracking-[0.04em] text-sky-300 uppercase">
                  <span className="size-1.5 rounded-full bg-accent" />
                  <span>{t("g1.landing.hero.diagram.situationLabel")}</span>
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] leading-4 font-medium text-white/80">
                  {t("g1.landing.modes.branching.title")}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-[12.5px] leading-4.5 font-medium text-white/95">
                {t("g1.landing.hero.diagram.situation")}
              </p>
            </div>

            {/* SVG Architectural Branch Connectors */}
            <svg viewBox="0 0 420 26" fill="none" className="h-6 w-full shrink-0">
              <path
                d="M 210 2 C 210 14 70 14 70 24"
                stroke="#FFFFFF"
                strokeOpacity="0.24"
                strokeWidth="1.75"
                strokeDasharray="3 4"
              />
              <path d="M 210 2 L 210 24" stroke="#00A5F5" strokeWidth="2.5" strokeLinecap="round" />
              <path
                d="M 210 2 C 210 14 350 14 350 24"
                stroke="#FFFFFF"
                strokeOpacity="0.24"
                strokeWidth="1.75"
                strokeDasharray="3 4"
              />
              <circle cx="210" cy="3" r="3.5" fill="#00A5F5" />
              <circle cx="210" cy="23" r="3.5" fill="#00A5F5" />
            </svg>

            {/* Chosen Decision Branch */}
            <div className="grid grid-cols-12 items-stretch gap-2">
              <div className="col-span-3 flex flex-col justify-center rounded-eb-md border border-white/10 bg-white/6 px-2.5 py-2 opacity-65">
                <span className="truncate text-[11px] leading-4 font-medium text-white/75">
                  {t("g1.landing.hero.diagram.optionA")}
                </span>
              </div>
              <div className="col-span-6 rounded-eb-lg border-2 border-accent bg-surface px-3 py-2.5 text-ink shadow-md">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] leading-4 font-semibold text-primary">
                    {t("g1.landing.hero.diagram.chosen")}
                  </span>
                  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                    <Check size={10} strokeWidth={2.5} />
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[12px] leading-4 font-medium text-ink">
                  {t("g1.landing.hero.diagram.optionBText")}
                </p>
              </div>
              <div className="col-span-3 flex flex-col justify-center rounded-eb-md border border-white/10 bg-white/6 px-2.5 py-2 opacity-65">
                <span className="truncate text-[11px] leading-4 font-medium text-white/75">
                  {t("g1.landing.hero.diagram.optionC")}
                </span>
              </div>
            </div>

            {/* Journey Review Governance Strip */}
            <div className="flex items-center justify-between gap-2 rounded-eb-lg border border-sky-300/25 bg-sky-950/55 px-3 py-2">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] leading-4 font-medium text-sky-200">
                <Compass size={13} className="shrink-0 text-accent" />
                <span className="truncate">{t("g1.landing.hero.diagram.journeyReview")}</span>
              </span>
              <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] leading-4 font-medium text-white/85">
                {t("g1.landing.hero.diagram.retrospective")}
              </span>
            </div>
          </div>

          {/* 3 Pedagogical & Governance Pillars */}
          <div className="relative z-10 flex flex-col gap-2 border-t border-white/12 pt-3.5 text-[12.5px] leading-4 text-white/90">
            <div className="flex items-center gap-2">
              <ShieldCheck size={15} className="shrink-0 text-accent" />
              <span>{t("g1.landing.hero.badges.grounded")}</span>
            </div>
            <div className="flex items-center gap-2">
              <GitBranch size={15} className="shrink-0 text-accent" />
              <span>{t("g1.landing.hero.badges.pedagogical")}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0 text-accent" />
              <span>{t("g1.landing.hero.badges.approved")}</span>
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col items-center justify-center py-1">
          <div className={cx("mb-3 flex w-full items-center justify-between gap-3 lg:hidden", cardWidth)}>
            <Link
              to={PATHS.HOME}
              title={`${t("g1.brand")} — ${t("common.backHome")}`}
              className={cx("flex items-center gap-2 rounded-eb-sm", FOCUS_RING)}
            >
              <LogoMark size={26} />
              <span className="font-display text-[19px] leading-7 font-semibold text-ink">{t("g1.brand")}</span>
            </Link>
            <Link
              to={PATHS.HOME}
              className={cx(
                "inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[12.5px] leading-4 font-medium text-ink-secondary shadow-eb-card transition-colors hover:text-primary",
                FOCUS_RING,
              )}
            >
              <ArrowLeft aria-hidden="true" size={14} strokeWidth={1.75} />
              <span>{t("common.backHome")}</span>
            </Link>
          </div>
          <div className={cx("w-full rounded-eb-xl bg-surface p-6 shadow-eb-card sm:p-8", cardWidth)}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

/** "Form heading": centred title + subtitle (mobile brand mark lives in AuthSplitLayout header; desktop brand mark lives in left showcase). */
export function AuthFormHeading({ title, subtitle }: { title: ReactNode; subtitle: ReactNode }) {
  return (
    <div className="flex w-full flex-col items-center gap-2 pb-3 text-center sm:pb-4">
      <h1 className="font-display text-[24px] leading-8 font-semibold tracking-[-0.015em] text-ink sm:text-[28px] sm:leading-9">{title}</h1>
      <p className="w-full text-[14px] leading-5 font-normal text-ink-secondary sm:text-[15px] sm:leading-6">{subtitle}</p>
    </div>
  );
}

type AuthInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "size"> & {
  label: ReactNode;
  className?: string;
  error?: string;
};

const CONTROL =
  "flex h-11 w-full items-center gap-3 rounded-eb-md border border-line-strong bg-surface px-[14px] transition-[box-shadow,border-color] focus-within:border-accent focus-within:shadow-eb-focus";

const VALUE =
  "h-[22px] min-w-0 flex-1 appearance-none bg-transparent p-0 text-[15px] leading-[22px] font-normal text-ink outline-none placeholder:text-ink-muted";

/** Label Regular 14/20 · gap 6 · input h44, 1px #D1D9E8, radius 8, padding 0 14, value 15/22 + fixed-height error slot. */
export function AuthTextField({ label, className, id, error, ...rest }: AuthInputProps) {
  const autoId = useId();
  const inputId = id ?? `auth-${autoId}`;
  const errorId = `${inputId}-error`;
  return (
    <div className={cx("flex w-full min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="self-start text-[14px] leading-5 font-normal text-ink">
        {label}
      </label>
      <div className={cx(CONTROL, error && "border-error")}>
        <input
          {...rest}
          id={inputId}
          aria-invalid={error ? true : rest["aria-invalid"]}
          aria-describedby={error ? errorId : rest["aria-describedby"]}
          className={VALUE}
        />
      </div>
      <p id={error ? errorId : undefined} className="min-h-4 text-[12px] leading-4 text-error-text">
        {error ?? ""}
      </p>
    </div>
  );
}

export type AuthSelectOption = {
  value: string;
  label: string;
  category?: string;
};

export type AuthSelectProps = {
  label: ReactNode;
  id?: string;
  className?: string;
  options: (string | AuthSelectOption)[];
  value?: string;
  onChange?: (e: { target: { value: string; name?: string } }) => void;
  placeholder?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  error?: string;
};

/** Searchable dropdown for auth forms with generous 16px left padding, search filter, and categorized groups. */
export function AuthSelectField({
  label,
  className,
  id,
  options,
  value,
  onChange,
  placeholder,
  required,
  name,
  disabled,
  error,
}: AuthSelectProps) {
  const { t } = useTranslation();
  const effectivePlaceholder = placeholder ?? t("g1.select.placeholder");
  const autoId = useId();
  const inputId = id ?? `auth-select-${autoId}`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);

  const normalizedOptions: AuthSelectOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt,
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (open) {
      searchInputRef.current?.focus();
    }
  }, [open]);

  // Filter options based on query
  const filtered = query.trim()
    ? normalizedOptions.filter(
        (opt) =>
          opt.label.toLowerCase().includes(query.toLowerCase()) ||
          (opt.category && opt.category.toLowerCase().includes(query.toLowerCase())),
      )
    : normalizedOptions;

  const grouped = new Map<string, AuthSelectOption[]>();
  for (const option of filtered) {
    const category = query.trim() ? "" : option.category ?? "";
    const group = grouped.get(category);
    if (group) group.push(option);
    else grouped.set(category, [option]);
  }
  const listboxId = inputId + "-options";
  const labelId = inputId + "-label";
  const valueId = inputId + "-value";

  function close(restoreFocus: boolean) {
    setOpen(false);
    setQuery("");
    if (restoreFocus) triggerRef.current?.focus();
  }

  function handleSelect(val: string) {
    onChange?.({ target: { value: val, name: name || inputId } });
    close(true);
  }

  return (
    <div
      ref={containerRef}
      className={cx("relative flex w-full min-w-0 flex-col gap-1.5", className)}
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget)) close(false);
      }}
      onKeyDown={(event) => {
        if (!open) return;
        if (event.key === "Escape") {
          event.preventDefault();
          close(true);
          return;
        }
        if (event.key === "Enter" && event.target === searchInputRef.current) {
          event.preventDefault();
          listboxRef.current?.querySelector<HTMLButtonElement>('[role="option"]')?.focus();
          return;
        }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
        if ((event.key === "Home" || event.key === "End") && event.target === searchInputRef.current) return;
        const options = Array.from(listboxRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []);
        if (!options.length) return;
        event.preventDefault();
        const index = options.findIndex((option) => option === event.target);
        const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1
          : event.key === "ArrowDown" ? (index + 1) % options.length
            : (index > 0 ? index - 1 : options.length - 1);
        options[next].focus();
      }}
    >
      <label id={labelId} htmlFor={inputId} className="self-start text-[14px] leading-5 font-normal text-ink">
        {label}
      </label>
      <input type="hidden" name={name || inputId} value={value || ""} />
      <button
        ref={triggerRef}
        type="button"
        id={inputId}
        disabled={disabled}
        onClick={() => open ? close(false) : setOpen(true)}
        onKeyDown={(event) => {
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={cx(
          CONTROL,
          "min-h-11 cursor-pointer justify-between text-left",
          open && "border-accent shadow-eb-focus",
          error && "border-error",
          disabled && "cursor-not-allowed opacity-60",
        )}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-labelledby={labelId + " " + valueId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? inputId + "-error" : undefined}
      >
        <span id={valueId} className={cx("min-w-0 flex-1 truncate text-[15px] leading-[22px]", selectedOption ? "text-ink" : "text-ink-muted")}>
          {selectedOption?.label ?? effectivePlaceholder}
        </span>
        <ChevronDown size={16} className={cx("shrink-0 text-ink-secondary", open && "rotate-180")} aria-hidden="true" />
      </button>
      {required && <span className="sr-only">{t("g1.select.required")}</span>}
      <p id={error ? inputId + "-error" : undefined} className="min-h-4 text-[12px] leading-4 text-error-text">
        {error ?? ""}
      </p>

      {open && (
        <div className="absolute left-0 top-[calc(100%-10px)] z-50 flex w-full flex-col overflow-hidden rounded-eb-lg bg-surface shadow-eb-card">
          <div className="flex items-center gap-2.5 border-b border-line bg-canvas px-3.5 py-2 focus-within:shadow-eb-focus">
            <Search size={14} className="shrink-0 text-ink-muted" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t("g1.select.searchPlaceholder")}
              placeholder={t("g1.select.searchPlaceholder")}
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
            />
          </div>
          <div ref={listboxRef} id={listboxId} role="listbox" aria-labelledby={labelId} aria-required={required} className="max-h-[280px] overflow-y-auto py-1.5 scrollbar-thin">
            {Array.from(grouped).map(([category, items]) => (
              <div key={category} role="group" aria-label={category || undefined}>
                {category && <p className="bg-canvas px-4 py-2 text-xs font-medium text-ink-secondary">{category}</p>}
                {items.map((option) => {
                  const isSelected = option.value === value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      tabIndex={-1}
                      aria-selected={isSelected}
                      onClick={() => handleSelect(option.value)}
                      className={cx(
                        "flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-start text-sm leading-5 text-ink hover:bg-canvas focus:bg-selected",
                        isSelected && "bg-selected font-medium text-link",
                        FOCUS_RING,
                      )}
                    >
                      <span className="flex-1">{option.label}</span>
                      {isSelected && <Check size={15} className="shrink-0 text-link" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          {filtered.length === 0 && (
            <p role="status" className="px-4 py-3 text-center text-sm text-ink-secondary">{t("g1.select.noResults")}</p>
          )}
        </div>
      )}
    </div>
  );
}

/** Same field with the 18px `Icon/eye` (stroke 1.7, #696A70) toggle at the end. */
export function AuthPasswordField({ label, className, id, error, ...rest }: Omit<AuthInputProps, "type">) {
  const { t } = useTranslation();
  const autoId = useId();
  const inputId = id ?? `auth-${autoId}`;
  const errorId = `${inputId}-error`;
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className={cx("flex w-full min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="self-start text-[14px] leading-5 font-normal text-ink">
        {label}
      </label>
      <div className={cx(CONTROL, error && "border-error")}>
        <input
          {...rest}
          id={inputId}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : rest["aria-invalid"]}
          aria-describedby={error ? errorId : rest["aria-describedby"]}
          className={VALUE}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t("g1.form.hidePassword") : t("g1.form.showPassword")}
          aria-pressed={visible}
          className={cx("flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary hover:text-ink", FOCUS_RING)}
        >
          <Icon aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.7} />
        </button>
      </div>
      <p id={error ? errorId : undefined} className="min-h-4 text-[12px] leading-4 text-error-text">
        {error ?? ""}
      </p>
    </div>
  );
}

/** "Remember me": 18px checkbox (#F3F6FC, 1px #D1D9E8, radius 4), gap 10, label Regular 15/22. */
export function AuthCheckbox({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 select-none">
      <span className="relative flex size-[18px] shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className={cx(
            "peer size-[18px] cursor-pointer appearance-none rounded-[4px] border border-line-strong bg-canvas checked:border-primary checked:bg-primary",
            FOCUS_RING,
          )}
        />
        <Check
          aria-hidden="true"
          size={14}
          absoluteStrokeWidth
          strokeWidth={2}
          className="pointer-events-none absolute top-0.5 left-0.5 hidden text-ink-inverse peer-checked:block"
        />
      </span>
      <span className="text-[15px] leading-[22px] font-normal text-ink">{label}</span>
    </label>
  );
}

/** Primary submit action with specular inner highlight and tactile press feedback. */
export function AuthSubmitButton({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return (
    <div className="flex w-full flex-col pt-2">
      <button
        type="submit"
        disabled={disabled}
        className={cx(
          "flex h-11 w-full cursor-pointer items-center justify-center rounded-eb-md bg-primary text-[15px] leading-[22px] font-medium text-ink-inverse shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_3px_rgb(27_50_83/0.2)] transition-[background-color,box-shadow,transform] duration-150 select-none",
          "hover:bg-primary-hover active:bg-primary-active enabled:active:scale-[0.985] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:bg-primary-disabled disabled:shadow-none",
          FOCUS_RING,
        )}
      >
        {children}
      </button>
    </div>
  );
}

/** "Account switch": Regular 15/22 #696A70 prompt + Medium #2A4E7F link, centred. */
export function AuthAccountSwitch({ prompt, linkLabel, to }: { prompt: ReactNode; linkLabel: ReactNode; to: string }) {
  return (
    <p className="w-full text-center text-[15px] leading-[22px] font-normal whitespace-pre-wrap text-ink-secondary">
      {prompt}
      {"  "}
      <Link to={to} className={cx("rounded-eb-sm font-medium text-link hover:underline", FOCUS_RING)}>
        {linkLabel}
      </Link>
    </p>
  );
}
