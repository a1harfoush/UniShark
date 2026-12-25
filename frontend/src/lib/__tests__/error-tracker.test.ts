import { initializeErrorTracker } from "../error-tracker";

test("suppresses Sentry errors and delegates other errors to the existing handler", () => {
  const handler = window.onerror;
  const previous = jest.fn().mockReturnValue(false);
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  try {
    window.onerror = previous;
    initializeErrorTracker();
    expect(window.onerror?.("sentry transport error")).toBe(true);
    expect(previous).not.toHaveBeenCalled();
    const error = new Error("ordinary error");
    expect(window.onerror?.(error.message, "/dashboard", 1, 2, error)).toBe(false);
    expect(previous).toHaveBeenCalledWith(error.message, "/dashboard", 1, 2, error);
  } finally {
    window.onerror = handler;
    warn.mockRestore();
  }
});
