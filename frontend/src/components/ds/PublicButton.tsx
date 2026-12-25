import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { ButtonContent } from "@/components/ds/Button";
import { cx } from "@/components/ds/shared";
import { publicButtonClassName, type PublicButtonSize, type PublicButtonVariant } from "@/components/ds/buttonStyles";

export type { PublicButtonSize, PublicButtonVariant };

type NativeButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className" | "onClick">;

export interface PublicButtonProps extends NativeButtonProps {
  variant?: PublicButtonVariant;
  size?: PublicButtonSize;
  to?: string;
  icon?: LucideIcon;
  iconStrokeWidth?: number;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLButtonElement | HTMLAnchorElement>;
}

export function PublicButton({
  variant = "primary",
  size = "md",
  to,
  icon,
  iconStrokeWidth,
  children,
  className,
  type = "button",
  onClick,
  ref,
  ...rest
}: PublicButtonProps) {
  const classes = cx(publicButtonClassName(variant, size), className);
  const content = (
    <ButtonContent leadingIcon={icon} iconStrokeWidth={iconStrokeWidth}>
      {children}
    </ButtonContent>
  );
  if (to !== undefined) {
    return (
      <Link to={to} className={classes} onClick={onClick} ref={ref as Ref<HTMLAnchorElement>} aria-label={rest["aria-label"]}>
        {content}
      </Link>
    );
  }
  return (
    <button {...rest} ref={ref as Ref<HTMLButtonElement>} type={type} onClick={onClick} className={classes}>
      {content}
    </button>
  );
}
