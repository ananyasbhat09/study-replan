// The short line near the top of the page. All lines are our own words.

export const QUOTES = [
  "One small step today is still a step.",
  "Start with ten minutes. The rest gets easier.",
  "You don't have to finish it all today.",
  "A plan you can keep beats a perfect one.",
  "Missed a day? Today is a good day to begin again.",
  "Slow progress still gets you there.",
  "Do the next thing, not everything.",
  "Rest is part of the plan too.",
  "Hard topics get softer each time you visit them.",
  "Your future self will thank you for this hour.",
  "Say yes to the things that help you grow.",
  "Little and often wins the week.",
  "Being ready feels better than being lucky.",
  "Open the book first. Motivation can catch up.",
  "You know more today than you did last week.",
  "Make room for what matters, and enjoy it.",
  "One focused hour can change a whole day.",
  "It is fine to learn slowly. Just keep learning.",
  "Every page you read stays with you a little.",
  "Clear your desk, take a breath and begin.",
  "Questions are a sign that you are learning.",
  "Today's effort is tomorrow's confidence.",
  "Pick one topic and give it your best.",
  "Mistakes in practice are lessons before the exam.",
  "A short break can be the smartest move.",
  "You can do big things in small pieces.",
  "Turn worry into a list, then into a start.",
  "Keep a little time for the things you love.",
  "The first page is the hardest one.",
  "Be proud of the work nobody sees.",
];

const DAY_IN_MS = 24 * 60 * 60 * 1000;

// Goes through the list one line a day, and then starts again. The same date
// always gives the same line. `date` looks like "2027-01-06".
export function getQuote(date) {
  const dayNumber = Date.parse(date) / DAY_IN_MS;
  return QUOTES[dayNumber % QUOTES.length];
}
