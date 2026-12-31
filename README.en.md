# Demo: health dashboard

It flags the automation that stopped running, even if it never threw an error.

**[Open the demo](https://carmenhat.github.io/demo-panel-salud/#en)** · [README en español](README.md)

![A backup stops running and the dashboard flags it after 26 hours](docs/img/walkthrough.gif)

> Built from scratch, with a made-up office and automations. It contains no code, data or names from any company.

## The problem

An automation that fails throws an error, and you see it. One that stops running gives you nothing. And since nobody does that job by hand any more, nobody misses it until the consequences arrive.

## What you can do

- **Silence an automation**, or make it fail, and let the hours go by.
- **Compare two watchers**: one that only looks for errors, and one that looks for whoever has been quiet too long.
- **Change the 26-hour limit** and see how many false alarms it would raise.
- **Make the dashboard itself fail** in four ways.

## How it works

```mermaid
flowchart LR
    A[Automation] -->|when it finishes| B[(One row:<br/>name, time, result,<br/>duration, detail)]
    B --> C{Last heartbeat<br/>over 26 h ago?}
    C -->|yes| D[Quiet]
    C -->|no| E{Does it say ERROR?}
    E -->|yes| F[Error]
    E -->|no| G[Up to date]
```

The dashboard has no list of automations. In the real one, a new automation shows up as soon as it starts sending heartbeats.

## What if it's the dashboard that fails?

The dashboard doesn't see what happens: it sees what each automation says happened.

| Failure | What stops it |
|---|---|
| The sheet stores 8:38 instead of 08:38 | Times are read with or without the leading zero |
| A heartbeat arrives with a future date | It doesn't count as the latest one |
| Someone reorders the tabs | The maintenance script keeps the order fixed |
| There's no work to do | It sends a heartbeat every time, even with no work |

The first three happened to me. Each case runs both versions of the code; no result is written in advance.

## What's here

| File | What it does |
|---|---|
| [`src/health.js`](src/health.js) | The rules: how a heartbeat is read and when something gets flagged. **This is the one worth reading** |
| [`src/office.js`](src/office.js) | The made-up office, its schedules and the false-alarm calculation |
| [`src/failures.js`](src/failures.js) | The dashboard's four failures, with the old code and the current one |
| [`src/app.js`](src/app.js) | The screen |
| [`src/texts.js`](src/texts.js) | The texts, in Spanish and English |
| [`tests/health.test.js`](tests/health.test.js) | Thirteen tests of the rules |
| [`docs/DECISIONES.md`](docs/DECISIONES.md) | Why it's built this way, and how it differs from the real one (in Spanish) |

Code comments are in Spanish.

## Stack

HTML, CSS and JavaScript, with no dependencies and no build step. Published with GitHub Pages.

To see it locally, open `index.html`. To run the tests you need Node.js 18 or later:

```
node --test
```

## What it isn't

It isn't a monitoring tool ready to use. The automations are simulated and time moves when you want it to.

Last updated: 31/12/2026
