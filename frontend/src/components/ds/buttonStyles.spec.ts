import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  buttonClassName,
  publicButtonClassName,
  type ButtonSize,
  type ButtonVariant,
  type PublicButtonSize,
  type PublicButtonVariant,
} from "@/components/ds/buttonStyles";
import { OptionCard } from "@/components/ds/OptionCard";
import { cleanOptionContent, optionLetterAt, resolveNodeOptionLetter } from "@/components/ds/OptionCard.helpers";
import { NoticeBanner } from "@/components/ds/StatusPill";
import { PublicNav } from "@/components/ds/PublicNav";
import { toAttemptDetail } from "@/services/mappers/branchingAttempt";
import { toCaseOption } from "@/services/mappers/case";
import { MemoryRouter } from "react-router-dom";
import "@/lib/i18n";

describe("buttonStyles pressed states (T001 / AC-B1)", () => {
  const variants: ButtonVariant[] = ["primary", "secondary", "ghost", "danger"];
  const sizes: ButtonSize[] = ["sm", "md"];

  it("ensures every enabled variant contains an active: class", () => {
    for (const variant of variants) {
      for (const size of sizes) {
        const cls = buttonClassName(variant, size, false);
        assert.match(
          cls,
          /\bactive:\S+/,
          `Expected enabled button variant "${variant}" (${size}) to contain an active: class, got: "${cls}"`,
        );
      }
    }
  });

  it("ensures disabled variants do not contain an active: class", () => {
    for (const variant of variants) {
      for (const size of sizes) {
        const cls = buttonClassName(variant, size, true);
        assert.doesNotMatch(
          cls,
          /\bactive:\S+/,
          `Expected disabled button variant "${variant}" (${size}) to not contain any active: class, got: "${cls}"`,
        );
      }
    }
  });

  it("ensures publicButtonClassName variants contain active: classes", () => {
    const publicVariants: PublicButtonVariant[] = ["primary", "secondary", "tonal", "danger", "ghost"];
    const publicSizes: PublicButtonSize[] = ["sm", "md"];
    for (const variant of publicVariants) {
      for (const size of publicSizes) {
        const cls = publicButtonClassName(variant, size);
        assert.match(
          cls,
          /\bactive:\S+/,
          `Expected public button variant "${variant}" (${size}) to contain an active: class, got: "${cls}"`,
        );
      }
    }
  });

  it("ensures the pressed state differs from the hover state (pressed must be visible while hovered)", () => {
    const utility = (cls: string, prefix: string) => cls.split(/\s+/).find((c) => c.startsWith(prefix))?.slice(prefix.length);
    const cases: Array<[string, string]> = [
      ...variants.map((v) => [`app ${v}`, buttonClassName(v, "md", false)] as [string, string]),
      ...(["primary", "secondary", "tonal", "danger", "ghost"] as PublicButtonVariant[]).map(
        (v) => [`public ${v}`, publicButtonClassName(v, "md")] as [string, string],
      ),
    ];
    for (const [name, cls] of cases) {
      const hover = utility(cls, "hover:");
      const active = utility(cls, "active:");
      assert.ok(active, `${name}: missing active: class`);
      assert.notEqual(active, hover, `${name}: active:${active} repeats hover:${hover}, so pressing looks the same as hovering`);
    }
  });
});

describe("OptionCard & NoticeBanner visual standardization", () => {
  it("maps option indices to A, B, C, D and strips duplicated prefixes or leading dashes", () => {
    assert.equal(optionLetterAt(0), "A");
    assert.equal(optionLetterAt(1), "B");
    assert.equal(optionLetterAt(2), "C");
    assert.equal(optionLetterAt(3), "D");
    assert.equal(cleanOptionContent("A. Cô lập phân đoạn mạng", "A"), "Cô lập phân đoạn mạng");
    assert.equal(cleanOptionContent("Phương án B: Kích hoạt nguồn cung kép", "B"), "Kích hoạt nguồn cung kép");
    assert.equal(cleanOptionContent("— Chờ nhà cung cấp khôi phục", "C"), "Chờ nhà cung cấp khôi phục");
    assert.equal(cleanOptionContent("B. Phương án dồn lên vị trí A", "A"), "Phương án dồn lên vị trí A");
    assert.equal(cleanOptionContent("C) Lựa chọn xem lại không truyền nhãn"), "Lựa chọn xem lại không truyền nhãn");
    const sampleOpts = [
      { id: "opt-1", text: "Cô lập phân đoạn mạng" },
      { id: "opt-2", text: "Kích hoạt nguồn cung kép" },
    ];
    assert.equal(resolveNodeOptionLetter(sampleOpts, "opt-2", "Kích hoạt nguồn cung kép"), "B");
    assert.equal(resolveNodeOptionLetter(undefined, null, "Phương án C: Tạm dừng khuyến mãi"), "C");
  });

  it("renders OptionCard selected/confirmed states with primary brand color and zero red/green right-wrong styling", () => {
    const html = renderToStaticMarkup(
      createElement(OptionCard, { optionKey: "B", selected: true }, "Kích hoạt đàm phán nguồn cung kép"),
    );
    assert.match(html, /bg-primary text-ink-inverse/);
    assert.match(html, /border-primary bg-selected/);
    assert.doesNotMatch(html, /emerald|green|error|danger/);
  });

  it("extracts 'Lưu ý quan trọng:' prefix into high-contrast red NoticeBanner title", () => {
    const html = renderToStaticMarkup(
      createElement(NoticeBanner, { tone: "important" }, "Lưu ý quan trọng: Thao tác này không thể hoàn tác."),
    );
    assert.match(html, /border-error-border bg-error-bg\/75/);
    assert.match(html, />Lưu ý quan trọng<\/p>/);
    assert.match(html, />Thao tác này không thể hoàn tác\.<\/div>/);
  });

  it("keeps landing login and registration actions alongside both language choices", () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(PublicNav, {
          brandName: "EduBranch AI",
          links: [{ label: "Cách hoạt động", to: "#cach-hoat-dong" }],
          secondaryAction: { label: "Đăng nhập", to: "/login" },
          primaryAction: { label: "Đăng ký", to: "/register" },
        }),
      ),
    );
    assert.match(html, />VI</);
    assert.match(html, />EN</);
    assert.match(html, /aria-pressed="true"/);
    assert.match(html, /href="\/login"/);
    assert.match(html, /href="\/register"/);
    assert.match(html, /min-w-slot-action-secondary/);
    assert.match(html, /min-w-slot-action-secondary-sm/);
    assert.match(html, /min-w-slot-action-primary/);
    assert.match(html, /min-w-slot-action-primary-sm/);
    assert.match(html, /@min-\[1024px\]:flex/);
  });

  it("maps selectedOptionIndex in toAttemptDetail for Journey Review OptionCard key letters", () => {
    const mapped = toAttemptDetail({
      id: "att-1",
      caseId: "case-1",
      caseTitle: "Tình huống chuỗi cung ứng",
      caseDescription: null,
      attemptNumber: 1,
      currentNodeId: null,
      outcomeNodeId: "node-3",
      outcomeNode: { id: "node-3", situation: "Kết thúc", node_index: 2 },
      isCompleted: true,
      reflectionText: null,
      reflectionStatus: "NOT_STARTED",
      reflectionSubmittedAt: null,
      startedAt: "2026-12-08T10:00:00Z",
      completedAt: "2026-12-08T10:05:00Z",
      currentNode: null,
      steps: [
        {
          nodeId: "node-1",
          situation: "Gián đoạn nguồn cung",
          selectedOptionId: "opt-b",
          selectedOptionText: "Đề xuất hợp đồng quyền chọn sản lượng",
          selectedOptionIndex: 1,
          consequence: "Giữ được 70% công suất",
          reasoningId: "res-1",
          reasoningText: "Cân bằng rủi ro và chi phí",
          submittedAt: "2026-12-08T10:02:00Z",
          otherOptions: [{ id: "opt-a", text: "Chờ nhà cung cấp chính" }],
        },
        {
          nodeId: "node-hist",
          situation: "Bước lịch sử chưa lưu thứ tự",
          selectedOptionId: "opt-legacy",
          selectedOptionText: "Chờ nhà cung cấp chính khôi phục điện lưới",
          selectedOptionIndex: null,
          consequence: "Hệ quả lịch sử",
          reasoningId: "res-2",
          reasoningText: null,
          submittedAt: "2026-12-08T10:03:00Z",
          otherOptions: [],
        },
      ],
    });
    assert.equal(mapped.steps[0]?.selectedOptionIndex, 1);
    assert.equal(optionLetterAt(mapped.steps[0]!.selectedOptionIndex!), "B");
    assert.equal(mapped.steps[1]?.selectedOptionIndex, undefined);

    assert.equal(
      toCaseOption({
        id: "o1",
        node_id: "n1",
        option_text: "Phương án",
        consequence: "Hệ quả",
        option_index: 2,
        next_node_id: null,
      }).optionIndex,
      2,
    );
    assert.equal(
      toCaseOption({
        id: "o2",
        node_id: "n1",
        option_text: "Phương án lịch sử",
        consequence: "Hệ quả",
        option_index: null,
        next_node_id: null,
      }).optionIndex,
      undefined,
    );
  });
});
