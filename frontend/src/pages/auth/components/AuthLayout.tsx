import { useId, useState, useEffect, useRef, type InputHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Check, ChevronDown, Eye, EyeOff, Search } from "lucide-react";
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
const SHOWCASE_GRADIENT = "bg-[linear-gradient(108deg,#274876_0%,#1969B5_48%,#138FD8_95%)]";

export function AuthSplitLayout({
  showcaseImage,
  topAligned = false,
  compactShowcase = false,
  showFormBrand = false,
  children,
}: {
  showcaseImage: string;
  topAligned?: boolean;
  compactShowcase?: boolean;
  showFormBrand?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div
      className={cx(
        "flex min-h-screen w-full justify-center bg-surface px-4 sm:px-6 lg:px-8",
        showFormBrand && "xl:items-center xl:py-5 xl:px-5",
        topAligned
          ? "items-start pt-6 pb-8 lg:pt-[max(20px,calc(50vh-360px))] lg:pb-8"
          : "items-center py-4 lg:py-4",
      )}
    >
      <div
        className={cx(
          "mx-auto flex w-full max-w-7xl justify-center gap-8 lg:gap-10 xl:gap-16",
          showFormBrand && "xl:max-w-[1400px] xl:justify-start xl:gap-[84px]",
          topAligned ? "items-start" : "items-center",
        )}
      >
        <aside
          className={cx(
            "relative hidden w-[420px] shrink-0 flex-col items-center overflow-hidden rounded-eb-xl p-6 shadow-eb-card lg:flex",
            !showFormBrand && "xl:w-[540px] 2xl:w-[600px]",
            showFormBrand && "xl:w-[min(690px,50vw)] xl:h-[clamp(720px,calc(100dvh-40px),984px)] xl:pt-12",
            compactShowcase
              ? "justify-center gap-6 bg-gradient-to-br from-landing-band to-surface-soft text-ink"
              : cx("h-[680px] justify-between text-ink-inverse", !showFormBrand && "xl:h-[720px]", SHOWCASE_GRADIENT),
          )}
        >
          {/* Top text block: logo + title + subtitle */}
          <div className="flex flex-col items-center pt-3 text-center">
            <Link
              to={PATHS.HOME}
              title={`${t("g1.brand")}: ${t("common.backHome")}`}
              className={cx("flex items-center gap-2 transition-transform hover:scale-[1.02] focus:outline-none", FOCUS_RING)}
            >
              <LogoMark size={26} />
              <span className="text-[20px] leading-7 font-normal">{t("g1.brand")}</span>
            </Link>
            <h2 className="mt-5 max-w-[460px] text-center text-[22px] leading-8 font-medium sm:text-[24px] sm:leading-9">
              {t("g1.showcase.title")}
            </h2>
            <p className={cx("mt-2 max-w-[440px] text-center text-[13px] leading-5 font-normal sm:text-[14px] sm:leading-6 lg:max-xl:text-balance", compactShowcase ? "text-ink-secondary" : "text-ink-inverse")}>
              {t("g1.showcase.subtitle")}
            </p>
          </div>

          {/* Full device mockups container: scaled to fit completely with all bottom details visible */}
          <div className={cx("relative flex w-full justify-center overflow-hidden", compactShowcase ? "rounded-eb-lg bg-surface/75 p-3" : "mt-4 flex-1 items-end pb-1")}>
            <img
              src={showcaseImage}
              alt=""
              aria-hidden="true"
              className={cx("w-auto max-w-full select-none object-contain object-bottom pointer-events-none drop-shadow-md saturate-[0.94]", compactShowcase ? "max-h-[240px]" : "max-h-[430px] xl:max-h-[460px]", showFormBrand && "xl:max-h-full")}
            />
          </div>
        </aside>
        <main
          className={cx(
            "flex min-w-0 flex-1 flex-col items-center py-1",
            showFormBrand && "xl:max-w-[562px]",
            topAligned ? "justify-start lg:pt-5 xl:pt-[clamp(28px,calc(50dvh-405px),107px)]" : "justify-center",
          )}
        >
          <div className={cx("mb-3 flex w-full max-w-[480px] items-center justify-center", !showFormBrand && "lg:hidden")}>
            <Link
              to={PATHS.HOME}
              title={`${t("g1.brand")}: ${t("common.backHome")}`}
              className={cx(
                "flex items-center gap-2 transition-transform hover:scale-[1.02] focus:outline-none",
                FOCUS_RING,
              )}
            >
              <LogoMark size={26} />
              <span className="text-[20px] leading-7 font-medium text-ink">{t("g1.brand")}</span>
            </Link>
          </div>
          {children}
          <Link
            to={PATHS.HOME}
            className={cx("mt-4 inline-flex items-center gap-2 rounded-eb-sm text-[14px] font-medium text-link hover:underline", FOCUS_RING)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {t("common.backHome")}
          </Link>
        </main>
      </div>
    </div>
  );
}

/** "Form heading": centred title + subtitle. */
export function AuthFormHeading({
  title,
  subtitle,
  subtitleClassName,
}: {
  title: ReactNode;
  subtitle: ReactNode;
  subtitleClassName?: string;
}) {
  return (
    <div className="flex w-full flex-col items-center gap-2 pb-3 text-center sm:pb-4">
      <h1 className="font-display text-[24px] leading-8 font-semibold tracking-[-0.015em] text-ink sm:text-[28px] sm:leading-9">{title}</h1>
      <p
        className={cx(
          "w-full text-[14px] leading-5 font-normal text-ink-secondary sm:text-[15px] sm:leading-6",
          subtitleClassName,
        )}
      >
        {subtitle}
      </p>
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
  "h-[22px] min-w-0 flex-1 appearance-none bg-transparent p-0 text-[15px] leading-[22px] font-normal text-ink outline-none placeholder:text-ink-secondary";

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
        <span id={valueId} className={cx("min-w-0 flex-1 truncate text-[15px] leading-[22px]", selectedOption ? "text-ink" : "text-ink-secondary")}>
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
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-secondary"
            />
          </div>
          <div ref={listboxRef} id={listboxId} role="listbox" aria-labelledby={labelId} aria-required={required} className="max-h-[min(280px,40dvh)] min-w-0 overflow-y-auto overscroll-contain py-1.5 scrollbar-thin">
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

/** "Primary action": padding-top 16; button h44 #2A4E7F radius 8, label Regular 15/22 white. */
export function AuthSubmitButton({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return (
    <div className="flex w-full flex-col pt-2">
      <button
        type="submit"
        disabled={disabled}
        className={cx(
          "flex h-11 w-full cursor-pointer items-center justify-center rounded-eb-md bg-primary text-[15px] leading-[22px] font-medium text-ink-inverse transition-colors",
          "hover:bg-primary-hover active:bg-primary-active disabled:cursor-not-allowed disabled:bg-primary-disabled",
          FOCUS_RING,
        )}
      >
        {children}
      </button>
    </div>
  );
}

/** "Account switch": Regular 15/22 #696A70 prompt + Medium #2A4E7F link, centred. */
export function AuthAccountSwitch({ prompt, linkLabel, to, from }: { prompt: ReactNode; linkLabel: ReactNode; to: string; from?: string | null }) {
  return (
    <p className="w-full text-center text-[15px] leading-[22px] font-normal whitespace-pre-wrap text-ink-secondary">
      {prompt}
      {"  "}
      <Link to={to} state={from ? { from } : undefined} className={cx("rounded-eb-sm font-medium text-link hover:underline", FOCUS_RING)}>
        {linkLabel}
      </Link>
    </p>
  );
}
