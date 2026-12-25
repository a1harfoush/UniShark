// /frontend/src/lib/hooks/useSettings.ts
import { useAuth } from "@clerk/nextjs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

// This should match the Pydantic model in the backend
export type UserSettings = {
  dulms_username?: string;
  dulms_password?: string;
  fcb_api_key?: string;
  nopecha_api_key?: string;
  discord_webhook?: string;
  is_automation_active?: boolean;
  scraping_suspended?: boolean;
  check_interval_hours?: number;
  deadline_notifications?: boolean;
  notify_via_email?: boolean;
  notify_via_telegram?: boolean;
  telegram_chat_id?: string;
  deadline_reminder_hours?: number;
  notification_personality?: string;
};

export function useSettings() {
  const queryClient = useQueryClient();
  const { getToken, userId } = useAuth();

  const { data: settings, isLoading, isError } = useQuery<UserSettings>({
    queryKey: ["settings", userId],
    queryFn: async () => {
      if (!userId) throw new Error("User not authenticated");
      const token = await getToken();
      const response = await fetch("/api/settings", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch settings: ${errorText}`);
      }
      return response.json();
    },
    enabled: !!userId,
  });

  const {
    mutate: updateSettings,
    mutateAsync: updateSettingsAsync,
    isPending: isUpdating,
  } = useMutation({
    mutationFn: async (newSettings: UserSettings) => {
      const token = await getToken();
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newSettings),
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to save settings: ${errorText}`);
      }
      return response.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", userId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboardData", userId] });
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  async function resetSuspension() {
    const token = await getToken();
    const response = await fetch("/api/errors/reset-suspension", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new Error(response.status === 429
        ? "Please wait before resetting suspension again."
        : "Could not reset suspension. Your settings were saved.");
    }
    await queryClient.invalidateQueries({ queryKey: ["settings", userId] });
  }

  return { settings, isLoading, isError, updateSettings, updateSettingsAsync, isUpdating, resetSuspension };
}
