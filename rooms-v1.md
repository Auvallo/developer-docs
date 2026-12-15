# Room control over HTTP v1 and MQTT

Local integration reference. The simulator has its [own input format](simulator-v1.md). The paths below require a controller. Neither this repository nor the simulator serves them.

## HTTP v1

Always identify a Room by both Site and Room key. For example, `lab/kitchen` and `other/kitchen` are independent. The reference accepts `lab`, `other` or `site-` followed by 16 lowercase hexadecimal digits. Rooms are `kitchen` and `patio`.

| Method and path | Result |
| --- | --- |
| `GET /api/v1/sites/{site}` | Read the Site, including `revision`, `canControl`, `shadow`, `limits` and `snapshot`. |
| `POST /api/v1/sites/{site}` | Submit one command as `Content-Type: application/json`. Read the returned Site, `outcome` and ordered `writes`. |
| `GET /api/v1/sites/{site}/messages` | Read discovery and state as an array of `{topic, payload, retain}` objects. |

Use the [HTTP exchange](fixtures/http.json) as a worked example. It shows selected response fields, abbreviated revisions and a complete POST body. Read the Site first. If `canControl` is false, keep controls read-only. Copy the opaque Site revision into the command. Use the returned revision for the next change, even if there were no writes.

| `action` | `room` | `value` and effect |
| --- | --- | --- |
| `level` | Required | Integer 0–100. Caps at `limits[room]` and preserves mute. |
| `mute` | Required | Boolean. Repeating the same value produces no write. |
| `play` | Required | Omit value. A disconnected Room joins the other Room if routed. Otherwise it selects `local-1`. |
| `stop` | Required | Omit value. Disconnects this Room only. |
| `home-assistant` | From topic | Send `topic` and `payload` strings as described below. |

A 200 response can mean `applied`, `observed` in shadow mode or `blocked` without an online Agent holding control. Check `snapshot[room]` for the resulting level, mute and Source. Each write is `[room, field, resultingValue]`. An empty list can also mean the requested value was already in effect.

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
