# FleetHound
See [the audit and roadmap](docs/roadmap.md).

## Run the fictional local inspection demo

From the repository root, run `python3 -m http.server 8765 --bind 127.0.0.1`. Open `http://127.0.0.1:8765/` and select **Start Inspection**. Try asset **SL-014**, fail an item and enter a comment on that row, then select **Manager** to find the flag and search the history. Use fictional notes only; records are stored in the browser, not Supabase.

- Logic checks: `node --test tests/inspection.test.mjs`.
- Browser smoke test: with Playwright and Chromium installed and the server running, run `node tests/browser-smoke.cjs`.

## Print demo labels

On the demo dashboard select **Print QR Labels**, or open **Printable QR labels** from the inspection screen. Print on ordinary paper to rehearse with fictional equipment. For a phone scan, use an isolated test address the phone can actually reach, then generate and print from that address. Labels printed from localhost will not open the computer’s demo on a separate phone. Do not use these demo forms for real inspections.

For the QR browser test, install Playwright, Chromium, `pngjs` and `jsqr` in the test environment, then run `node tests/qr-browser.cjs` with the local server running. The encoder and license are bundled in `demo/vendor/`; generating labels in the app does not call an external service.
