# Star Creator Chatter OS — source

Front-end demo of the chatter portal and chatter onboarding flow. All data is sample data; nothing is saved (reload resets).

## Run it
Open `index.html` in a browser, or host the whole folder on any static host (Netlify, Vercel, GitHub Pages, cPanel). No build step, no server code.

## Files
```
index.html                 home page linking both apps
runtime.js                 small page runtime (templating + state), ~170 lines
vendor/morphdom.min.js     morphdom 2.7.4 (MIT), DOM diffing used by runtime.js
portal/                    Chatter Portal
  Main.html (=index.html)  Performance home
  Reports.html             Weekly reports / Shift ratings / Off-day requests
  MMStable.html            Mass-message + follow-up generator
  Stream.html              Stream player, notes, upcoming trainings
  ChattingSim.html         Fan simulator with objections, coach, grading
  Profile.html             Content prefs, work prefs, favorite accounts, notes
onboarding/                Invite-link onboarding (7 steps)
  Main.html (=index.html)  1 Landing ("Kolic invited you")
  AboutYou.html            2 Contact details (Discord username)
  Experience.html          3 Experience & availability
  QuickTest.html           4 Chat test (3 fan situations)
  Identity.html            5 ID upload (front, back, selfie)
  Contract.html            6 Contract + typed e-signature
  Submitted.html           7 Status timeline
supervisor/Main.html       Supervisor portal (one page, tabs): Live floor, Coverage, Help queue,
                           Spot-check, Bounties, Handoff notes, End of shift
manager/Main.html          Manager portal (one page, tabs): Dashboard, Roster & ranking, Schedule,
                           Requests (off-days + fines), Onboarding review, Payroll, Rules, Announcements
                           (commission brackets are NOT editable here — COO only)
engineer/Main.html         MM/PPV engineer portal: MM queue, Performance, Vault & pricing, Requests
trainer/Main.html          Trainer portal: Trainees, Practice (Chatting Sim assignments), Courses, Coaching
coo/Main.html              COO portal (one page, tabs): Overview, Teams & managers, Creator accounts,
                           Fines & bonuses (approves bonuses over $50), Compensation (commission brackets + policy), Payroll release,
                           Staff shifts (managers, supervisors, trainers, engineers), Staff & access, Audit log
```

## How each page works
Every page has three parts:
1. `<template id="dc-root">` — the page markup.
   - `{{name}}` inserts a value. `{{a.b}}` reads a property. Values only, no expressions.
   - `<template data-sc="for" list="{{items}}" as="item">…</template>` repeats for each item (`{{$index}}` available).
   - `<template data-sc="if" value="{{flag}}">…</template>` shows when truthy.
   - Events: `onClick="{{fn}}"`, `onChange="{{fn}}"` (fires on every keystroke for text fields), `onKeyDown="{{fn}}"`.
   - `checked`, `disabled`, `value` accept `{{...}}`.
2. `<script type="text/x-dc" id="dc-logic">` — `class Component extends DCLogic`.
   - `this.state` / `this.setState({...})` (re-renders the page).
   - `renderVals()` returns every value and handler the markup uses.
3. `runtime.js` + `vendor/morphdom.min.js` render it.

Pages link to each other with normal `<a href="Reports.html">` links. Each page keeps its own state.

## Brand
- Background #0A0A0B, cards #141416, borders #26262B / #33333A
- Accent hot pink #FF2E93 (dark pink tints #2A0F1E, #5C1440, #95064E, #D6006F)
- Text #FFFFFF, secondary #A1A1AA / #D4D4D8, error #FCA5A5
- Fonts: Sora (headings, numbers), DM Sans (body) from Google Fonts
- Star logo + "STAR CREATOR", rounded cards (16–18px), 44px+ buttons

## Not built yet
- Manager portal: weekly report scoring, account playbooks, Chatting Sim training assignments
- Portals share no data yet (each page keeps its own sample data until there is a backend)
- Backend: logins and roles, database, real sales data, secure ID storage, e-signature
- Contract text is placeholders in [brackets]
