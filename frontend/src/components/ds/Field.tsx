import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type TextareaHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { cx } from "@/components/ds/shared";

type FieldBaseProps = {
  label?: ReactNode;
  helper?: ReactNode;
  error?: ReactNode;
  leadingIcon?: LucideIcon;
  iconStrokeWidth?: number;
  className?: string;
};

export type InputFieldProps = FieldBaseProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "size"> & {
    multiline?: false;
    ref?: Ref<HTMLInputElement>;
  };

export type TextareaFieldProps = FieldBaseProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> & {
    multiline: true;
    ref?: Ref<HTMLTextAreaElement>;
  };

export type FieldProps = InputFieldProps | TextareaFieldProps;

const CONTROL =
  "flex w-full gap-2 rounded-eb-md border px-3 transition-[box-shadow,border-color]";

const VALUE =
  "min-w-0 flex-1 appearance-none bg-transparent p-0 text-[14px] leading-5 outline-none placeholder:text-ink-secondary disabled:cursor-not-allowed";

export function Field(props: FieldProps) {
  const autoId = useId();
  const { label, helper, error, leadingIcon: Icon, iconStrokeWidth = 1.7, className, id, disabled } = props;
  const inputId = id ?? `field-${autoId}`;
  const helperId = `${inputId}-helper`;
  const hasError = Boolean(error);
  const below = hasError ? error : helper;

  const controlState = disabled
    ? "border-line-soft bg-canvas text-ink-muted"
    : hasError
      ? "border-error bg-surface text-ink focus-within:shadow-eb-focus"
      : "border-line-strong bg-surface text-ink focus-within:border-accent focus-within:shadow-[inset_0_0_0_0.5px_var(--color-accent),var(--shadow-eb-focus)]";

  const describedBy = below ? helperId : undefined;
  const icon = Icon ? (
    <Icon aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={iconStrokeWidth} className="shrink-0 text-ink-secondary" />
  ) : null;

  let control: ReactNode;
  if (props.multiline) {
    const { label: _l, helper: _h, error: _e, leadingIcon: _i, iconStrokeWidth: _s, className: _c, multiline: _m, ref, ...rest } = props;
    control = (
      <div className={cx(CONTROL, "h-[120px] items-start pt-3", controlState)}>
        {icon && <span className="flex h-5 items-center">{icon}</span>}
        <textarea
          {...rest}
          ref={ref}
          id={inputId}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          className={cx(VALUE, "h-full resize-none self-stretch pb-3")}
        />
      </div>
    );
  } else {
    const { label: _l, helper: _h, error: _e, leadingIcon: _i, iconStrokeWidth: _s, className: _c, multiline: _m, ref, ...rest } = props;
    control = (
      <div className={cx(CONTROL, "h-10 items-center", controlState)}>
        {icon}
        <input
          {...rest}
          ref={ref}
          id={inputId}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          className={cx(VALUE, "h-5")}
        />
      </div>
    );
  }

  return (
    <div className={cx("flex w-full flex-col gap-2", className)}>
      {label && (
        <label htmlFor={inputId} className={cx("self-start text-[14px] leading-5 font-normal", disabled ? "text-ink-muted" : "text-ink")}>
          {label}
        </label>
      )}
      {control}
      <p id={helperId} className={cx("min-h-4 text-[12px] leading-4 font-normal", hasError ? "text-error" : "text-ink-secondary")}>
        {below}
      </p>
    </div>
  );
}
