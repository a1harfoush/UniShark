import { render } from "@testing-library/react";
import AuthStorageCleanup from "../AuthStorageCleanup";
import { useAuth, useUser } from "@clerk/nextjs";

jest.mock("@clerk/nextjs", () => ({
  useAuth: jest.fn(),
  useUser: jest.fn(),
}));

describe("AuthStorageCleanup", () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
  });

  test("purges academic localStorage keys when user signs out", () => {
    window.localStorage.setItem("userScrapeData_user_1", JSON.stringify({ courses: ["CS101"] }));
    window.localStorage.setItem("dashboardData_user_1", JSON.stringify({ stats: {} }));
    window.localStorage.setItem("unishark.bootSeen", "true");

    (useAuth as jest.Mock).mockReturnValue({ isLoaded: true, isSignedIn: true });
    (useUser as jest.Mock).mockReturnValue({ user: { id: "user_1" } });

    const { rerender } = render(<AuthStorageCleanup />);
    expect(window.localStorage.getItem("userScrapeData_user_1")).not.toBeNull();

    (useAuth as jest.Mock).mockReturnValue({ isLoaded: true, isSignedIn: false });
    (useUser as jest.Mock).mockReturnValue({ user: null });

    rerender(<AuthStorageCleanup />);
    expect(window.localStorage.getItem("userScrapeData_user_1")).toBeNull();
    expect(window.localStorage.getItem("dashboardData_user_1")).toBeNull();
    expect(window.localStorage.getItem("unishark.bootSeen")).toBe("true");
  });
});
