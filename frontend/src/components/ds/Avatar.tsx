import { cx } from "@/components/ds/shared";

export type AvatarSize = "sm" | "md";

const SIZES: Record<AvatarSize, string> = {
  sm: "size-8 text-[12px] leading-4",
  md: "size-10 text-[14px] leading-5",
};

export interface AvatarProps {
  initials: string;
  size?: AvatarSize;
  label?: string;
  className?: string;
}

export function Avatar({ initials, size = "md", label, className }: AvatarProps) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx(
        "inline-flex shrink-0 select-none items-center justify-center rounded-eb-md bg-selected font-medium text-link",
        SIZES[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
