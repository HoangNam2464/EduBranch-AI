import { describe, it } from "node:test";
import assert from "node:assert/strict";
import i18next from "i18next";
import vi from "@/locales/vi.json";
import en from "@/locales/en.json";
import { AUDIT_EVENT_TYPES, LOGIN_FAILURE_REASONS, eventLabel, eventMetaLabel } from "@/pages/admin/adminLogLabels";
import { ADMIN_LOG_EVENT_GROUPS } from "@/services/adminService";

const i18n = i18next.createInstance();
await i18n.init({ lng: "vi", resources: { vi: { translation: vi }, en: { translation: en } }, interpolation: { escapeValue: false } });
const tVi = i18n.getFixedT("vi");
const tEn = i18n.getFixedT("en");

describe("10.9 event labels (VI/EN)", () => {
  it("every audit event type has a VI and an EN label, never the raw code", () => {
    for (const code of AUDIT_EVENT_TYPES) {
      for (const t of [tVi, tEn]) {
        const label = eventLabel(t, code);
        assert.ok(label && label !== code && !label.startsWith("g6."), `${code} → ${label}`);
      }
    }
    assert.equal(eventLabel(tVi, "LOGIN_FAILED"), "Đăng nhập thất bại");
    assert.equal(eventLabel(tEn, "LOGIN_FAILED"), "Sign-in failed");
  });

  it("shows an unknown future code as sent instead of hiding it", () => {
    assert.equal(eventLabel(tVi, "SUBMISSION_CREATED"), "SUBMISSION_CREATED");
  });

  it("translates login failure reasons and case status changes, keeps names as typed", () => {
    for (const reason of LOGIN_FAILURE_REASONS) {
      assert.notEqual(eventMetaLabel(tVi, reason), reason);
      assert.notEqual(eventMetaLabel(tEn, reason), reason);
    }
    assert.equal(eventMetaLabel(tVi, "UNKNOWN_ACCOUNT"), "Tài khoản không tồn tại");
    assert.equal(eventMetaLabel(tEn, "Ca A · DRAFT → REVIEWED"), `Ca A · ${en.g3.status.DRAFT} → ${en.g3.status.REVIEWED}`);
    assert.equal(eventMetaLabel(tVi, "DRAFT → PUBLISHED"), "Bản nháp → Đã xuất bản");
    // USER_ROLE_CHANGED meta as describeEventMeta joins it: from → to first, then targetName.
    assert.equal(eventMetaLabel(tVi, "STUDENT → LECTURER · Student S"), "Sinh viên → Giảng viên · Student S");
    assert.equal(eventMetaLabel(tEn, "Student S · LECTURER → ADMIN"), "Student S · Lecturer → Administrator");
    assert.equal(eventMetaLabel(tVi, "DRAFT → LECTURER"), "DRAFT → LECTURER", "mixed kinds are not a known change");
    assert.equal(eventMetaLabel(tVi, "Ca A · 12.3s"), "Ca A · 12.3s");
    assert.ok(!eventMetaLabel(tVi, "HTTP_504 · 30.0s").includes("HTTP_504"));
    assert.ok(!eventMetaLabel(tVi, "HTTP_408 · 45.0s").includes("HTTP_408"));
    assert.ok(!eventMetaLabel(tVi, "HTTP_502 · 3.1s").includes("HTTP_502"));
    assert.ok(!eventMetaLabel(tVi, "HTTP_422 · 1.2s").includes("HTTP_422"));
    assert.ok(!eventMetaLabel(tVi, "HTTP_400 · 0.8s").includes("HTTP_400"));
    assert.equal(
      eventMetaLabel(tVi, "CS402 · AI Service error (500) · Internal ingestion error"),
      `CS402 · ${vi.g2.materials.statusFailed}`,
    );
    assert.equal(
      eventMetaLabel(tVi, 'AI Service error (500): {"detail":"Internal ingestion error"}'),
      vi.g2.materials.statusFailed,
    );
    assert.equal(
      eventMetaLabel(tVi, "AI Service error (502): Bad Gateway"),
      vi.g2.materials.statusFailed,
    );
    assert.equal(eventMetaLabel(tVi, "AI ingestion failed"), vi.g2.materials.statusFailed);
    assert.equal(eventMetaLabel(tVi, "DRAFT"), "DRAFT", "a lone status word may be a typed name; only A → B is a status change");
    assert.equal(eventMetaLabel(tVi, undefined), "");
  });

  it("each filter group only uses audit event types the API accepts", () => {
    for (const types of Object.values(ADMIN_LOG_EVENT_GROUPS)) {
      for (const type of types) assert.ok((AUDIT_EVENT_TYPES as readonly string[]).includes(type), type);
    }
    assert.deepEqual([...ADMIN_LOG_EVENT_GROUPS.login], ["LOGIN_SUCCEEDED", "LOGIN_FAILED"]);
    assert.ok(!("submission" in ADMIN_LOG_EVENT_GROUPS), "no submission group while the API has no such event");
  });

  it("case cards count nodes with the right plural in EN (no '1 nodes')", () => {
    assert.equal(tEn("g3.list.nodes", { count: 1 }), "1 node");
    assert.equal(tEn("g3.list.nodes", { count: 3 }), "3 nodes");
    assert.equal(tVi("g3.list.nodes", { count: 1 }), "1 nút");
    assert.equal(tVi("g3.list.nodes", { count: 3 }), "3 nút");
  });

  it("sanitizes raw JSON error blobs and intersects event groups with outcome status filters without sending invalid query params", async () => {
    const {
      matchesAdminLogOutcome,
      resolveAdminLogEventTypes,
      sanitizeLogText,
    } = await import("@/pages/admin/adminLogLabels");

    assert.equal(sanitizeLogText('{"detail":"Invalid PDF header"}'), "Invalid PDF header");
    assert.equal(
      sanitizeLogText('HTTP_502 · {"detail":{"code":"INSUFFICIENT_CONTEXT","message":"Not enough chunks"}}'),
      "HTTP_502 · INSUFFICIENT_CONTEXT · Not enough chunks",
    );
    assert.equal(eventMetaLabel(tVi, 'Ca A · {"detail":"Upstream timeout"}'), "Ca A · Upstream timeout");

    assert.deepEqual(resolveAdminLogEventTypes("ALL", "ALL"), {
      skipFetch: false,
      eventTypes: undefined,
    });
    assert.deepEqual(resolveAdminLogEventTypes("login", "ERROR"), {
      skipFetch: false,
      eventTypes: ["LOGIN_FAILED"],
    });
    assert.deepEqual(resolveAdminLogEventTypes("aiGen", "SUCCESS"), {
      skipFetch: false,
      eventTypes: ["CASE_GENERATED"],
    });
    assert.deepEqual(resolveAdminLogEventTypes("material", "ERROR"), {
      skipFetch: true,
      eventTypes: [],
    });
    assert.equal(matchesAdminLogOutcome("ERROR", "ERROR"), true);
    assert.equal(matchesAdminLogOutcome("SUCCESS", "ERROR"), false);
  });
});
