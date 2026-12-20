# Wicked RP Round 3

New functionality:

- **Targeted IPC switching** — custom Discord IPC client connects to a
  specific `discord-ipc-N` pipe per client, so switching accounts does not
  get stuck on whichever Discord opened first. Each client keeps its own
  pipe + account identity from READY.
- Profile tags, search, and folders.
- Backup/restore bundles with SHA-256 checksum.
- Diagnostics export (clients, accounts, pipes, profile count).
- Tray quick-switch account menu model.
- Notification center entries.
- Weekly schedule view.
- Bulk import of share codes (one per line).
