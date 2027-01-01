# Multiple Discord accounts

Wicked RP detects Discord, Discord PTB, Discord Canary, and Discord
Development. Each client can be signed into a different account; the real
display name and @username are read from the RPC READY dispatch (no tokens)
and shown on its account card with avatar, pipe, and sync state.

- Tick several accounts to send presence to all of them at once.
- Click a card to make it primary (profile card / default switch target).
- **Only this** selects just that account. **Select all connected** ticks
  every connected account. **Apply to ALL** overrides selection.
- Per account: Apply here, Clear here, and a presence-profile assignment.
- Deselecting an account clears presence there. Presence never lands on
  an unselected account.
- Switched accounts inside a Discord client? Hit **Resync account names**
  for a fresh READY read.
- Same account on two clients shows a duplicate warning — log into a
  different account in PTB/Canary for distinct presence.

Discord assigns IPC pipes (discord-ipc-0..9) in the order clients open.
Wicked RP claims pipes one client at a time and dedupes by user id, so
each card is a distinct account; verify the label before applying.
