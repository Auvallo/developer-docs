# Auvallo developer docs

Local candidate for review. The examples use synthetic Rooms and a simulated Source. The `community-edition` candidate includes only the offline simulator. The HTTP and MQTT sections describe an integration target. These examples need no running service, broker or audio equipment.

## Follow one Room change

Kitchen starts at 35. A client requests 50. The Room limit is 40, so an applied command reports 40. A shadow run leaves Kitchen at 35.

1. [HTTP v1 and MQTT Room mapping](rooms-v1.md) follows the request, the resulting state and a stale retry. See [HTTP](fixtures/http.json) and [MQTT](fixtures/mqtt.json) for two ways to express the same change.
2. [Simulator format 1](simulator-v1.md) runs that change in two independent cases using [one input file](fixtures/simulator.json).

Run `node --test` here with Node.js 24. This checks agreement between the fixtures offline. It does not exercise a running controller, broker or simulator.

## Related repositories

| Repository | Use |
| --- | --- |
| `community-edition` | Run the two-Room simulator |
| `sdk-js` | Supply a transport for Site reads and Room commands |
| `home-assistant-mqtt` | Map Room commands, discovery and state to MQTT messages |

## Reusing the documentation

The documentation and example fixtures use [CC BY 4.0](LICENSE). Credit the Auvallo developer docs, link to the version you used and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and identify any changes.
