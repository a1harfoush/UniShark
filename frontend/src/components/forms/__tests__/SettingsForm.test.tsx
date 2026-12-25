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
    resetSuspension: jest.fn(),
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
  fireEvent.click(screen.getByRole("button", { name: /Save and hunt/i }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/dashboard?hunt=started&taskId=hunt%2F1"));
  expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({
    dulms_password: "********", discord_webhook: "********", fcb_api_key: "********",
    nopecha_api_key: "********", notification_personality: "lock-in",
  }));
});

test("rejects an unrelated webhook URL and allows the saved value to be cleared", async () => {
  render(<SettingsForm />);
  fireEvent.change(screen.getByLabelText("Webhook URL"), { target: { value: "https://example.com/hooks" } });
  fireEvent.click(screen.getByRole("button", { name: /Save and hunt/i }));
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a Discord webhook URL");
  expect(mockSave).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Clear Webhook URL" }));
  fireEvent.click(screen.getByRole("button", { name: /Save and hunt/i }));
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ discord_webhook: "" })));
});

test("saving preferences only sends automation when the student changes the toggle", async () => {
  render(<SettingsForm />);
  fireEvent.click(screen.getByRole("button", { name: "Save only" }));
  await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
  expect(JSON.parse(JSON.stringify(mockSave.mock.calls[0][0]))).not.toHaveProperty("is_automation_active");
  fireEvent.click(screen.getByRole("switch", { name: "Automated DULMS Scanning" }));
  fireEvent.click(screen.getByRole("button", { name: "Save only" }));
  await waitFor(() => expect(mockSave).toHaveBeenLastCalledWith(expect.objectContaining({ is_automation_active: true })));
  expect(mockFetch).not.toHaveBeenCalled();
  expect(mockPush).not.toHaveBeenCalled();
});

test("resetting suspension saves credentials without starting a scan or enabling automation", async () => {
  const state = jest.mocked(useSettings).getMockImplementation()!();
  jest.mocked(useSettings).mockReturnValue({
    ...state, settings: { ...state.settings, scraping_suspended: true, is_automation_active: false },
  });
  render(<SettingsForm />);
  expect(screen.queryByRole("switch", { name: "Automated DULMS Scanning" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Save and reset" }));
  await waitFor(() => expect(state.resetSuspension).toHaveBeenCalledTimes(1));
  expect(mockSave.mock.calls[0][0].is_automation_active).toBeUndefined();
  expect(mockFetch).not.toHaveBeenCalled();
});
