# Decisions

Where the spec was ambiguous, the simplest option matching the mockups was chosen.

## Phase 1

- **Spec as markdown:** the spec arrived as a PDF; converted with `pdftotext` to `docs/SPEC.md`. Tables are flattened, so check the PDF if a table reads oddly.
- **Mockup folder:** `design-reference/design-reference/` flattened to `design-reference/` to match the paths in the brief.
- **Tailwind 3, not 4:** the spec says tokens live in `tailwind.config`, which is the v3 model.
- **Sign-in popup:** `signInWithPopup` as the spec says. Auth state is held in an `AuthProvider` context so every page shares one listener.
- **Missing Firebase env:** the app shows an "almost there" setup screen instead of crashing; Firebase is initialised with placeholder values so import never throws.
- **User doc:** the first name is stored lowercase (voice: "main character hours, rutuja."). Defaults for values the spec doesn't give: weekly budget hours 20/10/6/10, monthly budget 10,000, MVD tasks "10 min of piano", "drink water + eat properly", "one tiny task".
- **Starter habits:** tiny versions taken from the Today mockup (10-min walk, 3 breaths, 1 song, 5 words, 1 page); the icon field holds the habit key (move, breathe, piano, language, read).
- **Offline persistence:** `persistentLocalCache` with `persistentMultipleTabManager` so several tabs work.
- **Route protection:** signed-out visitors go to `/login`. After sign-in they land on `/` (deep link return not added yet; refreshing a deep link while signed in works).
- **Pages are lazy-loaded** and each wrapped in its own `ErrorBoundary` + `Suspense`.
- **Placeholder titles:** pages use the 60px display style in lowercase; "pomodoro" nav label routes to `/focus` titled "focus room".

## Phases 2-8

- **Slot keys are clock hours** ("0" to "23"). A day with a non-zero day-start hour shows the hours rotated, so "apply to next N hours" follows the displayed order and stops at the end of the day.
- **Slot editor is a centred modal**, not an anchored popover (works the same from the dashboard strip, Track day view and week heatmap).
- **Track week view** lets you click any cell to edit that day's actual slot (the spec only calls it a heatmap).
- **Time budget** counts the current ISO week (Mon to today). "Days left" for the pattern card rule = days after today until Sunday. Rule 2 fires with 2 or fewer days left.
- **Pattern "try it tomorrow"**: slump rule plans a "walk + easiest task" slot at that hour tomorrow. Behind rule plans a "<cat> catch-up" slot in the first empty evening hour tomorrow. "not now" hides the card for the rest of the day (localStorage).
- **Free hours for the load check** = hours left today (including the rest of this one) that are not planned as sleep.
- **RIGHT NOW block** = consecutive plan hours with the same category and label. The if-then text is whatever you typed on the plan slot. "lock in" preselects the frog if it matches the block's category.
- **Streaks**: a single missed day is forgiven, two in a row end it. An MVD day with any habit or tiny win done never counts as a miss. Today not being done yet never breaks a streak.
- **Timer**: stores `endsAt` or `remainingMs` (no `startedAt`; a finished session's start is `endsAt - focus length`). `useTimer` is a provider at the app shell so a finishing timer saves its session, plays the chime and moves on from any page. Local copy in localStorage wins on load; the Firestore copy is used if there is none. A timer that finished while the tab was closed still saves its session on next load (chime only if under a minute late).
- **Sessions fill the actual slot** of the hour holding the session midpoint, only if that slot is empty.
- **Tickets**: key counters are bumped inside a transaction. "new ticket" on the board goes into the active sprint; quick capture tickets go to the backlog. Backlog = tickets with no sprint that are not done. Closing a sprint moves unfinished tickets into the new one; done tickets stay with the old sprint.
- **Burndown "ahead of ideal"**: remaining at today's end <= ideal. Otherwise "a bit behind ideal. still fine." (no red).
- **Velocity warning** appears only once at least one sprint has been closed.
- **Eisenhower drag**: moving to an important quadrant raises low priority to high; moving to not-important sets low. Moving to urgent sets due to today+2 if it was not already urgent; moving to not-urgent sets due to today+7 if it was urgent. Quadrants are named "do now", "plan it", "squeeze in", "maybe later".
- **Big 3 / ticket link**: a task can link to an open ticket when added. Ticking either side ticks the other (ticket done <-> task done; un-ticking a task puts the ticket back to in progress).
- **Money**: the nudge uses a category's share of this month's spending (over 30%). Default category = last one used. Weekly share of budget in the weekly review = monthly budget x 7 / 30.
- **Weekly review** opens on Sundays; other days show an "open early" button.
- **Habit icons** are the five starter icons plus a plain dot for new habits.
- **Capture expense** parses a leading number ("120 chai"); category defaults to "other".
- **Not done in this pass**: the Lighthouse check and the live deploy need your Firebase project and Vercel account. The Timeline tab and month view are v2 per the spec.

## v2, phase A: labels, rituals, migration, settings shell

- **Migration runs in steps** (`base`, `tasks`, `time`, `money`), recorded in `users/{uid}.migrated`. A step is switched on (`READY_STEPS` in `src/lib/migrate.ts`) in the same phase that moves the screens to the new data, so nothing saved on an old screen in between is left behind. `schemaVersion: 2` and the "moved you to v2" toast arrive when all four have run. Phase A runs `base` only (labels + rituals).
- **Migration reads from the server**, never a possibly partial offline cache. Offline, it waits for the next sign-in. It only creates missing documents, so running it twice is safe.
- **Fixed seed ids**: activity label ids equal the old category names; money and priority ids are `money-*` and `priority-*`. Rituals keep the habit's id, so past ticks and streaks carry over.
- **New accounts** no longer get a `habits` collection; the migration seeds the 5 starter rituals directly, and no weekly targets (less pressure).
- **Weekly hour targets** are copied from the old weekly budgets onto the activity labels. The old Dashboard, Track and Review read them from there; 0 means no target.
- **Seed colours**: sleep is periwinkle (the old surface colour fails contrast with ink) and leak is peach. Priorities use tangerine, butter, sky and grey violet (no red). Custom dark colours get light text.
- **Palette** has 13 swatches (the 12 or so asked for, plus periwinkle for sleep).
- **Removing** a label or ritual that is in use archives it; an unused one is deleted. If usage can't be checked (offline), it is archived. Archived items can be restored in settings.
- **Rituals** only show on their weekdays; off days never count as misses. At least one weekday stays selected. The dashboard no longer caps rituals at 6.
- **Settings sections** appear as their features exist. Sprint, WIP and reality factor settings stay until those features are removed; profile, appearance, review and shortcuts arrive in phase H.
- **"try the picker"** card under settings → labels is temporary, so the picker can be checked before to-dos use it. Remove in phase H.
- **Old screens still use fixed categories** (and their colours) until phases B to F switch them to labels.

## v2, phase B: to-dos, list and board

- The list shows every to-do on the board (open ones with their column as a tag, fresh done ones at the bottom). Dragging reorders inside one priority group.
- The default priority is "medium" if it still exists, otherwise the middle of your own list.
- Done to-dos are archived by the app while it is open; the board also hides stale ones on its own, so nothing lingers.
- The ongoing limit is a new setting (`ongoingLimit`, 0 = none). The old `wipLimit` is ignored, because v2 has no limit by default.
- Old tickets keep subtasks and blocked reasons as the to-do's note.

## v2, phase C: plans

- Three columns (day, week, month), each with its own arrows.
- A new plan's deadline is the last day of its period. Moving a deadline also moves the plan into the period that holds it.
- "drop" hides a plan (`dropped: true`) without deleting it; its to-dos stay. Deleting is only in the side panel.
- A plan with to-dos is complete when all of them are done; one without uses its checkbox.
- Weeks that start on Sunday take the ISO number of the Monday inside them.
- Passed deadlines use a muted orange (`passed` colour).

## v2, phase D: dashboard, minimum viable day, track

- "this week" shows labels with hours or a weekly target; bars without a target are relative to the biggest one.
- Minimum viable day hides the capture button (Ctrl+K still works) and the hero.
- The tiny list is copied into the day on first edit, so changing the defaults never rewrites a past day.
- A logged slot is replaced whole; clearing removes it.
- Pattern card: "plan it for tomorrow" adds a day plan. A repeated leak wins over "behind target" (more than 40% short with 2 or fewer days left).
- Track shows stickers for the two top non-leak labels. Peak focus hours use the last 14 days of sessions.

## v2, phase E: pomodoro

- "done early" shows while a focus session is running or paused. The break starts at once; the "mark the task done?" question sits on top of it.
- Session minutes are real minutes (pauses excluded), at least 1.
- Resetting the count only moves `pomodoroCountResetAt`.
- Auto-start breaks only applies when the session ends while you are there (not after waking a laptop hours later).

## v2, phase F: money

- Archived money labels still show in "by label" for months that used them.
- A label with its own budget fills its bar against that budget.

## v2, phase G: review

- Day wrapped is five cards; their optional answers are stored with the prompt answers.
- The day's three prompts are the same all day until you shuffle.
- Wins from to-dos are derived from `doneAt`, so nothing extra is written.
- A week's wrapped opens on its last day; earlier weeks are always open.
- Most productive day = non-leak tracked hours plus to-dos finished.
- Parked thoughts stay on the today tab. Old journal lines show in the month view's day reader.

## v2, phase H: settings, quick capture, cleanup

- The accent is a CSS variable behind the `lime` colour; label and sticker colours don't follow it.
- Compact density zooms the main area to 90%.
- Import replaces documents with the same id and removes nothing. A v1 backup runs through the migration again.
- Delete all removes every document (read from the server, so it needs a connection), then signs out.
- Captured expenses go to the "other" money label. A captured plan defaults to the end of its period.
- v1 fields and collections stay in the database; only code that reads them for migration or export remains.

## v3, phase A: migration, labels, cleanup

- Deleting an unused label happens at once; a used one asks where its items should go. Deleting needs a connection.
- Deleting a ritual asks once. Rituals archived in v2 can still be restored or deleted.
- Seeded tiny texts (including "1 minute") are cleared only when unchanged. Ticked seeded to-dos stay as history.
- Your own default tiny to-dos are moved onto today. New accounts still get starter rituals, without tiny text.
- Dropped plans aren't migrated. Merged hour slots join their notes with " · ".

## v3, phase B: to-dos

- Sort: priority rank, then deadline (none last), then oldest first. Board columns and the top 3 use the same sort.
- The trash button shows on hover or keyboard focus and confirms in a small popover.

## v3, phase C: timeline

- Today is the top row; rows go back in time downwards. Arrows page a week.
- Dragging on empty space opens the popover prefilled with the drawn, trimmed range. A plain click prefills 30 minutes from the clicked quarter hour.
- Each row has a "+" button so a block can be added with the keyboard.
- A typed "to" earlier than "from" runs into the next day. Blocks dragged past a day edge are split; if any part has no room, nothing is saved.
- Donut and stickers follow the today / last 7 days switch (when paged back: that window's last day, or its 7 days). Peak focus hours uses 14 days of sessions.
- A pomodoro block runs from the real start to the real end. If pauses would add more than 15 minutes, it is the worked minutes ending at the end. No room means no block; the session still counts.
- A session without a label stays unlabelled.

## v3, phase D: goals

- Weeks are ISO weeks (Monday first); a week belongs to the month holding its Thursday.
- A goal or milestone ticked or "marked done" counts as complete even with unfinished children. "not done yet" in its edit dialog undoes it.
- Moving a goal's deadline moves it to that month; moving a milestone's deadline moves it to that week.
- A new milestone's deadline is its week's end; a new goal's is the month's end.
- Deleting a goal removes its milestones; you choose whether its to-dos go too. Deleting a milestone keeps its to-dos under the goal ("not in a milestone").
- A to-do's "day" is separate from its deadline.

## v3, phase E: review

- The today tab is one column. "add to to-do" sits on "what's next"; parked thoughts have add to to-do, done and delete.
- Turning a parked thought into a to-do marks it done.
- Wins are the ones you wrote ("a win from today", plus any added by hand before v3). Finished to-dos no longer count as wins.
- Satisfaction (1–10) is spread over the same five colours in the month mosaic.
- Old prompt answers and journal lines stay readable in the month's day reader. Stored prompt deck settings are ignored.

## v3, phase F: pomodoro counting

- Count = focus sessions since the last count reset; time = the sum of their real minutes. Breaks are never saved.
- "done early" while paused ends the timeline block at the moment you press it.
- "logs as" can be left empty. Money entries with no label (or a removed one) show as "no label".

## After v3: plans section removed

- The plans page, its nav item, the quick capture "goal" tab, the goal fields on a to-do and "goals completed" in the month review are gone.
- Nothing stored is deleted. Old plans, goals and milestones stay in the database and the export; to-dos that came from them stay in the list.
