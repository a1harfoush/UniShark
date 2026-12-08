import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SettingsForm from "../SettingsForm";
import { useSettings } from "@/lib/hooks/useSettings";

const mockPush = jest.fn();
const mockSave = jest.fn();
const mockFetch = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@clerk/nextjs", () => ({ useAuth: () => ({ getToken: async () => "token" }) }));
jest.mock("@/lib/hooks/useSettings", () => ({ useSettings: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = mockFetch;
  mockFetch.mockResolvedValue({ ok: true, json: async () => ({ task_id: "hunt/1" }) });
  jest.mocked(useSettings).mockReturnValue({
    settings: {
      dulms_username: "student", dulms_password: "********", discord_webhook: "********",
      fcb_api_key: "********", nopecha_api_key: "********",
    },
    updateSettingsAsync: mockSave,
    updateSettings: jest.fn(),
    isLoading: false,
    isUpdating: false,
    isError: false,
  });
});

test("previews Lock-In live and preserves the masked settings and task ID", async () => {
  render(<SettingsForm />);
  fireEvent.click(screen.getByRole("button", { name: /Lock-In/ }));
  expect(screen.getByText(/LOCK-IN BRIEF/)).toBeVisible();
  expect(screen.getByLabelText("DULMS Password")).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: /SAVE_AND_HUNT/ }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/dashboard?hunt=started&taskId=hunt%2F1"));
  expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({
    dulms_password: "********", discord_webhook: "********", fcb_api_key: "********",
    nopecha_api_key: "********", notification_personality: "lock-in",
  }));
});

test("rejects an unrelated webhook URL and allows the saved value to be cleared", async () => {
  render(<SettingsForm />);
  fireEvent.change(screen.getByLabelText("Webhook URL"), { target: { value: "https://example.com/hooks" } });
  fireEvent.click(screen.getByRole("button", { name: /SAVE_AND_HUNT/ }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a Discord webhook URL");
  expect(mockSave).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Clear Webhook URL" }));
  fireEvent.click(screen.getByRole("button", { name: /SAVE_AND_HUNT/ }));
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ discord_webhook: "" })));
});
