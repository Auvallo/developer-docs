# Offline simulator format 1

The local `community-edition` candidate takes one UTF-8 JSON object on standard input and returns an array on standard output. It has no HTTP routes, MQTT connection or physical output. Its format version is independent of [HTTP v1](rooms-v1.md).

With the built `auvallo-simulator` executable on your path, run this from the documentation root in PowerShell.

```powershell
Get-Content -Raw fixtures/simulator.json | auvallo-simulator
```

## Input

The [sample batch](fixtures/simulator.json) has `format: 1`, exactly two Room keys in `limits` with integer caps from 0 to 100, and an array of independent `cases`. Give each case a string `id`, a `mode` of `simulate` or `shadow`, a `before` state and ordered `events`. An optional `topic` string is descriptive. Keep expectations outside the input. Unknown case fields and invalid events fail the batch.

The state uses the same two Room keys. Each Room records `level` (0–100), `mute` (boolean) and `source` (a Source key or null). Shared fields are `playing` (boolean), `link` (`online` or `offline`), `owner` (an Agent key or null) and `epoch` (a nonnegative integer).

| Event examples | Effect in simulate mode |
| --- | --- |
| `level kitchen 50`, `mute kitchen true` | Clamp the target level or set mute independently. |
| `play kitchen local-1`, `stop kitchen`, `leave kitchen` | Route or disconnect a Room. Playback continues while any Room has a Source. |
| `join patio kitchen` | Set Patio to the quieter level within its cap before routing Kitchen's Source. |
| `group-delta 5` | Adjust both Rooms sharing a Source, carrying unclipped targets across successive deltas. |
| `lease-expired`, `reconnect agent-b 8` | Lose control, then restore it only with a newer epoch. |
| `request r1 stop patio` | Remember the request ID across retries and outages in this case. |
| `late-command agent-a 7 stop patio`, `guest-denied stop patio` | Check the current owner and epoch, or model a denied action. |
| `observe kitchen 35`, `fade-complete` | Record a marker in the input without changing state. |

## Reading the output

Each result contains `id`, final `state`, case `outcome` and ordered `writes`. A simulated write requires an online owner and a changed value. Shadow mode preserves the entire starting state.

| Sample case | Outcome | Final Kitchen level | Writes |
| --- | --- | --- | --- |
| `cap` | `applied` | 40 | `[["kitchen","level",40]]` |
| `observe` | `observed` | 35 | `[]` |
