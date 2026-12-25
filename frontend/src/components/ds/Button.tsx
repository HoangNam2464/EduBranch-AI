import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cx } from "@/components/ds/shared";
import { buttonClassName, type ButtonSize, type ButtonVariant } from "@/components/ds/buttonStyles";

export type { ButtonSize, ButtonVariant };

export interface ButtonContentProps {
  leadingIcon?: LucideIcon;
  trailingIcon?: LucideIcon;
  iconStrokeWidth?: number;
  iconClassName?: string;
  children: ReactNode;
}

export function ButtonContent({ leadingIcon: Leading, trailingIcon: Trailing, iconStrokeWidth = 1.7, iconClassName, children }: ButtonContentProps) {
  const iconClass = cx("shrink-0", iconClassName);
  return (
    <>
      {Leading && <Leading aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={iconStrokeWidth} className={iconClass} />}
      <span>{children}</span>
      {Trailing && <Trailing aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={iconStrokeWidth} className={iconClass} />}
    </>
  );
}

type NativeButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className" | "onClick">;

export interface ButtonProps extends NativeButtonProps, Omit<ButtonContentProps, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  to?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLButtonElement | HTMLAnchorElement>;
}

export function Button({
  variant = "primary",
  size = "md",
  to,
  disabled = false,
  leadingIcon,
  trailingIcon,
  iconStrokeWidth,
  iconClassName,
  children,
  className,
  type = "button",
  onClick,
  ref,
  ...rest
}: ButtonProps) {
  const classes = cx(buttonClassName(variant, size, disabled), className);
  const content = (
    <ButtonContent leadingIcon={leadingIcon} trailingIcon={trailingIcon} iconStrokeWidth={iconStrokeWidth} iconClassName={iconClassName}>
      {children}
    </ButtonContent>
  );

  if (to !== undefined) {
    if (disabled) {
      return (
        <span aria-disabled="true" className={classes}>
          {content}
        </span>
      );
    }
    return (
      <Link
        to={to}
        className={classes}
        onClick={onClick}
        ref={ref as Ref<HTMLAnchorElement>}
        aria-label={rest["aria-label"]}
      >
        {content}
      </Link>
    );
  }

  return (
    <button {...rest} ref={ref as Ref<HTMLButtonElement>} type={type} disabled={disabled} onClick={onClick} className={classes}>
      {content}
    </button>
  );
}
