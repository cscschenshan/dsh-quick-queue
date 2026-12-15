# dsh-quick-queue — Quick Send Buttons + Task Queue

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin that adds a row of clickable
**quick-reply buttons** and an ordered **task queue** next to the conversation composer.
Click a button to send text in one click; click ▶ on a queue and the plugin sends each task in
order, waiting for the previous answer to finish before sending the next one.

![Quick bar above the composer](docs/screenshots/bar.png)

![Queue in action](docs/screenshots/demo.gif)

## Features

- **Click-to-send snippets** — one click sends the text; or "fill draft" inserts it into the
  composer without sending. Each snippet has its own label, icon, group, action, optional
  confirmation and send mode (queue = wait for the current turn, steer = interrupt it).
- **Ordered task queue** — group tasks into batches, then let the plugin drive them one by one
  through the real session: send → wait for the answer to finish → send the next. Pause, resume,
  skip the current step or stop at any time. The runner lives in the client, so the queue keeps
  running while you switch sessions or tabs.
- **Draggable & collapsible bar** — drag the six-dot grip to float the bar anywhere on the
  window (position is clamped and persisted; double-click the grip to reset). Collapse it to a
  small ⚡ pill; the pill shows a status dot while a queue is running.
- **Three placements** — above the composer (dock, default), below it, or as compact buttons in
  the composer's right-side action area. Switch in Settings.
- **Settings** — density, text labels, max visible buttons, global send confirmation, default
  send mode, group filter, drag position reset.
- **Multi-tab sync** — settings and queue state live in `state.json` served by the plugin's host
  route; another tab saving changes refreshes this tab (BroadcastChannel + visibility change).
- **Accessible modal** — keyboard focus trap, Escape to close, ARIA dialog/tab roles.
- **Safe by default** — the queue never sends while the session is busy with a pending
  submission or inbox item; every wait has a 30-minute ceiling and is cancelled by stop/pause.
- Full English and Chinese UI (follows the DSH locale).

## Screenshots

| Queue manager | Settings |
| --- | --- |
| ![Queue manager](docs/screenshots/queue.png) | ![Settings](docs/screenshots/settings.png) |

## Install

From GitHub:

```bash
dsh plugin --profile desktop add github:cscschenshan/dsh-quick-queue
```

From the prebuilt release tarball (see [Releases](https://github.com/cscschenshan/dsh-quick-queue/releases)):

```bash
dsh plugin --profile desktop add https://github.com/cscschenshan/dsh-quick-queue/releases/latest/download/dsh-quick-queue.tgz
```

From a local checkout (development):

```bash
dsh plugin --profile desktop add D:\dsh默认工作区\dsh-quick-queue
```

After installing, refresh the page or restart DSH. Uninstall with
`dsh plugin --profile desktop remove dsh-quick-queue`.

## Data & routes

- State is stored at `%DSH_HOME%\dsh-quick-queue\state.json` (`~/.dsh` when `DSH_HOME` is unset),
  written atomically (temp file + rename).
- The host half serves `GET`/`POST /dsh-quick-queue/state`; the same-page client `fetch` carries
  the DSH session authentication automatically.

## How the queue runs

- The queue is plugin-driven rather than pushing all tasks into the host queue: it sends one
  task at a time through `session.beginSubmission(...)` + `session.prompt(..., 'queue', ..., requestId)`
  and waits until the session is idle before the next one.
- Pause/resume/stop use a runner token: pausing invalidates the current wait and records the
  position; resuming starts a new runner from there; skip advances past the pending item.
- While a queue is running the plugin retains the session with
  `sessions.retain(sessionId, { source: 'dsh-quick-queue' })` so switching away from the
  conversation does not tear the runner down.

## Files

- `package.json` / `cordis.patch.yml` — bundle manifest (`dsh.bundle.patch`, `dsh.client`).
- `index.js` — host half: registers the `/dsh-quick-queue` route and reads/writes `state.json`.
- `client.js` — client half: `window.__ModuleLoader__.load({ id: 'dsh-quick-queue', factory })`;
  injects `slots`, `sessions`, `locale`; registers three slot entries, styles and zh/en locale.
- `locale/*.json`, `icon.svg`, `icon.png`, `docs/DETAIL.md`, `docs/preview.svg` — storefront assets.
- `screenshots.json` — screenshots declared for plugin storefronts.
- `test/smoke.cjs` — offline smoke tests (no dependencies; plain Node).

## Development

```bash
node --check client.js
node --check index.js
node test/smoke.cjs
```

The smoke test loads `client.js` in a small VM sandbox with stub React/slots/session/document
objects and covers slot registration, locale, server state loading, group filtering, click-to-send,
queue execution and pause/skip/resume, collapse persistence and modal behaviour.

## License

MIT — see [LICENSE](LICENSE).
