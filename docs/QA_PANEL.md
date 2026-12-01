# QA admin panel

A local panel that checks the whole project and reports what to fix. It runs only on your computer and is never published.

## Start

```
npm run admin
```

The browser opens the panel. If it does not, use the link printed in the terminal (it contains a one-time key). Press **Run scan**.

Without the panel, `npm run qa` runs the free checks in the terminal.

## What a scan does

| Stage | Cost | Examples |
| --- | --- | --- |
| File checks | free | calculation tests, build and public URLs, broken links, legacy files unchanged, secrets, privacy of snapshots |
| Browser checks | free | league loading, drafts, PNG size, unfinished-gameweek message, covered buttons, narrow screens, long names |
| Design system checks | free | TypeScript, text contrast, text sizes, keyboard use, dialogs, text fitting, export size, layout at each width (needs `npm install`) |
| Claude agents (optional) | your plan limits | Calculations, UX and posters, Security and privacy, Docs and release, then a lead writes the fix plan |
| Manual rules | your time | Google sign-in, real iPhone and Android, PNG against preview |

Browser checks use your installed Chrome or Edge in a temporary profile and an invented league. They need Node.js 22 or newer and an internet connection for fonts and the export library.

## Claude agents

Tick **Include Claude agents** before scanning. They run with your Claude Code sign-in (`claude -p`); API keys are removed from their environment so nothing is billed separately. If the panel says Claude is not signed in, run `claude` in a terminal, type `/login`, and scan again.

Agents can only read and search. They cannot run commands, edit files or browse the web, and they are blocked from `imports/` and `exports/`. After every scan the panel compares all project files with how they were before and warns if anything changed.

Agent findings are suggestions: check them before acting. **Approve and copy request** puts a ready-made request on the clipboard for Claude Code. The panel never edits code.

## Results

Each rule shows Pass, Fail, Warning, Check error or Not run. Reports and screenshots are saved in `qa/reports/` (ignored by Git). Results you record for manual rules show the date and version they were recorded at; record them again after related changes.

## Changing the rules

Rules are listed in `qa/rules.mjs`, each with its source document. File checks are in `qa/checks/static.mjs`, browser checks in `qa/checks/browser.mjs`, agent instructions in `qa/agents.mjs`. If you intentionally rename a browser storage key, update `qa/storage-keys.json` and plan how existing drafts move.
