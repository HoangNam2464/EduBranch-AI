import apiClient from "@/services/apiClient";
import { toUserProfile, type UserProfile, type UserProfileRow } from "@/services/mappers/user";

type Envelope<T> = { status: string; data: T };

export interface UpdateProfilePayload {
  fullName?: string;
  language?: "vi" | "en";
  studentCode?: string;
  department?: string;
}

export const userService = {
  async getMyProfile(): Promise<UserProfile> {
    const res = await apiClient.get<Envelope<UserProfileRow>>("/users/me");
    return toUserProfile(res.data.data);
  },

  async updateMyProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    const res = await apiClient.patch<Envelope<UserProfileRow>>("/users/me", payload);
    return toUserProfile(res.data.data);
  },
};
