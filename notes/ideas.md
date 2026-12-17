# Ideas

Features and ideas for mk-kit that are not on the board yet. Promote one with `mk-board add <column> "..."`.

- 2026-09-11 22:25 — The 'SQLite service / Parse-like backend' idea (2026-09-11) was weighed and dropped in favour of @mk-kit/server + the dashboard's SQLite console: a network SQLite service turns its strength (embedded, one file) into a slower Postgres; PocketBase already exists for the BaaS case.
- 2026-09-14 12:19 — MkTree: a public way to expand/collapse a node from outside (expand() is private; the expanded flag only seeds objects new to the previous input, walked by reference). mk-drive's folder tree rebuilds the whole chain with fresh objects to open a deep-linked folder — 2026-09-14, client/src/app/shared/folder-tree.ts
