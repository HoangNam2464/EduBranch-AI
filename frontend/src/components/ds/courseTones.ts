export type CourseThumbnailTone = "subtle" | "primary" | "review";

export const THUMBNAIL_TONES: Record<CourseThumbnailTone, { box: string; icon: string }> = {
  subtle: { box: "bg-selected", icon: "text-link" },
  primary: { box: "bg-primary", icon: "text-ink-inverse" },
  review: { box: "bg-mode-review-bg", icon: "text-mode-review-text" },
};
