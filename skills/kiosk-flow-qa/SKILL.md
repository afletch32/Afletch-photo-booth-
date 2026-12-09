---
name: kiosk-flow-qa
description: Use when changing the guest booth capture, preview, sharing, reset, or operator launch flow.
---

# Kiosk flow QA

1. Inspect the state transitions and existing modules/tests before changing the flow. Preserve the vanilla stack, explicit runtime context, and modular app composition.
2. Trace idle → capture → review → share → reset, including cancel, camera denial, upload failure, and repeated capture. Prevent stale async results from changing a later capture/session.
3. Keep guest actions touch-friendly and legible on phone/tablet; keep operator controls separate from guest actions. Preserve stable `/share/{captureId}` links and `/api/gallery` as the gallery source.
4. Run the narrow tests and `npm test`; perform a rendered browser check when available. Camera hardware, printing, QR scans, and iPad Guided Access require explicit physical-device verification.
5. Report the exact simulated/browser/device coverage. Never present browser mocks as physical camera or printer verification.

