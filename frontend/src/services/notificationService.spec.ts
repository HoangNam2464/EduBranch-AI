import { describe, it } from "node:test";
import assert from "node:assert/strict";

const { default: apiClient } = await import("@/services/apiClient");
const { notificationService } = await import("@/services/notificationService");

describe("notificationService (Spec 025 / E5 In-App Bell API)", () => {
  it("getNotifications calls GET /notifications and unwraps items + unreadCount", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async (url: string) => {
        assert.equal(url, "/notifications");
        return {
          data: {
            status: "SUCCESS",
            data: {
              unreadCount: 1,
              items: [
                {
                  id: "notif-1",
                  caseId: "case-1",
                  type: "DEADLINE_REMINDER_24H",
                  title: "Nhắc hạn nộp bài (24 giờ): Tình huống A",
                  body: "Còn dưới 24 giờ tới hạn nộp.",
                  linkPath: "/student/cases/case-1/branching-play",
                  readAt: null,
                  createdAt: "2026-12-06T10:00:00.000Z",
                },
              ],
            },
          },
        };
      }) as any;

      const list = await notificationService.getNotifications();
      assert.equal(list.unreadCount, 1);
      assert.equal(list.items.length, 1);
      assert.equal(list.items[0].id, "notif-1");
      assert.equal(list.items[0].linkPath, "/student/cases/case-1/branching-play");
      assert.equal(list.items[0].readAt, null);
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("markRead & markAllRead call PATCH /notifications/:id/read and POST /notifications/read-all", async () => {
    const originalPatch = apiClient.patch;
    const originalPost = apiClient.post;
    try {
      apiClient.patch = (async (url: string) => {
        assert.equal(url, "/notifications/notif-1/read");
        return {
          data: {
            status: "SUCCESS",
            data: { id: "notif-1", readAt: "2026-12-06T10:05:00.000Z", unreadCount: 0 },
          },
        };
      }) as any;

      apiClient.post = (async (url: string) => {
        assert.equal(url, "/notifications/read-all");
        return {
          data: {
            status: "SUCCESS",
            data: { markedCount: 3, unreadCount: 0 },
          },
        };
      }) as any;

      const one = await notificationService.markRead("notif-1");
      assert.deepEqual(one, {
        id: "notif-1",
        readAt: "2026-12-06T10:05:00.000Z",
        unreadCount: 0,
      });

      const all = await notificationService.markAllRead();
      assert.deepEqual(all, { markedCount: 3, unreadCount: 0 });
    } finally {
      apiClient.patch = originalPatch;
      apiClient.post = originalPost;
    }
  });
});
