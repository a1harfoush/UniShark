import { fireEvent, render, screen, within } from "@testing-library/react";
import AbsenceProgressWidget from "@/components/dashboard/AbsenceProgressWidget";
import CalendarPage from "@/components/dashboard/CalendarPage";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";
import Testimonials from "@/components/landing/Testimonials";
import { addDays, startOfDay } from "date-fns";

jest.mock("@/lib/hooks/useHistoryData", () => ({ useAllHistoryData: jest.fn() }));
const useArchive = jest.mocked(useAllHistoryData);

function mockArchive(data?: ReturnType<typeof useAllHistoryData>["data"]) {
  useArchive.mockReturnValue({ data } as ReturnType<typeof useAllHistoryData>);
}

test("reports risk from the highest course count and shows the separate total", () => {
  mockArchive();
  const absences = Array.from({ length: 10 }, (_, index) => ({ course: index < 5 ? "Databases" : "Networks" }));
  const { rerender } = render(<AbsenceProgressWidget absences={absences} />);
  expect(screen.getByText("WARNING")).toBeVisible();
  expect(screen.getByText(/10 recorded total/)).toBeVisible();
  expect(within(screen.getByText("SKIPS REMAINING:").parentElement!).getByText("1")).toBeVisible();

  rerender(<AbsenceProgressWidget absences={[...absences, { COURSE: "Databases" }]} />);
  expect(screen.getByText("CRITICAL")).toBeVisible();
});

test("shows all calendar events in the seven-day range and excludes midnight on day eight", () => {
  const today = startOfDay(new Date());
  const assignments = Array.from({ length: 6 }, (_, index) => ({
    name: `Lab ${index + 1}`,
    course: "Networks",
    closed_at: addDays(today, index).toISOString(),
  }));
  assignments.push({ name: "Next week", course: "Networks", closed_at: addDays(today, 7).toISOString() });
  mockArchive({ courses: [], grades: [], assignments, quizzes: [], absences: [] });

  render(<CalendarPage />);
  expect(screen.getByText("Lab 1")).toBeVisible();
  expect(screen.getByText("Lab 6")).toBeVisible();
  expect(screen.queryByText("Next week")).toBeNull();
});

test("replays the three beats and filters field reports", () => {
  render(<Testimonials />);
  expect(screen.getAllByRole("article")).toHaveLength(4);
  fireEvent.click(screen.getByRole("button", { name: "DEADLINE" }));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  const quiz = within(screen.getByRole("heading", { name: "Midnight Quiz Deadline Shift" }).closest("article")!);
  expect(quiz.getByText("01 INTERCEPTED_ALERT")).toBeVisible();
  fireEvent.click(quiz.getByRole("button", { name: "> REPLAY_LOG" }));
  expect(quiz.getByText("02 STUDENT_REACTION")).toBeVisible();
  fireEvent.click(quiz.getByRole("button", { name: "03 OUTCOME" }));
  expect(quiz.getByText("03 OUTCOME")).toBeVisible();
  expect(screen.getByRole("link", { name: "> SUBMIT_YOUR_STORY" })).toHaveAttribute("href", "https://tally.so/r/3X6NE4");
});
