# UGC Growth — préparation de la bêta (2026-12-28)

## Release candidate — not enabled in production by default

- Frontend: release/ugc-beta-readiness-20261228, based on the complete local checkpoint and the newer main sidebar.
- Worker: digitalia-prog/ugc-growth-video-worker, release/ugc-beta-capture-20261228.
- Keep the existing worker deployment and local testing route until the new worker is verified.
- Deploy the candidate worker to the existing V190 staging service and verify /normalize-capture with an authenticated, path-scoped one-time ticket. Never expose the worker secret or Redis credentials to browser code.
- Confirm the existing Vercel environment configuration matches the worker origin:
  NEXT_PUBLIC_VIDEO_WORKER_URL=https://ugc-growth-video-worker-staging-v190.up.railway.app
- Only after worker validation, enable NEXT_PUBLIC_UGC_DIRECT_CAPTURE_PRODUCTION=1 for the frontend deployment. Until then direct capture on ugcgrowth.io fails closed. Rebuild the frontend after any public environment variable changes.
- The production extension 0.1.14 targets https://www.ugcgrowth.io. Keep the existing local test extension separately; do not distribute the production extension until direct capture is verified.

## Acceptance checks

- Instagram individual Reel and YouTube individual video: explicit toolbar click, real audio and visual signal, transfer to UGC Growth, normalized playback, analysis, accurate partial-analysis/error indications. Keep source tab active while recording.
- Status window never inserted into captured video. Check on Chrome/macOS and Windows; no REC/ERR toolbar badge. Check in-page waiting banner in French and English.
- Silent, corrupt, missing-audio, >90 MiB and >185 s captures rejected; no AI request during normalization.
- Logged-out, expired/reused ticket, quota exhausted, and worker unavailable cases fail closed.
- Meta and TikTok use the existing import flow (not the direct tab-capture implementation); independently test source verification and partial-result labels.
- Agency report and colored responsive sidebar; favicon; confirm actual deployment status and test sign-in and analysis with a beta account.
- Preserve the previous deployment and the backup/ugc-travail-complet-20261228-222033 branch for rollback.

Note: production accepts both exact UGC Growth HTTPS origins; the extension opens the canonical www host to avoid redirects during capture transfer.
