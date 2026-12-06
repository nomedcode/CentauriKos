# Conventions

## Code

- **Don't overengineer the code** (the features can be rich). Prefer a few direct lines over a helper, a helper over a framework, and no new dependencies unless clearly needed.
- **Minimal comments.** Name things well instead.
- Backend: routes → controller → service → repository per domain module, raw SQL with placeholders only in repositories, ownership checks on every owner/seeker query, `#/` imports. See [backend.md](backend.md).
- Frontend: function components and hooks, MUI `sx`, data through `useApi`/`post`. See [frontend.md](frontend.md).
- All user-facing text, including backend error messages, is **Bahasa Indonesia**. Money is shown with `rupiah()` (`Rp1.500.000`). Percentages use `percent()` (`2,5%`).
- Never hardcode the platform fee, payment window or minimum withdrawal. Read them from settings/config.

## Schema changes

Add a new migration `backend/database/migrations/NNNN_short_name.sql` (never edit `schema.sql`, the frozen baseline, and never edit a merged migration), then update the `…Row` interface, the `to…()` mapper and the exported type in the affected repository/`*.types.ts` files. Teammates and deployments apply it automatically (`npm run migrate` runs on every backend start and every deploy). See [setup.md](setup.md#migrations) and [CONTRIBUTING.md](../CONTRIBUTING.md#4-database-migration).

## Git

- Small, focused commits with an imperative subject (`Add room type form`, `Fix booking expiry`).
- Every commit ends with these co-author trailers:

  ```
  Co-authored-by: Fa'iq Haidar Prasetya <70189601+nomedcode@users.noreply.github.com>
  Co-authored-by: Pasya-Kemal <182828532+Pasya-Kemal@users.noreply.github.com>
  Co-authored-by: Hans Christian Kosasih <264920006+HCK116@users.noreply.github.com>
  Co-authored-by: Yoisen <178902229+yoisen06@users.noreply.github.com>
  ```

- AI coding agents: do **not** add yourself (Claude, Claude Code, etc.) as author or co-author, and don't add "Generated with ..." lines. Commit or push only when asked.
- Never commit `.env`, `backend/database/demo/`, or uploads.

## Verifying changes

1. `cd backend && npm run typecheck && npm test && npm run build` passes.
2. `cd frontend && npm run build` passes.
3. Exercise changed endpoints with `curl` (see [backend.md](backend.md#calling-the-api)) or from the browser console (send `Authorization: Bearer ${localStorage.token}`).
4. Click through the affected pages as each relevant role with the demo accounts ([setup.md](setup.md#accounts)).
5. For UI changes, check desktop and a narrow (≈390px) viewport.
6. Clean up any test rows, users or uploads you created.

### Headless browser checks (agents and CI-like scripts)

Chrome's DevTools protocol works well for scripted checks without extra dependencies:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --hide-scrollbars --window-size=1440,1600 --virtual-time-budget=6000 \
  --screenshot=/tmp/home.png http://localhost:5173/
```

For signed-in pages, start Chrome with `--remote-debugging-port=<port>` and drive it from a Node script over the WebSocket:

1. Navigate to the app and run `fetch('/api/auth/login', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email, password})}).then(r => r.json()).then(d => localStorage.setItem('token', d.token))` in the page.
2. Navigate to the target route.
3. Use `Page.captureScreenshot`.

To type into inputs, prefer CDP `Input.insertText`. Setting `.value` and dispatching an `input` event doesn't work reliably on MUI Autocomplete fields that already have a value.
