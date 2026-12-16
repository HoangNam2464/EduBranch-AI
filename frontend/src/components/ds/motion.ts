import { createElement, Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";

export const SPRING_PILL = {
  type: "spring",
  stiffness: 520,
  damping: 38,
  mass: 0.8,
} as const;

export const SPRING_OVERLAY = {
  type: "spring",
  stiffness: 480,
  damping: 36,
  mass: 0.9,
} as const;

export const SPRING_TOAST = {
  type: "spring",
  stiffness: 440,
  damping: 32,
  mass: 0.85,
} as const;

export const SPRING_TOOLTIP = {
  type: "spring",
  stiffness: 600,
  damping: 40,
  mass: 0.7,
} as const;

export const TWEEN_DATA = {
  duration: 0.42,
  ease: [0.22, 1, 0.36, 1],
} as const;

export const TWEEN_REVEAL = {
  duration: 0.24,
  ease: [0.22, 1, 0.36, 1],
} as const;

export const TAP_TACTILE = {
  scale: 0.985,
} as const;

export interface ParsedNumericMetric {
  target: number;
  decimals: number;
  prefix: string;
  suffix: string;
  grouped: boolean;
}

export function parseNumericMetric(raw: ReactNode): ParsedNumericMetric | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return {
      target: raw,
      decimals: Number.isInteger(raw) ? 0 : 1,
      prefix: "",
      suffix: "",
      grouped: false,
    };
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    const match = /^([+-]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(%?)$/.exec(trimmed);
    if (!match) return null;
    const [, sign, intPart, fracPart, suffix] = match;
    const grouped = intPart.includes(",");
    // Avoid misparsing vi-VN dot-thousands strings like "1.050" (3 digits after dot without comma grouping).
    if (fracPart && !grouped && fracPart.length === 3 && !suffix) {
      return null;
    }
    const numeric = Number(`${sign}${intPart.replace(/,/g, "")}${fracPart ? `.${fracPart}` : ""}`);
    if (!Number.isFinite(numeric)) return null;
    return {
      target: numeric,
      decimals: fracPart ? fracPart.length : 0,
      prefix: "",
      suffix,
      grouped,
    };
  }
  return null;
}

export function formatNumericMetric(current: number, spec: ParsedNumericMetric): string | number {
  const rounded =
    spec.decimals > 0 ? Number(current.toFixed(spec.decimals)) : Math.round(current);
  if (!spec.grouped && !spec.prefix && !spec.suffix && spec.decimals === 0) {
    return rounded;
  }
  const formatted = spec.grouped
    ? rounded.toLocaleString("en-US", {
        minimumFractionDigits: spec.decimals,
        maximumFractionDigits: spec.decimals,
      })
    : spec.decimals > 0
      ? rounded.toFixed(spec.decimals)
      : String(rounded);
  return `${spec.prefix}${formatted}${spec.suffix}`;
}

export function AnimatedCount({
  value,
  durationMs = 420,
}: {
  value: ReactNode;
  durationMs?: number;
}) {
  const reduced = useReducedMotion() ?? false;
  const [frame, setFrame] = useState<{ target: ReactNode; text: ReactNode } | null>(null);
  const previousTargetRef = useRef<number | null>(null);

  useEffect(() => {
    const parsed = parseNumericMetric(value);
    if (!parsed || reduced || parsed.target === 0) {
      previousTargetRef.current = parsed ? parsed.target : null;
      return;
    }

    const startValue = previousTargetRef.current ?? 0;
    const endValue = parsed.target;
    previousTargetRef.current = endValue;

    if (startValue === endValue) {
      return;
    }

    let rafId = 0;
    const startedAt = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const interpolated = startValue + (endValue - startValue) * eased;
      if (progress < 1) {
        setFrame({ target: value, text: formatNumericMetric(interpolated, parsed) });
        rafId = window.requestAnimationFrame(step);
      } else {
        setFrame(null);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, reduced, durationMs]);

  return createElement(Fragment, null, !reduced && frame && frame.target === value ? frame.text : value);
}
