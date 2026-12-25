import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildRoleNavCommands, supportsInlineQueryFilter } from "@/layouts/shell/CommandSearchModal.helpers";

const keyEcho = (k: string) => k;

describe("CommandSearchModal RBAC & inline query filter rules", () => {
  it("isolates navigation destinations strictly by role without cross-role leakage", () => {
    const adminPaths = buildRoleNavCommands("ADMIN", keyEcho).map((c) => c.to);
    const lecturerPaths = buildRoleNavCommands("LECTURER", keyEcho).map((c) => c.to);
    const studentPaths = buildRoleNavCommands("STUDENT", keyEcho).map((c) => c.to);

    assert.ok(adminPaths.every((p) => p.startsWith("/admin")));
    assert.ok(lecturerPaths.every((p) => p.startsWith("/lecturer")));
    assert.ok(studentPaths.every((p) => p.startsWith("/student")));
  });

  it("restricts inline ?q= page filtering exclusively to searchable list/table routes", () => {
    assert.equal(supportsInlineQueryFilter("/admin/courses"), true);
    assert.equal(supportsInlineQueryFilter("/admin/cases"), true);
    assert.equal(supportsInlineQueryFilter("/admin/users"), true);
    assert.equal(supportsInlineQueryFilter("/lecturer/courses"), true);
    assert.equal(supportsInlineQueryFilter("/lecturer/courses/c-123"), true);
    assert.equal(supportsInlineQueryFilter("/lecturer/cases"), true);
    assert.equal(supportsInlineQueryFilter("/lecturer/courses/c-123/cases"), true);
    assert.equal(supportsInlineQueryFilter("/student"), true);
    assert.equal(supportsInlineQueryFilter("/student/courses"), true);

    assert.equal(supportsInlineQueryFilter("/admin/dashboard"), false);
    assert.equal(supportsInlineQueryFilter("/lecturer/dashboard"), false);
    assert.equal(supportsInlineQueryFilter("/lecturer/ai-studio"), false);
    assert.equal(supportsInlineQueryFilter("/lecturer/cases/c-123/review"), false);
    assert.equal(supportsInlineQueryFilter("/student/cases/c-123/branching-play"), false);
  });
});
