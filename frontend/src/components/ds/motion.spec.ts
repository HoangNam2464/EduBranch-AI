import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatNumericMetric, parseNumericMetric } from "@/components/ds/motion";

describe("motion numeric metric parsing & formatting", () => {
  it("parses plain numbers, grouped US integers, and percentage strings accurately", () => {
    const plain = parseNumericMetric(19);
    assert.ok(plain);
    assert.equal(plain.target, 19);
    assert.equal(plain.decimals, 0);
    assert.equal(formatNumericMetric(18.7, plain), 19);

    const grouped = parseNumericMetric("1,234");
    assert.ok(grouped);
    assert.equal(grouped.target, 1234);
    assert.equal(grouped.grouped, true);
    assert.equal(formatNumericMetric(1234, grouped), "1,234");

    const pct = parseNumericMetric("85.5%");
    assert.ok(pct);
    assert.equal(pct.target, 85.5);
    assert.equal(pct.decimals, 1);
    assert.equal(pct.suffix, "%");
    assert.equal(formatNumericMetric(85.5, pct), "85.5%");
  });

  it("returns null for non-numeric placeholders and ambiguous vi-VN dot-thousands strings", () => {
    assert.equal(parseNumericMetric("—"), null);
    assert.equal(parseNumericMetric("Chưa có"), null);
    assert.equal(parseNumericMetric(null), null);
    assert.equal(parseNumericMetric("1.050"), null);
  });
});
