import { fireEvent, render, screen, within } from "@testing-library/react";
import AbsenceProgressWidget from "@/components/dashboard/AbsenceProgressWidget";
import CalendarPage from "@/components/dashboard/CalendarPage";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";
import Testimonials from "@/components/landing/Testimonials";
import { LandingLanguage } from "@/components/landing/language";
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

test("filters illustrative stories and replays each step independently", () => {
  render(<Testimonials />);
  expect(screen.getByText(/Illustrative examples/)).toBeVisible();
  expect(screen.getAllByRole("article")).toHaveLength(4);
  fireEvent.click(screen.getByRole("button", { name: "Deadlines" }));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  const quiz = within(screen.getByRole("article", { name: "A quiz moved to midnight" }));
  expect(quiz.getByText(/Telegram alert/)).toBeVisible();
  fireEvent.click(quiz.getByRole("button", { name: "Next step" }));
  expect(quiz.getByRole("button", { name: "Action" })).toHaveAttribute("aria-pressed", "true");
  expect(quiz.getByText(/started the quiz/)).toBeVisible();
  fireEvent.click(quiz.getByRole("button", { name: "Outcome" }));
  expect(quiz.getByText(/submitted their answers/)).toBeVisible();
  expect(screen.getByText(/A registration alert/)).toBeVisible();
  fireEvent.click(quiz.getByRole("button", { name: "Replay story" }));
  expect(quiz.getByText(/Telegram alert/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Grades" }));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "Share your story" })).toHaveAttribute("href", "https://tally.so/r/3X6NE4");
});

test("renders the Arabic stories, filters, step controls and form link", () => {
  render(<LandingLanguage.Provider value={{ isArabic: true }}><Testimonials /></LandingLanguage.Provider>);
  expect(screen.getByRole("region", { name: "تجارب الطلاب" })).toHaveAttribute("dir", "rtl");
  expect(screen.getByText(/أمثلة توضيحية/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "الغياب" }));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "النتيجة" }));
  expect(screen.getByText(/احتفظ بحقه/)).toBeVisible();
  expect(screen.getByRole("link", { name: "شاركنا تجربتك" })).toHaveAttribute("href", "https://tally.so/r/3X6NE4");
});

test.each([false, true])("moves the rail one card at a time with arrows and keys (Arabic %s)", (isArabic) => {
  render(<LandingLanguage.Provider value={{ isArabic }}><Testimonials /></LandingLanguage.Provider>);
  const track = screen.getByRole("group", { name: isArabic ? "تجارب الطلاب" : "Student stories" });
  const distance = isArabic ? -300 : 300;
  const cards = within(track).getAllByRole("article");
  jest.spyOn(cards[1], "getBoundingClientRect").mockReturnValue({ left: distance } as DOMRect);
  Object.defineProperties(track, { clientWidth: { value: 900 }, scrollWidth: { value: 1200 } });
  track.scrollBy = jest.fn();
  fireEvent.scroll(track);
  const previous = screen.getByRole("button", { name: isArabic ? "القصة السابقة" : "Previous story" });
  const next = screen.getByRole("button", { name: isArabic ? "القصة التالية" : "Next story" });
  expect(previous).toBeDisabled();
  fireEvent.click(next);
  expect(track.scrollBy).toHaveBeenLastCalledWith({ left: distance });
  fireEvent.scroll(track, { target: { scrollLeft: distance } });
  expect(next).toBeDisabled();
  fireEvent.keyDown(track, { key: isArabic ? "ArrowRight" : "ArrowLeft" });
  expect(track.scrollBy).toHaveBeenLastCalledWith({ left: -distance });
});
