# Individual guest QR links (2026-12-29)

- Single photos reserve a unique capture ID before upload. The QR links to that capture's share page rather than the event gallery; the same ID is used for upload, queued retries, and gallery registration.
- Photo strips use the same individual share page when their record is available or queued, with the actual uploaded image URL as fallback if share registration fails. The event gallery remains a separate action on the individual page.
- Pending links provide a reload button, and per-capture pages bypass the old local image cache. Late QR renders and upload status updates cannot overwrite a subsequent review.
- Validation: focused upload, share, print and layout-contract unit tests passed (93). A wider check passed 303 of 323 tests in a partial checkout; 20 artwork tests were blocked by assets missing from the test checkout. Physical iPad and phone scan still required.
- Release: isolated guest-capture QR fix preview; production unchanged pending review.

- Codex project skill (2026-12-09): Added `skills/kiosk-flow-qa/SKILL.md` for capture, preview, share, reset, and operator launch checks. Existing theme-builder and overlay-maker skills were preserved. Physical camera, printer, QR, and kiosk-lock checks still require device verification when relevant.
- Christmas strip layout revision (2026-11-02): Removed the leftover empty footer by spreading three equal photo openings down the full strip. The template has no banner, text, or penguins.
- Christmas strip revision (2026-11-02): Removed the banner and penguin footer, completed the third icy frame, and aligned all six transparent openings to canonical print slots.

- Christmas for Kids overlays (2026-11-02): Added matching transparent polar-bear and icy-frame portrait and landscape overlays. The bear sits in the lower corner and may overlap the photo opening edge.
- Christmas for Kids minimal strip (2026-11-09): Added the clean 4x6 double-column strip to the catalog and template manifest with matching canonical six-slot geometry.
- Elf Scout overlay/template set (2026-11-09): Added six transparent portrait and landscape overlays, six single-photo templates, and three duplicated 2x6 strip templates to Christmas for Kids. Both copies use canonical six-slot geometry; artwork is banner-free.
- Christmas theme (2026-11-02): Added portrait and landscape idle, photo-choice, background, and Thank You art to the approved Christmas catalog.
- Wedding theme packs (2026-11-09): Added reusable Eucalyptus Garden and Minimal Botanical wedding records with orientation-specific screens, overlays, and print templates.
- Photo booth overlay-maker skill (2026-10-30): Added canonical dimensions, transparent slot rules, duplicate-strip geometry, and banner guidance.
- Photo booth theme-builder skill (2026-11-02): Added the reusable theme workflow for matched screen art and invisible responsive hotspots.

- Saved catalog migration (2026-11-09): Local and remote saved Christmas for Kids themes now adopt missing built-in overlays and templates while honoring assets explicitly removed by the user. The app-shell cache was bumped to v86 so existing booths receive the migration. Four focused theme/catalog tests pass.

# Build status

- Current goal: Restore arrow controls for photo frames.
- Done: Previous and next arrows cycle through available frames and No frame.
- In progress: Production verification.
- Next steps: Check the controls with the live camera.
- Known bugs/blockers: Physical camera verification remains pending.
- Important decisions: Reuse the existing frame cycling behavior. All 320 unit tests pass.

- Current goal: Align Elf Scout overlays with the photo edges.
- Done: Set the six built-in Elf Scout photo slots to full canvas so artwork layers over the entire photo.
- In progress: Release verification.
- Next steps: Check live camera appearance.
- Known bugs/blockers: Existing saved theme overrides may retain earlier slot coordinates.
- Important decisions: Use the same full-canvas geometry in preview and capture.

- Current goal: Remove the white matte from Christmas for Kids overlays.
- Done: Made near-white neutral pixels transparent in the four single-photo PNG overlays and refreshed thumbnails.
- In progress: Validate and release.
- Next steps: Verify the live booth preview.
- Known bugs/blockers: Physical device verification remains pending.
- Important decisions: Preserve slot geometry and the existing rendering layers.

- Current goal: Keep the booth readiness panel compact.
- Done: The readiness check now starts collapsed as one row. Expand it to access all checks and controls.
- In progress: None.
- Validation: All 320 unit tests and the focused browser check passed, including the collapsed default.
- Next steps: None.
- Release: Commit `804fbfb` is deployed to Cloudflare Pages. Production serves the collapsed panel and app shell v112.
- Known bugs/blockers: Upload configuration and sample QR generation cannot confirm a real guest upload. Physical camera and speaker checks require the device.
- Important decisions: Use the existing event service and QR generator. Start the camera and play sound only when the operator chooses.

- Tablet and external display viewers (2026-12-15): Enlarged portrait previews and narrowed the action column on wide displays. Chrome simulated four sizes with Retake and Done visible. Physical device verification remains pending.

- Deployment automation (2026-12-01): Added a GitHub Actions workflow to deploy the `main` branch to Cloudflare Pages and support manual runs. It skips with a clear notice until the repository has the one-time `CLOUDFLARE_API_TOKEN` secret.

- Double-strip template text (2026-12-01): Adding text to a double-column print template creates matching left/right boxes. Wording and typography stay linked, and dragging either box keeps both in the same relative position on their strips. App-shell cache bumped to v104.

- Template editor preview refinement (2026-12-01): Template text preview now composites sample portraits through the selected template's photo slots before foreground artwork, and zero-percent text positions survive normalization and reload. App-shell cache bumped to v103.

- Current goal: Make the under-eye lift respond to its 0–10 control range.
- Done: The under-eye processor now uses the full control range while retaining its correction cap and feathered mask.
- In progress: None.
- Next steps: Review the result with a real camera capture.
- Validation: `git diff --check` passed. Production returns HTTP 200 and serves cache `v107` with the corrected under-eye scale. Automated tests and physical-camera review were not run.
- Release: Commit `5b08085` was pushed to `main` and deployed to Cloudflare Pages at `66912ccc.decemeberbooth.pages.dev`.
- Known bugs/blockers: Physical camera preview and print quality still need device verification.
- Important decisions: Keep Natural as the default and retain the existing under-eye correction cap.

- Face smoothing release (2026-12-11): Commit `df2334f` mapped the 0–12 control to full GPU and fallback smoothing strength. Production serves app-shell cache `v106`. Physical camera review remains pending.

- Saved-event capture settings release (2026-11-29): Guest capture preferences now restore per saved event across devices using timestamped snapshots in `/api/events`. Zoom and camera selection remain device-local. Unit suite passed (317/317); focused browser check passed (1/1). Commit `492b5f3` shipped in production deployment `cafdcc31-4821-40a5-9f28-179819cfca85`, app-shell cache v100.
- Template text editor (2026-12-01): Added an asset-library workflow to add, position, and style dynamic event text fields on print templates and single-photo overlays. Supports event names, couple and birthday names, company names, and dates, with font family, size, weight, color, and alignment controls. App-shell cache bumped to v102.

- Thanksgiving theme (2026-11-25): Added the Harvest Afterglow booth theme with portrait and landscape idle, photo-choice, live-preview background, share, and thank-you artwork. The editable welcome title/prompt and artwork hotspot behavior use existing app roles. App-shell cache bumped to v96.
- Family Thanksgiving theme (2026-11-25): Added Harvest Pals with matching portrait and landscape idle, photo-choice, live-preview background, share, and thank-you artwork. Storybook fox and hedgehog illustrations contain no squirrels; the editable welcome copy and visible start hotspot use existing app roles. Screen-focused Thanksgiving themes can be selected without a print overlay. App-shell cache bumped to v97.

- Current goal: Make the built-in holiday booth sounds gentler and describe them accurately.
- Done: Reworked holiday fallback cues into softer, lower-register chimes; changed the editor label from “theme palette” to “built-in tones”. Keep artwork start prompts unobstructed with transparent touch targets by default; assets can opt into a visible button with `variant: "button"`.
- In progress: None.
- Validation: Focused sound tests pass (9/9); live production editor displays “Using built-in holiday tones” for the generated fallback cues.
- Release: Commit `9d47470` is pushed to `main`; Cloudflare Pages production deployment `6c2c4b3f-c6d7-4368-b547-0bcab0057e3a` is active. Production serves app-shell cache `v98`.
- Known bugs/blockers: Listening quality still needs feedback from the Mac and iPad speakers. Physical iPad artwork behavior still needs device verification.
- Important decisions: Keep the existing Web Audio fallback; uploaded theme sounds remain available for replacement.
- Done: Guest-screen and event-text settings remain grouped under Event Setup. Event Assets category controls now use a flatter layout. Wedding setup appears beside Themes only when a wedding theme is selected. Theme picker defaults to Recently Used and records selections on this device; categories browse the remaining catalog.
- In progress: Validate and release transparent artwork touch targets.
- Known bugs/blockers: Physical iPad behavior still needs device verification.
- Important decisions: Custom idle screen buttons are invisible touch targets by default; assets can opt into a visible button with `variant: "button"`.
- Validation: Pending for transparent artwork touch targets.
- Release: Pending.

- Christmas for Kids overlay refinement (2026-11-02): Added matching transparent portrait and landscape icy frames with the polar bear in the lower corner. The bear may overlap the photo opening edges, and the openings now use most of each frame.

- Current goal: Keep staff print previews in sync with the selected session or photo orientation.
- Done: Expanded queue cards now drive the main preview from that photo's layout and orientation override; collapsed cards return the preview to session defaults. Focused staff-print browser checks pass (2/2).
- In progress: Validate this preview behavior in the full unit suite and release it.
- Next steps: Verify orientation changes on the deployed staff print queue with a real queued photo.
- Known bugs/blockers: Production iPad printer output still needs device verification.
- Important decisions: Keep the existing Cloudinary upload and print-queue path; do not queue local blob URLs.
- Production target: Cloudflare Pages project `decemeberbooth`, branch `main`, `https://decemeberbooth.pages.dev/`.
- Face tracking performance (2026-10-28): Moved MediaPipe inference into a module worker, capped scheduling at about 3.3 frames/second, downsized analysis frames to 320px, and kept preview processing nonblocking with a fallback when worker support or loading fails. Focused tracker tests pass (2/2); focused browser checks pass (2/2). Full suite currently has one unrelated setup-picker assertion failure; physical camera/iPad performance remains unverified.
- Beauty engine fix (2026-10-28): Corrected the lazy import from the booth renderer to `scripts/beauty/engine.mjs`; included in this release. Full suite now passes 301/301.
- Gallery typography (2026-10-27): Gallery headings use Montserrat and body text uses Inter regardless of booth theme font settings; theme colors and logos still apply. Focused gallery browser checks pass locally and on production (3/3 each). Full suite is 300/301 with the known unrelated Halloween manifest fixture failure. Commit `8b12b22` is pushed to `main` and active on Pages Production (`a1bed870`).

- Kiosk launch (2026-10-30): The setup launch action starts the guest booth and requests browser full screen; returning to Admin exits full screen. Documented that device locking still requires the OS kiosk feature, such as iPad Guided Access.
- Halloween choices and share preview (2026-10-31): Added transparent caption-frame portrait and landscape overlays to both built-in Halloween theme packs, so each offers multiple frame choices. The frame picker closes and hides when a capture enters final/share preview. Full unit suite passes (294 passed, 9 skipped); the focused Playwright test is blocked here because the sandbox cannot bind its local test server (`EPERM` on `127.0.0.1:4321`).

- Browser regression investigation (2026-11-08): Updated export checks for `{ previewUrl, blob }` JPEG results and compared filter parity against a JPEG reference with matching canvas settings. Selected Halloween portrait previews by asset source, limited the pizza renderer check to pizza artwork, and updated Cheer migration counts for the retained tea-party assets. Kiosk coverage now opens Share before clicking Launch; guest interaction checks wait for actionable controls and measure settled geometry with a fixed theme. The swipe fixture disables remote sync and waits for capture readiness before injecting frames. No application runtime files changed. Validation: 85 browser tests passed, 18 existing tests skipped, zero failures; all 303 unit tests passed. The swipe check also passed three consecutive isolated runs. Browser verification used `PLAYWRIGHT_EXECUTABLE_PATH=/usr/bin/chromium`. Release path: Cloudflare Pages Git integration deploys pushes to `main`; a local `CLOUDFLARE_API_TOKEN` is not required. The release preserves the latest Christmas for Kids production changes.
- Christmas for Kids (2026-11-02): Added a separate kid-friendly Christmas theme with portrait and landscape idle, photo-choice, camera background, and Thank You screens. Start and photo-choice hit targets align with the illustrated controls; the Start target uses the existing hotspot press feedback. Transparent portrait and landscape single-photo overlays and 4x6 print templates with two identical 2x6 strips are included. Photo apertures are transparent and use canonical strip geometry; the templates have no banner.

- Browser-fix production release (2026-11-08): Integrated the browser fixes with the latest production Christmas for Kids assets. All 304 unit tests passed. All 85 active browser cases passed across the release run and startup recheck, with 18 pre-existing skips; a transient socket reset affected the initial mobile startup request, and all three startup viewports passed on rerun. Release uses the existing Cloudflare Pages Git integration on `main`, which does not need a token in the local environment.
