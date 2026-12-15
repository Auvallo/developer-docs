import assert from 'node:assert/strict';
import test from 'node:test';
import http from './fixtures/http.json' with { type: 'json' };
import mqtt from './fixtures/mqtt.json' with { type: 'json' };
import batch from './fixtures/simulator.json' with { type: 'json' };

const { read, post, applied, retry } = http;

test('HTTP v1 applies a capped level once and rejects the stale retry', () => {
  assert.equal(http.path, '/api/v1/sites/lab');
  assert.equal(read.site, 'lab');
  assert.deepEqual(post, { revision: read.revision, room: 'kitchen', action: 'level', value: 50 });
  assert.equal(read.shadow, false);
  assert.deepEqual(applied.body.limits, read.limits);
  assert.equal(read.limits.kitchen, 40);
  assert.equal(read.snapshot.kitchen.level, 35);
  assert.equal(applied.status, 200);
  assert.equal(applied.body.site, read.site);
  assert.notEqual(applied.body.revision, read.revision);
  assert.equal(applied.body.outcome, 'applied');
  assert.deepEqual(applied.body.snapshot.kitchen, { ...read.snapshot.kitchen, level: 40 });
  assert.deepEqual(applied.body.writes, [['kitchen', 'level', 40]]);
  assert.deepEqual(retry, {
    status: 409,
    body: { ...applied.body, outcome: 'stale', writes: [] },
  });
});

for (const outcome of ['applied', 'observed', 'blocked']) {
  test(`HTTP v1 advances the Site revision with no writes (${outcome})`, () => {
    const { read: before, post: request, response, retry: replay } = http.noWrites[outcome];
    const level = (outcome === 'applied' ? applied.body : read).snapshot.kitchen.level;
    if (outcome === 'applied') assert.equal(before.revision, applied.body.revision);
    assert.equal(typeof before.revision, 'string');
    assert.ok(before.revision.trim());
    assert.equal(before.shadow, outcome === 'observed');
    assert.equal(before.snapshot.link, outcome === 'blocked' ? 'offline' : 'online');
    assert.equal(before.snapshot.kitchen.level, level);
    assert.deepEqual(request, { revision: before.revision, room: 'kitchen', action: 'level', value: 40 });
    assert.equal(response.status, 200);
    assert.equal(response.body.outcome, outcome);
    assert.deepEqual(response.body.writes, []);
    assert.equal(response.body.snapshot.kitchen.level, level);
    assert.equal(typeof response.body.revision, 'string');
    assert.ok(response.body.revision.trim());
    assert.notEqual(response.body.revision, request.revision);
    assert.deepEqual(replay, {
      status: 409,
      body: { revision: response.body.revision, outcome: 'stale', writes: [] },
    });
  });
}

test('MQTT uses the same Site and Room and reports the effective level as text', () => {
  const root = `auvallo/${read.site}/${post.room}`;
  assert.deepEqual(mqtt.post, {
    revision: read.revision,
    action: 'home-assistant',
    topic: `${root}/level/set`,
    payload: `${post.value}.0`,
  });
  assert.deepEqual(mqtt.messages, [
    { topic: `${root}/level/state`, payload: String(applied.body.snapshot.kitchen.level), retain: true },
    { topic: `${root}/playback/state`, payload: 'PLAY', retain: true },
    { topic: `${root}/availability`, payload: 'online', retain: true },
  ]);
});

test('format 1 compares the same input in both modes without embedded answers', () => {
  const before = read.snapshot;
  const events = [`${post.action} ${post.room} ${post.value}`];
  assert.deepEqual(batch, {
    format: 1,
    limits: read.limits,
    cases: [
      { id: 'cap', mode: 'simulate', before, events },
      { id: 'observe', mode: 'shadow', before, events },
    ],
  });
});
