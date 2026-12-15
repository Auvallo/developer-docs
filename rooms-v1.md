# Room control over HTTP v1 and MQTT

Local integration reference. The simulator has its [own input format](simulator-v1.md). The paths below require a controller. Neither this repository nor the simulator serves them.

## HTTP v1

Always identify a Room by both Site and Room key. For example, `lab/kitchen` and `other/kitchen` are independent. The reference accepts `lab`, `other` or `site-` followed by 16 lowercase hexadecimal digits. Rooms are `kitchen` and `patio`.

| Method and path | Result |
| --- | --- |
| `GET /api/v1/sites/{site}` | Read the Site, including `revision`, `canControl`, `shadow`, `limits` and `snapshot`. |
| `POST /api/v1/sites/{site}` | Submit one command as `Content-Type: application/json`. Read the returned Site, `outcome` and ordered `writes`. |
| `GET /api/v1/sites/{site}/messages` | Read discovery and state as an array of `{topic, payload, retain}` objects. |

Read the Site first. If `canControl` is false, keep controls read-only. Copy the Site's `revision` into the command exactly as received. The [HTTP examples](fixtures/http.json) show complete POST bodies, selected response fields and abbreviated revisions.

| `action` | `room` | `value` and effect |
| --- | --- | --- |
| `level` | Required | Integer 0–100. Caps at `limits[room]` and preserves mute. |
| `mute` | Required | Boolean. Repeating the same value produces no write. |
| `play` | Required | Omit value. A disconnected Room joins the other Room if routed. Otherwise it selects `local-1`. |
| `stop` | Required | Omit value. Disconnects this Room only. |
| `home-assistant` | From topic | Send `topic` and `payload` strings as described below. |

Check `snapshot[room]` for the resulting level, mute and Source. Each write is `[room, field, resultingValue]`. If no online Agent holds control, a live Room command returns `blocked`.

### When a Room command produces no writes

Every HTTP 200 response to a Room command above returns a new Site revision, even when `writes` is empty. **Use the returned revision for the next command in that Site**, including commands for a different Room. Treat revisions as opaque strings.

The three `noWrites` examples in [the HTTP fixture](fixtures/http.json) each request Kitchen level 40. Check `outcome` and `snapshot.kitchen.level` to see what happened.

| Starting conditions | Outcome | Confirmed level |
| --- | --- | --- |
| Kitchen is already at 40 after the capped request. | `applied` | 40 |
| Kitchen is at 35 and shadow mode is on. | `observed` | 35 |
| Kitchen is at 35 and the Agent is offline. | `blocked` | 35 |

In the first example, the command uses `r2` and returns `r3`. Repeating the same POST with `r2` immediately returns HTTP 409 and the current revision `r3`.

### Handling errors

A stale revision returns 409 with `outcome: "stale"`, current Site state and no writes. Review that state before sending another command. After a timeout or 503, read the Site again to determine whether the change took effect. Access failures return 401 or 403. Invalid commands return 400, oversized bodies 413 and unsupported content types 415.

## MQTT mapping for HTTP v1

The topic root is `auvallo/{site}/{room}`. The Site in the topic must match the HTTP Site. The [MQTT example](fixtures/mqtt.json) shows an alternative POST to the same Site and the resulting Room subset of the messages array. The controller models messages locally. It does not publish to a broker.

| Suffix | Payload string |
| --- | --- |
| `level/set` | Whole percentage 0–100, optionally followed by a decimal point and zeros. `"50.0"` is valid. `"050"` and `"50.5"` are invalid. |
| `playback/set` | `PLAY` or `STOP`, uppercase |
| `level/state` | Effective level such as `"40"` |
| `playback/state` | `PLAY` when transport is playing and this Room has a Source, otherwise `STOP` |
| `availability` | `online` when the link is online with an owner, otherwise `offline` |

Retain state, availability and discovery. Send commands without retention. Discovery uses `homeassistant/{type}/auvallo_{site}_{room}_{field}/config` with a JSON string payload. The `number` entity controls `level` up to the Room limit. The `switch` controls `playback`. Both wait for confirmed state. Mute has no MQTT mapping here.
