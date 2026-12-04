# main character (mc.) — product spec, v2

A desktop-first personal planner. Any Google user signs in and gets a private workspace. This describes behaviour; `design-reference/*.dc.html` is the look (midnight zine: dark only, stickers, hard shadows, lowercase warm voice). The v1 spec is in git history.

## Principles

1. Less pressure. Nothing that feels like planning homework or judgement. No red, no "overdue".
2. Labels everywhere are the user's: add, rename, recolour, reorder, remove.
3. One task system: a to-do is the same object in the list, board, plans, dashboard and pomodoro.
4. Two clicks or fewer to log anything.
5. Boring, sturdy code. Loading and empty states everywhere; a missing document is empty data.

24h clock. Money defaults to ₹ with Indian grouping. Day start hour and week start (Monday or Sunday) are settings.

## Labels and rituals

- Labels have a kind: `activity` (hours, to-dos, plans, pomodoro; may be a leak, may have a weekly hour target), `money` (may have a monthly budget) or `priority` (ranked by order).
- Colours come from a palette that passes 4.5:1 against ink, or a custom hex. Every picker has "+ new label".
- Removing a label or ritual that has history archives it; an unused one is deleted.
- Rituals: name, icon, colour, tiny version, active weekdays, order. A streak forgives one missed day; two in a row end it. A minimum viable day with at least one thing done never breaks a streak.

## Pages

**Dashboard.** Time, date, full day / minimum viable day switch, capture. Hero with time left. Tracked hours: one row of 24 cells (actual only); click to log a label, optional note, and "apply to next N hours". Ongoing: to-dos with status ongoing sorted by priority, with focus, send to review, done. This week: hours per activity label with optional targets. Rituals. Spent today.

**Minimum viable day.** Only: banner ("rough day? tiny wins only. nothing to lose today."), rituals in tiny version (settings choose which), tracked hours, and a tiny to-do list with no deadlines, priorities or counts. It is prefilled from settings and stored per day.

**Pomodoro.** Timestamp-based timer (survives refresh and sleep). Focus, short and long break; long break every N works silently. Pick from ongoing then to-do tasks; "logs as" an activity label. "done early" saves the real minutes, asks whether the task is done, and starts the break. Every finished session is saved and fills its tracked hour if empty. Today's count and goal bar can be reset (sessions are never deleted). Parking lot for stray thoughts. Space starts and pauses.

**Board.** Two views. List: quick add, grouped by priority, drag within a group, click the priority to change it. Board: to do, ongoing, review, done; drag between; optional limit on ongoing. Done stays visible 24h (setting), then is archived and kept for reviews. Click a task to edit or delete.

**Plans.** Today, this week, this month, each with arrows. A plan is a goal with a deadline; to-dos added under it are normal tasks. Progress = done / all, or a checkbox when it has none. A passed deadline is muted orange with "move deadline" and "drop".

**Track.** Actual hours only. Day view (24 slots) and week view (7×24). Stickers: hours tracked, top labels, leaked hours, peak focus hours. One pattern card: a leak at the same hour on 3+ of the last 7 days, or a label well behind its weekly target late in the week. Its action adds a plan for tomorrow.

**Money.** Quick add, recent list, by-label bars, monthly budget bar, safe to spend per day, optional budget per label.

**Review.** Today: mood and energy (1–5 colour buttons), day in one word, Day Wrapped cards with optional prompts, a shuffleable deck of 3 prompts, wins jar (finished to-dos drop in; add by hand), parked thoughts. Week: wrapped cards (hours, top label, best focus hour, most productive day, longest ritual streak, top money label, wins, your main character moment), opening on the week's last day. Month: mood mosaic (tap a day to read it), monthly plans completed, time capsule that unlocks on the 1st of next month.

**Settings.** Profile, day & time, labels, rituals, pomodoro, board, money, minimum viable day, review, appearance (accent, dot grid, reduce motion, density), data (export, import, delete all by typing "delete", sign out), keyboard shortcuts. One card per setting; saves instantly.

**Quick capture (Ctrl+K).** To-do, plan (horizon and deadline), expense (amount first), thought.

## Data (all under `users/{uid}`)

| path | fields |
| --- | --- |
| user doc | settings, `activeTimer`, `pomodoroCountResetAt`, `schemaVersion` |
| `labels/{id}` | kind, name, color, order, archived, isLeak, weeklyTargetHours, monthlyBudget |
| `rituals/{id}` | name, icon, color, tiny, days, order, archived |
| `tasks/{id}` | title, labelId, priorityId, status, order, deadline, planId, note, createdAt, startedAt, doneAt, archived |
| `plans/{id}` | title, horizon, period, deadline, labelId, note, done, doneAt, dropped, createdAt |
| `days/{date}` | actual.{hour} {labelId, label}, mvd, habits, mvdTodos, vibe, prompts, wins |
| `sessions/{id}` | date, start, end, minutes, plannedMin, actualMin, finishedEarly, taskTitle, labelId, taskId |
| `expenses/{id}` | date, ts, amount, labelId, note |
| `parked/{id}` | text, createdAt, cleared |
| `weeks/{isoWeek}` | highlightWinId |
| `months/{YYYY-MM}` | capsule {text, writtenAt, unlocksAt} |

## Migration

If `schemaVersion` is below 2, sign-in runs a one-time, idempotent migration: seed labels, habits → rituals, tickets and today's unfinished big 3 → tasks, old category fields → label ids. Old fields and collections are left in place. A toast says "moved you to v2".

## Stack

Vite, React 18, TypeScript strict, Tailwind 3, React Router, Firebase Auth + Firestore with offline persistence, date-fns, @dnd-kit/core, Vitest. No custom backend. Deploy on Vercel. No AI layer.
