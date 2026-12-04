# main character (mc.) — product spec, v3

A desktop-first personal planner. Any Google user signs in and gets a private workspace. This describes behaviour; `design-reference/*.dc.html` is the look (midnight zine: dark only, stickers, hard shadows, lowercase warm voice). Earlier specs are in git history.

## Principles

1. Less pressure. Nothing that feels like planning homework or judgement. No red, no "overdue".
2. Nothing is hard-coded content: every label, ritual, to-do and plan is the user's to add, edit and delete.
3. One task system: a to-do is the same object in the list, board, plans, dashboard and pomodoro.
4. Two clicks or fewer to log anything.
5. Boring, sturdy code. Loading and empty states everywhere; a missing document is empty data.

24h clock. Money defaults to ₹ with Indian grouping. Day start hour and week start (Monday or Sunday) are settings.

## Labels and rituals

- Labels have a kind: `activity` (hours, to-dos, goals, pomodoro; may be a leak, may have a weekly hour target), `money` (may have a monthly budget) or `priority` (ranked by order).
- Every label can be deleted from settings or any picker (trash on hover). If it is in use, one dialog asks whether to move its items to another label or leave them unlabelled. Unlabelled items show a grey "no label"; items without priority sort last.
- Rituals: name, icon, colour, optional tiny version (empty by default), active weekdays, order; can be deleted. A streak forgives one missed day; two in a row end it. A minimum viable day with at least one thing done never breaks a streak.

## Pages

**Dashboard.** Time, date, full day / minimum viable day switch, capture. Hero with time left. Tracked hours: the timeline with one row for today. Top 3: the three highest-priority to-dos in to do or ongoing, with checkbox, priority, label, "ongoing" tag and focus; "see all". This week: hours per activity label with optional targets. Rituals. Spent today.

**Minimum viable day.** Only: banner, rituals (settings choose which; the tiny version shows only if filled), today's timeline, and a "to do" card with no deadlines, priorities or counts. It starts empty each day and is stored per day.

**Pomodoro.** Timestamp-based timer (survives refresh and sleep). Focus, short and long break; long break every N works silently. Pick from ongoing then to-do tasks; "logs as" an optional activity label. One pomodoro is one focus session; "done early" counts as one with its real minutes, asks whether the task is done, and starts the break. Breaks are never counted. Today reads "N pomodoros · Xh Ym focused" since the last count reset (sessions are never deleted by a reset). Each session becomes a timeline block at its real start and end, trimmed to the free space. Parking lot for stray thoughts. Space starts and pauses.

**Board.** Two views. List: quick add, grouped by priority, always sorted by priority, deadline (none last), then age. Board: to do, ongoing, review, done; drag between; same sort; optional limit on ongoing. Done stays visible 24h (setting), then is archived and kept for reviews. Trash on hover (confirm) or click a task to edit or delete.

**Plans.** One month at a time. Goal → weekly milestones → daily to-dos (normal tasks with a goal, milestone and day). Inline "+ goal", "+ milestone", "+ to-do"; edit and delete at every level. Deleting a goal asks whether its to-dos go too. Milestone progress = done to-dos / all (or its checkbox); goal progress = done milestones / all (or its checkbox). Deadlines read "in 3 days" / "today" / "passed"; passed is muted orange with "move deadline" and "mark done".

**Track.** Actual hours only. Seven day rows (today on top), arrows to page back a week. The x-axis runs from the day start for 24h, labelled every 3 hours, with faint hourly gridlines. Blocks are free-form: drag empty space to draw (15-minute snap), click empty space for a popover with from/to (any minute), label and note; drag edges to resize and the middle to move; click to edit or delete; hover shows "05:30–07:00 · label · note". A new or changed block trims to the free gap and never changes neighbours; under 15 free minutes says "no room there". Blocks crossing the day boundary are split. A donut (today / last 7 days) shows hours and share per label; untracked time is not in it. Stickers: hours tracked, top label, leaked, peak focus hours. One pattern card: a leak in the same hour on 3+ of the last 7 days, or a label well behind its weekly target late in the week; its action adds a to-do for tomorrow.

**Money.** Quick add, recent list, by-label bars, monthly budget bar, safe to spend per day, optional budget per label.

**Review.** Today, one column: mood and energy (1–5 colour buttons) and day in one word; "how satisfied are you with today?" 1–10; "a win from today", "something i learned", "what's next" (can become a to-do); parked thoughts (add to to-do, done, delete). Week: wrapped cards, opening on the week's last day; the main character moment is picked from the week's written wins. Month: mosaic coloured by mood or satisfaction (tap a day to read it), goals completed, time capsule that unlocks on the 1st of next month.

**Settings.** Profile, day & time, labels, rituals, pomodoro, board, money, minimum viable day, appearance (accent, dot grid, reduce motion, density), data (export, import, delete all by typing "delete", sign out), keyboard shortcuts. One card per setting; saves instantly.

**Quick capture (Ctrl+K).** To-do, goal (deadline), expense (amount first), thought.

## Data (all under `users/{uid}`)

| path | fields |
| --- | --- |
| user doc | settings, `activeTimer`, `pomodoroCountResetAt`, `schemaVersion`, `migrated` |
| `labels/{id}` | kind, name, color, order, isLeak, weeklyTargetHours, monthlyBudget |
| `rituals/{id}` | name, icon, color, tiny, days, order, archived |
| `tasks/{id}` | title, labelId, priorityId, status, order, deadline, goalId, milestoneId, day, note, createdAt, startedAt, doneAt, archived |
| `entries/{id}` | date, start "HH:MM", end "HH:MM", labelId or null, note, source (manual, pomodoro), sessionId |
| `goals/{id}` | title, month, deadline, labelId, note, done, doneAt, createdAt |
| `milestones/{id}` | goalId, title, week (ISO), deadline, done, doneAt, createdAt |
| `days/{date}` | mvd, habits, mvdTodos, vibe {mood, energy, word}, satisfaction, review {win, learned, next} |
| `sessions/{id}` | date, start, end, minutes, plannedMin, actualMin, finishedEarly, taskTitle, labelId, taskId |
| `expenses/{id}` | date, ts, amount, labelId, note |
| `parked/{id}` | text, createdAt, cleared |
| `weeks/{isoWeek}` | highlightWinId |
| `months/{YYYY-MM}` | capsule {text, writtenAt, unlocksAt} |

## Migration

On sign-in, an account below `schemaVersion` 3 runs a one-time, idempotent migration (v1 data goes through the v2 steps first). v3 steps: hour slots → entries (consecutive hours with the same label merge); ritual tiny versions and minimum viable day to-dos that still hold the old seeded text are cleared; v2 plans → goals (month), milestones under "imported plans" (week) and tasks with a day (day); archived labels become normal. Old fields and collections are never deleted. A toast says "moved you to v3".

## Stack

Vite, React 18, TypeScript strict, Tailwind 3, React Router, Firebase Auth + Firestore with offline persistence, date-fns, @dnd-kit/core, Vitest. No custom backend. Deploy on Vercel. No AI layer.
