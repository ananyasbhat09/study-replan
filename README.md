# CanITake

A study planner that shows what a hackathon, internship or contest does to your exam preparation, before you say yes.

**Try it:** https://canitake.vercel.app

![The welcome page, with the buttons Start planning and See an example, and a demo week where a hackathon and an exam can be moved to other days](docs/welcome.png)

## The problem

Good opportunities often come just before exams. It is hard to tell if you still have enough time to study. So students say no to things they could do, or say yes and run out of time.

A normal timetable does not help much. It does not answer "Can I take this on?", and one missed day makes it wrong.

## Why I built this

During my 10th and PU exams, there was often a family function, many times on the day before an exam. I managed somehow, but I kept thinking, "I should have studied earlier. I could have been revising now." Not everyone can manage like that, and the students who need the most study time suffer the most.

Now I am a second-year Computer Science Engineering student, and it is still the same. Hackathons, coding practice and family events don't stop when exams are near. Even keeping my LeetCode streak going is difficult.

Most planners I have seen only tell you what to study. I wanted one that helps a student say yes to a good opportunity, changes the timetable around it, and still keeps time for revision.

I know that people don't always follow a plan, and I may not follow mine every day. But seeing how many days are left and how much I have finished pushes me to start. That is why I built CanITake.

## How it works

**1. Add your subjects.** Give each one an exam date and the study hours it needs. Then enter your free hours per day.

![The Subjects view, with a form to add a subject, 10 free hours per day, and three subjects with their exam dates and study hours: Maths, DDCO and Java](docs/subjects.png)

**2. Check an opportunity.** Enter its dates and hours. The app tells you if it fits, what you would lose, and what could make it fit.

![The Can I take this on? view, checking a two-day hackathon called SIH. The answer is: Yes, but with less revision. Java would lose 4 revision hours and DDCO would lose 1](docs/can-i-take-this-on.png)

**3. Follow your plan.** Each day shows what to study and for how long. If you miss a day, the plan is made again.

![The My plan view, with a card for each day from 1 January. It shows study for Maths, Java and DDCO, Maths revision, two exam days, and no study on 6 and 7 January because of the hackathon](docs/my-plan.png)

**4. See everything in one place.** The Dashboard shows today's work, a calendar and what is coming up.

![The Dashboard, with four summary cards, 10 hours of Maths as today's work, a calendar for December 2026, and an Upcoming list with three exams and a hackathon](docs/dashboard.png)

## My approach

The planning code has no screen code in it. It is in the [lib](lib) folder. The two main files are [planner.js](lib/planner.js) and [opportunity.js](lib/opportunity.js).

### The planner

The planner goes through the days one by one, starting today.

- The subject with the nearest exam comes first.
- Missed days get no study. Opportunities and personal events take hours away from their days.
- If the hours do not fit before an exam, the app says how many hours are missing.
- The day before an exam belongs to that exam. Other subjects only get the hours that cannot wait.

### Spare hours for revision

Revision is extra. Each subject can get up to 2 hours of revision on each of the last 2 days before its exam. This starts only when its study is finished.

Before it adds revision, the planner looks at every exam still to come. It compares the free hours before that exam with the study hours needed by then. Only hours that no exam needs are spare. So revision never takes study time from another subject.

### Checking an opportunity

`checkOpportunity` makes two plans: one without the opportunity and one with it. Then it compares the study and revision hours of each subject. The first line that is true decides the answer:

| What happens | Answer |
| --- | --- |
| It is on an exam day | Check your exam day first |
| Some study hours no longer fit | You can do this with a small change, or, if nothing helps, This is a big one, so choose carefully |
| Only revision is lost | Yes, but with less revision |
| Nothing is lost | Yes, go for it! |

Daily practice is different. It takes at most 0.5 hours on an exam day and the 2 days before it, so it is never an exam clash.

If study hours do not fit, the app looks for a way to make them fit. It tries extra study hours in steps of 0.5, up to 4 a day. It also tries dropping each accepted opportunity marked "Nice to have".

### A small example

Physics needs 6 study hours. The exam is on 9 January, and you have 2 free hours a day from 4 January. An all-day hackathon runs from 5 to 7 January.

| Day | Without the hackathon | With the hackathon | With 1 extra hour a day |
| --- | --- | --- | --- |
| 4 January | Study 2 hours | Study 2 hours | Study 3 hours |
| 5 January | Study 2 hours | Hackathon | Hackathon |
| 6 January | Study 2 hours | Hackathon | Hackathon |
| 7 January | Revision 2 hours | Hackathon | Hackathon |
| 8 January | Revision 2 hours | Study 2 hours | Study 3 hours |

With the hackathon, only 4 of the 6 study hours fit. Physics loses 2 study hours and 4 revision hours. The app answers "You can do this with a small change" and suggests 1 extra study hour a day. Then all 6 study hours fit, but there is still no revision.

This example is also one of the tests in [opportunity.test.js](lib/opportunity.test.js).

## Features

- A day-by-day study plan with revision before each exam
- "Can I take this on?" for hackathons, internships, contests and daily practice
- Buttons to mark a day as completed or missed, and to change the free hours of one day
- A calendar with exams, study, opportunities and personal events
- Warnings when study hours do not fit, or when plans clash
- Short notes that explain why another subject is planned on the day before an exam
- A demo on the welcome page and an example to try in the app
- Dark and light mode, for phones and laptops
- No account needed

## Tech stack

- [Next.js](https://nextjs.org) and [React](https://react.dev)
- JavaScript
- [Tailwind CSS](https://tailwindcss.com)
- The browser's localStorage, to save the data
- Node's built-in test runner
- GitHub Actions, to run the checks
- Vercel, to host the app

## Run it on your computer

You need [Node.js](https://nodejs.org). The checks on GitHub use version 26.

```bash
git clone https://github.com/ananyasbhat09/study-replan.git
cd study-replan
npm ci
npm run dev
```

Then open http://localhost:3000.

To run the checks:

```bash
npm test
npm run lint
npm run build
```

## Tests and GitHub Actions

On every push and pull request, [GitHub Actions](.github/workflows/test.yml) installs the packages. Then it runs the lint check, all the tests and a build.

The tests check the code in `lib`. Two important ones:

- **Rebuilding after a missed day.** Physics needs 6 hours, and another activity takes 1 hour on two of the days. Then Monday is missed. The test checks that Monday stays empty, that all 6 hours move to later days, and that the activity keeps its hours. It is "rebuilding after a missed day respects the busy hours" in [opportunity.test.js](lib/opportunity.test.js).
- **Exam clashes.** A hackathon and a wedding are both on the day of the DSA exam. The test checks that the warning names both, in any order. It also checks that the answer is an exam clash. It is "bug 2: an exam warning names everything on that date" in [clashes.test.js](lib/clashes.test.js). It was added when a bug there was fixed.

## Limits

- The study hours are your own guess. If the guess is wrong, the plan is wrong too.
- Your data stays in one browser on one device. If you clear the browser's data, your plan is gone.
- The day before an exam is kept light. So it can have free hours while a later day is full.
- Daily practice keeps going near exams, but shorter. This can leave a little less time for study or revision.

## Future scope

These do not exist yet:

- Accounts, to use the same plan on more than one device
- Google Calendar, to bring in events you already have
- Team availability, to see when a whole team is free
- Let students choose the subject order
