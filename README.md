# FleetHound
See [the audit and roadmap](docs/roadmap.md).

## Run the fictional local inspection demo

From the repository root, run `python3 -m http.server 8765 --bind 127.0.0.1`. Open `http://127.0.0.1:8765/` and select **Start Inspection**. Try asset **SL-014**, fail an item with a note, then select **Manager** to find the flag and search the history. Use fictional notes only; records are stored in the browser, not Supabase.

- Logic checks: `node --test tests/inspection.test.mjs`.
- Browser smoke test: with Playwright and Chromium installed and the server running, run `node tests/browser-smoke.cjs`.
