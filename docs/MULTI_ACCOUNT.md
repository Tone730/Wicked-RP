# Multiple Discord accounts

Wicked RP detects Discord, Discord PTB, Discord Canary, and Discord
Development when they are running. Each client can be signed into a
different account.

Click an account button to switch: Wicked RP connects that client,
reads the account name from the RPC READY dispatch (no tokens), shows
`Client — Display Name (@username)`, saves it as the selected client,
and reapplies your current presence to that account. Presence can apply
to the selected account or all connected accounts.

Note: Discord assigns IPC pipes (discord-ipc-0..9) in the order clients
open. If two clients were opened in an unusual order, reconnect after
opening them in your preferred order and verify the account label shown
before applying presence.
