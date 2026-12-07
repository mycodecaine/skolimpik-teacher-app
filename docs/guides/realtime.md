# Real-time (SignalR)

Read before touching `core/realtime` or merging pushed updates into a store.

- One service, `core/realtime/live-results.service.ts`, owns the `HubConnection` to `${apiBaseUrl}/hubs/live`, built with `.withAutomaticReconnect()`. The hub is anonymous: no token.
- Hub methods: `JoinSportsDay(sportsDayId)`, `LeaveSportsDay(sportsDayId)` (constants, not strings).
- Phones suspend apps. On `App` **pause**: stop the connection. On **resume**: start it, `JoinSportsDay` again, refetch the open screen once (heats or leaderboard), then flush the outbox. Do the same after an automatic reconnect.
- Merge pushed payloads into signal state. Don't refetch whole pages on every message.
- If a pushed change touches a result the teacher has an **unsaved draft** for, keep the draft and show "Changed by someone else". Never overwrite typed input silently.
- Show connection state as a small "Live" / "Reconnecting…" / "Offline" indicator.
