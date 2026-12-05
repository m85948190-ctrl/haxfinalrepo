# Backup status — 2026-12-05

- Source Hatchable project: `proj_jNpD7XisX8ra` (HAxBRO AI), deployment v320.
- Source manifest: 370 non-virtual files, with source SHA-256 values and update timestamps in `HATCHABLE_SOURCE_MANIFEST.json`.
- Existing `transfer/` tree inherited from the earlier GitHub backup: 335 files. It is an older snapshot and must not be treated as an exact v320 mirror.
- Current v320 snapshots copied into `hatchable-v320/` (8 files):
  - `api/ai-chat.js`
  - `api/appmaker-ai-build.js`
  - `api/code-writer.js`
  - `api/kai/bing-search.js`
  - `public/index.html`
  - `public/script.js`
  - `public/app/index.html`
  - `public/app-maker-original/index.html`
- The source manifest shows 35 paths absent from the older `transfer/` tree; two of those are represented in the current snapshot folder. Many existing transfer files also have newer source revisions. A complete byte-for-byte v320 mirror is therefore NOT yet complete.
- Hatchable environment variables/secrets, database records, and uploaded storage objects are not part of this source-file mirror and need a separate secure migration.
- Do not deploy this branch as-is. First finish the source sync, then compare it against the destination Hatchable project and migrate with a backup and dry-run.
