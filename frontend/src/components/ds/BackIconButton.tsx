import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import { cx, FOCUS_RING } from "@/components/ds/shared";

export interface BackIconButtonProps {
  label: string;
  to?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  icon?: "arrow" | "chevron";
  className?: string;
}

export function BackIconButton({ label, to, onClick, icon = "arrow", className }: BackIconButtonProps) {
  const classes = cx(
    "inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-eb-md bg-transparent hover:bg-canvas",
    FOCUS_RING,
    className,
  );
  const glyph =
    icon === "chevron" ? (
      <ChevronLeft aria-hidden="true" size={20} absoluteStrokeWidth strokeWidth={1.143} className="text-ink" />
    ) : (
      <ArrowLeft aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.943} className="text-back-icon" />
    );

  if (to !== undefined) {
    return (
      <Link to={to} aria-label={label} title={label} onClick={onClick} className={classes}>
        {glyph}
      </Link>
    );
  }
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={classes}>
      {glyph}
    </button>
  );
}
