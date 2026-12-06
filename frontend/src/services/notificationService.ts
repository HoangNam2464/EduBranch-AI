/**
 * EduBranch AI — Notification Service (Spec 025 / OPT-D #9, E5).
 * Authenticated In-App Bell endpoints scoped strictly to `req.user.id`:
 *   GET   /notifications
 *   PATCH /notifications/:id/read
 *   POST  /notifications/read-all
 */

import apiClient from "@/services/apiClient";
import type { NotificationItem, NotificationListResponse } from "@/types";

type Envelope<T> = { status?: string; data: T };

function unwrap<T>(body: Envelope<T> | T): T {
  if (body && typeof body === "object" && "data" in body && body.data !== undefined) {
    return body.data as T;
  }
  return body as T;
}

function mapNotificationItem(raw: any): NotificationItem {
  return {
    id: String(raw.id),
    caseId: raw.caseId ?? raw.case_id ?? null,
    type: String(raw.type ?? "DEADLINE_REMINDER_24H"),
    title: String(raw.title ?? ""),
    body: String(raw.body ?? ""),
    linkPath: raw.linkPath ?? raw.link_path ?? null,
    readAt: raw.readAt ?? raw.read_at ?? null,
    createdAt: String(raw.createdAt ?? raw.created_at ?? ""),
  };
}

export const notificationService = {
  async getNotifications(): Promise<NotificationListResponse> {
    const res = await apiClient.get<Envelope<NotificationListResponse> | NotificationListResponse>(
      "/notifications",
    );
    const data = unwrap(res.data);
    const rawItems = Array.isArray((data as NotificationListResponse)?.items)
      ? (data as NotificationListResponse).items
      : [];
    return {
      items: rawItems.map(mapNotificationItem),
      unreadCount: Number((data as NotificationListResponse)?.unreadCount ?? 0),
    };
  },

  async markRead(notificationId: string): Promise<{ id: string; readAt: string; unreadCount: number }> {
    const res = await apiClient.patch<
      Envelope<{ id: string; readAt: string; unreadCount: number }> | { id: string; readAt: string; unreadCount: number }
    >(`/notifications/${encodeURIComponent(notificationId)}/read`, {});
    const data = unwrap(res.data);
    return {
      id: String(data.id),
      readAt: String(data.readAt),
      unreadCount: Number(data.unreadCount ?? 0),
    };
  },

  async markAllRead(): Promise<{ markedCount: number; unreadCount: number }> {
    const res = await apiClient.post<
      Envelope<{ markedCount: number; unreadCount: number }> | { markedCount: number; unreadCount: number }
    >("/notifications/read-all", {});
    const data = unwrap(res.data);
    return {
      markedCount: Number(data.markedCount ?? 0),
      unreadCount: Number(data.unreadCount ?? 0),
    };
  },
};
