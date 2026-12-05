# HAxBRO database backup — Hatchable v320

Source project: `haxbro-ai-oybr` (version 320)
Captured: 2026-12-05

Files:
- `database/schema-v320.json`: complete schema snapshot for all 24 application tables, including columns, types, defaults, and indexes.
- `database/haxbro_public_traffic-v320.json`: complete 348-row snapshot of `haxbro_public_traffic`.

Row-count inspection at capture:
- `haxbro_public_traffic`: 348
- `haxbro_pro_codes`: 2
- All other 22 tables: 0 rows.

Important: `haxbro_pro_codes` contains redeemable PRO/PREMIUM codes. Their actual values are intentionally NOT committed to this currently public repository. The table schema is included in the schema snapshot, but those two code rows still require a secure/private backup after repository visibility is changed. No source project data was changed or deleted.
