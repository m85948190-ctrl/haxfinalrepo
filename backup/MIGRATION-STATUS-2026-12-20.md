# HAxBRO Hatchable migration status — 2026-12-20

Source of truth: Hatchable project `XHAxBROd` (`haxbro`), version **1485**.

## Code and asset sync

- Synced the current contents of all **371 text/source files** from Hatchable into the repository root in this migration snapshot.
- Reused the five existing video blobs for `public/haxbro-ui-ambient.mp4` and `public/kai-videos/{idle,searching,thinking,typing}.mp4`.
- The following six binary files remain absent from the repository snapshot and require their original bytes before the migration can be called complete:
  - `public/haxbro-landing-cinematic.mp4`
  - `public/media/haxbro-robot-face.webp`
  - `public/media/haxbro-robot-humanoid.jpg`
  - `public/media/monolith-detail.jpg`
  - `public/media/monolith-hero.jpg`
  - `public/media/monolith-interior.jpg`
- Hatchable's generated `AGENTS.md` is virtual and was not copied as a stored project file.

## Database

- Current schema snapshot: `database-schema-v1485.json` (24 tables).
- Compared with the older schema backup, `haxbro_public_traffic` now includes `id` and `created_at` columns.
- **Database rows have not been migrated.** The existing repository is public; do not place visitor identifiers, user records, private codes, chat data, or other row-level data in it. The old `database-inventory.json` describes the earlier v320 prototype and is not a current row-count inventory.

## Deployment

- No Hatchable deployment or production-site changes were made during this repository migration.
- The live Hatchable project remains the source of truth until the missing binary assets and a secure database destination are handled.
