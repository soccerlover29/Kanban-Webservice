# How the migration went

I copied `webservice-template` into this folder (`kanban-app`) and rebuilt the important
parts of your old Kanban-Webservice project on top of it: log in / sign up, and a 5-column
kanban board (Todo, Blocked, Ready, In Progress, Done) with drag-and-drop, inline editing,
and a "why is this blocked" note. I left out some things — see "What I didn't bring over"
below.

**Overall: medium difficulty, and it found two real bugs in the template.** The template
itself (the empty skeleton) worked fine for a "hello world." The moment I built something
that actually used the database and needed a login, two things broke that nobody would have
noticed until now. Both are fixed. Details below.

## Bugs the template had, that this migration uncovered and I fixed

These aren't about Kanban specifically — they'd have bitten any real project built on this
template. Worth knowing about since they were invisible until now.

1. **Talking to MySQL crashed the backend.** MySQL 8 requires an extra Python package
   (`cryptography`) to log in with its default security settings, and the template didn't
   have it listed. The starter backend never actually talked to the database (its only
   endpoint is a health check), so this was invisible. The instant I added real database
   use, the backend crashed on startup. Fixed by adding `cryptography` to
   `backend/requirements.txt`.

2. **`start.sh`'s "find a free port" trick could hand out the same port twice.** It's
   supposed to pick 5 different free ports (one per service). Because of how the script was
   written, the MinIO service ended up being told to use the same port for two different
   things, which crashed it. Fixed — verified by actually starting the stack twice and
   watching it pick distinct ports both times.

Both fixes are already applied to `webservice-template` itself (not just this copy), so
future projects made from the template won't hit either one.

## What ported over easily

- The 5-column board concept, the drag-and-drop, the inline title editing, and the
  "blocked reason" field all translated directly — same idea, just written in
  Svelte instead of React.
- The task data itself (title, status, blocked reason, sort order) mapped over with no
  changes needed.

## What was genuinely hard (framework/database swap, not the template's fault)

Your old project used Postgres and a React frontend; this template uses MySQL and Svelte.
That's not a "type in some commands" conversion — it's a rewrite:

- The whole frontend board (drag-and-drop, forms, styling) had to be re-written from
  React to Svelte by hand, because there's no automatic converter between UI frameworks.
- The database code had to be re-written from one Python database library (SQLModel) to
  another (SQLAlchemy) for the same reason.

If you migrate other projects onto this template in the future, expect this part every
time the source project uses a different frontend framework or database — it's the
biggest cost, not a template problem.

## Decisions I made on your behalf — worth double-checking

- **Your old Kanban board had no login at all — anyone could see and edit every task,
  no password needed.** That looked like an oversight rather than something you wanted,
  so I added a login requirement here: you must sign up / log in to see or touch tasks.
  Tell me if you actually wanted it open with no login.
- **Tasks aren't tied to a specific user** — once logged in, everyone shares one board
  (like a household chore list), rather than each person having their own private board.
  That matches how your old app worked. If you want separate boards per person, that's
  a bigger change (new "who owns this task" field) — say the word and I'll add it.

## What I didn't bring over, and why

Your old project had a lot of "starter kit" features that came from the template it was
built on, not from you building a kanban app specifically. I left these out to keep this
migration to just the kanban app itself:

- **User admin screen** (a page to list/edit/delete other users) — only useful with
  multiple users managing each other, not needed for a simple shared board.
- **"Items" demo page** — this was leftover sample/example code in your old project, not
  a real feature.
- **Password reset emails** — needs a mail server to be set up and configured; skipped
  since it's extra setup, not core to a kanban board.
- **A duplicate second copy of the board page** — your old app accidentally had the exact
  same board reachable at two different addresses (`/` and `/kanban`). I kept just one.

None of this is gone forever — it's just not built yet. Ask if you want any of it added.

## Suggestions for the template itself, in plain terms

1. **The template comes with MinIO (file storage) turned on for every project, even
   though most simple apps — like this kanban board — don't need it.** It's not hurting
   anything by sitting there unused, but it's one more thing running for no reason. Worth
   deciding: should new projects have to opt in to MinIO instead of getting it by default?
2. **There's no example of a login/signup screen in the blank template.** Almost every
   real project needs one, and I had to write it from scratch here. It might be worth
   adding a very basic "log in" example to the template itself, so future projects don't
   start from zero on something everyone needs.
3. **Nothing in the template actually tests that the backend can talk to the database.**
   That's exactly how bug #1 above stayed hidden. A simple one-line addition — like the
   startup step creating one test row and reading it back — would catch this kind of
   problem immediately instead of only when a real project is built.
