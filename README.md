# main character (mc.)

**A calm, desktop-first personal planner: to-dos, a pomodoro focus room, a time tracker, money and gentle daily reviews in one private workspace.**

Most productivity apps feel like homework: red "overdue" badges, streaks that punish one bad day, and planning screens nobody fills in. *main character* is built on the opposite idea. Logging anything takes two clicks or fewer, nothing is hard-coded, a "minimum viable day" mode keeps streaks alive on rough days, and reviews ask how you felt rather than how much you did. Sign in with Google and you get your own private workspace.

---

## Features

- **Dashboard:** time left in the day, tracked hours, your top 3 to-dos, weekly hours per label against optional targets, rituals and today's spending.
- **One task system:** a to-do is the same object in the list, the kanban board (to do → ongoing → review → done, drag and drop), the dashboard and the pomodoro.
- **Focus room (pomodoro):** a timestamp-based timer that survives refreshes and sleep. Each session becomes a block on your timeline at its real start and end time. There is a "parking lot" for stray thoughts.
- **Track:** a 7-day timeline of where your hours actually went. Draw, resize and move blocks with a 15-minute snap; blocks never overwrite their neighbours. A donut chart shows time per label, and a pattern card spots "leaks" (the same time-waster at the same hour on 3+ days).
- **Money:** quick expense entry, spending by label, monthly budgets and a "safe to spend per day" figure, in ₹ with Indian number grouping.
- **Review:** mood, energy, a 1–10 satisfaction score, a written win and lesson each day. A weekly "wrapped" view picks your *main character moment* from the week's wins, and a monthly mosaic is coloured by mood. A time capsule unlocks on the 1st of next month.
- **Rituals and minimum viable day:** habits with forgiving streaks (one missed day is fine), and a stripped-down day mode for low-energy days.
- **Quick capture (Ctrl+K):** add a to-do, an expense or a thought from anywhere.
- **Your data:** export, import or delete everything from Settings.

## Architecture

```mermaid
flowchart LR
    U[User] --> SPA[React 18 SPA<br/>Vite · TypeScript · Tailwind]
    SPA --> AUTH[Firebase Auth<br/>Google sign-in]
    SPA --> HOOKS[Data hooks<br/>useTasks · useEntries · useDay…]
    HOOKS --> CORE[Pure logic in src/lib<br/>timeline · timer · metrics · migrations]
    HOOKS --> FS[(Cloud Firestore<br/>users/uid/…)]
    FS --- RULES[Security rules:<br/>only the owner can read or write]
    SPA -.-> CACHE[Offline cache<br/>persistent, multi-tab]
```

- **Serverless by design:** there is no custom backend. The app talks to Firestore directly, and [`firestore.rules`](firestore.rules) allows each user to read and write only their own `users/{uid}` subtree.
- **Pure, tested logic:** timeline trimming, timer state, metrics, label handling and data migrations are pure functions in `src/lib`, with 90 unit tests (Vitest).
- **Offline-first:** a persistent Firestore cache with a multi-tab manager keeps the app usable offline and across several open tabs.
- **Safe schema evolution:** accounts on older data versions run a one-time, idempotent migration when they sign in (v1 → v2 → v3). Old fields are never deleted.
- **Resilient UI:** pages are lazy-loaded, each wrapped in its own error boundary. A missing Firestore document is treated as empty data, not an error.

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS · React Router · Firebase Authentication · Cloud Firestore · dnd-kit · date-fns · Vitest · ESLint · Vercel

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the four VITE_FIREBASE_* values
npm run dev
```

Other scripts: `npm run build`, `npm run lint`, `npm test`.

### Firebase setup

1. In the [Firebase console](https://console.firebase.google.com), create a project.
2. Authentication → Sign-in method → enable **Google**.
3. Firestore Database → create a database (for example in `asia-south1`, Mumbai). Then Rules → paste [`firestore.rules`](firestore.rules) → Publish.
4. Project settings → Your apps → add a **Web** app and copy its config into `.env.local`:

| `.env.local` key | Firebase config field |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

`.env.local` is git-ignored. Without these values the app shows a setup screen instead of crashing.

### Deploy (Vercel)

1. Import the repo in Vercel (framework preset: Vite).
2. Add the four `VITE_FIREBASE_*` variables under Project → Settings → Environment Variables.
3. After the first deploy, add the Vercel domain under Firebase → Authentication → Settings → **Authorized domains**.
4. `vercel.json` rewrites every path to `/index.html`, so deep links such as `/board` survive a refresh.

## Project structure

```
src/
├── pages/        Dashboard, Board, Focus, Track, Money, Review, Settings, Login
├── components/   UI by area: tasks, timeline, review, settings, labels, layout…
├── hooks/        Firestore-backed data hooks and auth context
├── lib/          pure logic + unit tests: timeline, timer, metrics, migrations, palette
└── ai/           reserved extension points for future AI features
docs/
├── SPEC.md       product spec (v3)
├── product-spec-and-build-guide.pdf  original spec document
└── DECISIONS.md  decision log: every ambiguity and how it was resolved
design-reference/ HTML design mockups
firestore.rules   per-user security rules
```

## Challenges

- **A timer that survives everything:** a pomodoro that counts with `setInterval` drifts and dies on refresh. The timer stores start timestamps in Firestore and derives the remaining time from the clock, so refreshes, sleep and multiple tabs all agree.
- **A timeline that never clobbers data:** new, moved or resized blocks are trimmed to the free gap around them, and blocks that cross the day boundary are split. The rules are pure functions with their own tests.
- **Changing the data model without losing data:** three versions of the data model are handled by idempotent migrations on sign-in. Old data was kept, never deleted, so nothing could be lost mid-migration.
- **Designing for low pressure:** decisions like "no red, no overdue", forgiving streaks and the minimum viable day are written down in the spec and the decision log, then built into the logic, not just the UI copy.

## Possible improvements

- AI-assisted planning and natural-language logging (the extension points are in `src/ai/`)
- A mobile layout
- Calendar import

## License

MIT. See [LICENSE](LICENSE).
