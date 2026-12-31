// -----------------------------------------------------------------------------
// What the devices show when the feeds go wrong: an alerts feed that cannot be
// told from "no alert" (empty, no header, stale) is never "Normal", and a
// source that keeps failing leaves "Unknown" / 999 on screen, not the last
// values (review r1, I1 and I2).
// -----------------------------------------------------------------------------

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from './helpers/fakeGladys.js';
import { restoreFetch, stubFetch } from './helpers/stubFetch.js';
import { alertsFeed, lineAlert } from './helpers/fixtures.js';
import { encodeFeed } from './helpers/gtfsRealtimeEncoder.js';
import { normalizeConfig } from '../src/config.js';
import { pollDevice } from '../src/devices/index.js';
import { clearPollSchedule } from '../src/devices/pollSchedule.js';
import { clearStateCache } from '../src/devices/stateCache.js';
import { clearReadings } from '../src/devices/readings.js';
import {
  clearOutages,
  OUTAGE_AFTER_FAILURES,
  OUTAGE_AFTER_MS,
  recordReadFailure,
  recordReadSuccess,
  setOutageListener,
} from '../src/devices/outage.js';
import {
  createStopBlueprint,
  NO_DATA_SUMMARY,
  NO_DEPARTURE_MINUTES,
  REMOVED_STOP_SUMMARY,
} from '../src/devices/stop.js';
import { clearSceneMemory } from '../src/scenes/triggers.js';
import { clearRealtimeCache, STALE_FEED_SECONDS } from '../src/api/realtime.js';
import { GtfsRealtimeDecodeError } from '../src/api/gtfsRealtime.js';
import { clearPauses } from '../src/api/http.js';
import { fetchLineStatus, LINE_STATUS } from '../src/api/lines.js';
import { describeStatus } from '../src/status.js';
import { NETWORK } from '../src/network.js';

const TRIPS = new URL(NETWORK.realtime.tripUpdatesUrl).pathname;
const ALERTS = new URL(NETWORK.realtime.alertsUrl).pathname;
const LINES_ID = 'transit-lines:network';
const STOP_ID = 'transit-stop:1321';

const config = normalizeConfig({ stops: '1321', language: 'fr', max_departures: 2 });

function createdGladys() {
  const gladys = createFakeGladys();
  gladys.devices = [
    { external_id: LINES_ID, name: 'ETS – LRT', params: [] },
    {
      external_id: STOP_ID,
      name: 'Bus stop',
      params: [
        { name: 'stop_code', value: '1321' },
        { name: 'routes', value: '' },
      ],
    },
  ];
  return gladys;
}

const lastText = (gladys, feature) =>
  gladys.published.filter((entry) => entry.featureExternalId === feature).at(-1)?.text;
const lastState = (gladys, feature) =>
  gladys.published.filter((entry) => entry.featureExternalId === feature).at(-1)?.state;

/** Poll a device as if its interval had elapsed. */
async function poll(gladys, externalId) {
  clearPollSchedule();
  return pollDevice(gladys, { external_id: externalId }, config).then(
    () => 'ok',
    (err) => err,
  );
}

beforeEach(() => {
  clearPollSchedule();
  clearStateCache();
  clearReadings();
  clearSceneMemory();
  clearRealtimeCache();
  clearOutages();
  setOutageListener(null);
});
afterEach(() => {
  restoreFetch();
  setOutageListener(null);
});

test('the summary of a stop ETS removed says it, not "no data right now"', () => {
  const summary = (id, language) =>
    createStopBlueprint({ id, routes: [], name: null }).outageStates(createFakeGladys(), {
      language,
      max_departures: 1,
    })[0].text;
  assert.equal(summary('1212', 'fr'), REMOVED_STOP_SUMMARY.fr);
  assert.equal(summary('1212', 'en'), REMOVED_STOP_SUMMARY.en);
  assert.equal(summary('1321', 'fr'), NO_DATA_SUMMARY.fr);
});

// --- I1: an alerts feed that says nothing is not "Normal" ---------------------

test('an empty alerts body is refused, never read as "no alert"', async () => {
  stubFetch({ [ALERTS]: new Uint8Array(0) });
  await assert.rejects(fetchLineStatus(config), (err) => {
    assert.ok(err instanceof GtfsRealtimeDecodeError);
    assert.match(err.message, /empty/);
    return true;
  });
});

test('an alerts feed without a header timestamp is refused', async () => {
  stubFetch({ [ALERTS]: encodeFeed({ timestamp: 0 }) });
  await assert.rejects(fetchLineStatus(config), /header timestamp/);
});

test('a header alone (the real empty feed) is "every line normal"', async () => {
  stubFetch({ [ALERTS]: alertsFeed([]) });
  const status = await fetchLineStatus(config);
  assert.ok(status.lines.every((line) => line.status === LINE_STATUS.NORMAL));
});

test('an alerts feed older than 10 minutes makes every line unknown, even with alerts', async () => {
  const nowMs = Date.UTC(2026, 11, 8, 12);
  const nowSeconds = nowMs / 1000;
  stubFetch({ [ALERTS]: alertsFeed([lineAlert('capital')], nowSeconds - STALE_FEED_SECONDS - 1) });
  const stale = await fetchLineStatus(config, { now: nowMs });
  assert.ok(stale.lines.every((line) => line.status === LINE_STATUS.UNKNOWN && !line.message));

  restoreFetch();
  stubFetch({ [ALERTS]: alertsFeed([lineAlert('capital')], nowSeconds - STALE_FEED_SECONDS + 30) });
  const fresh = await fetchLineStatus(config, { now: nowMs });
  assert.equal(fresh.lines.find((line) => line.id === 'capital').status, LINE_STATUS.DISRUPTED);
});

test('disrupted, then an empty body: no "Normal" published, no "restored" scene', async () => {
  const gladys = createdGladys();
  const blue = `${LINES_ID}:line_capital_status`;
  stubFetch({ [ALERTS]: alertsFeed([lineAlert('capital')]) });
  assert.equal(await poll(gladys, LINES_ID), 'ok');
  assert.equal(lastText(gladys, blue), 'Perturbé');

  restoreFetch();
  stubFetch({ [ALERTS]: new Uint8Array(0) });
  assert.ok((await poll(gladys, LINES_ID)) instanceof GtfsRealtimeDecodeError);
  assert.equal(lastText(gladys, blue), 'Perturbé');
  assert.deepEqual(gladys.sceneEvents, []);
});

test('disrupted, then a stale feed: "Inconnu" published, no "restored" scene after it', async () => {
  const gladys = createdGladys();
  const blue = `${LINES_ID}:line_capital_status`;
  stubFetch({ [ALERTS]: alertsFeed([lineAlert('capital')]) });
  await poll(gladys, LINES_ID);

  const twoDaysAgo = Math.floor(Date.now() / 1000) - 2 * 86_400;
  restoreFetch();
  stubFetch({ [ALERTS]: alertsFeed([], twoDaysAgo) });
  assert.equal(await poll(gladys, LINES_ID), 'ok');
  assert.equal(lastText(gladys, blue), 'Inconnu');

  // Back to a fresh feed without the alert: the hole hides when it ended.
  restoreFetch();
  stubFetch({ [ALERTS]: alertsFeed([]) });
  await poll(gladys, LINES_ID);
  assert.equal(lastText(gladys, blue), 'Normal');
  assert.deepEqual(gladys.sceneEvents, []);
});

// --- I2: a source that keeps failing -------------------------------------------

test('an outage starts at the third failure in a row, or 5 minutes after the first', () => {
  assert.equal(OUTAGE_AFTER_FAILURES, 3);
  assert.deepEqual(recordReadFailure('a', null, 0), { entered: false, inOutage: false });
  assert.deepEqual(recordReadFailure('a', null, 1), { entered: false, inOutage: false });
  assert.deepEqual(recordReadFailure('a', null, 2), { entered: true, inOutage: true });
  assert.deepEqual(recordReadFailure('a', null, 3), { entered: false, inOutage: true });

  recordReadFailure('b', null, 0);
  assert.equal(recordReadFailure('b', null, OUTAGE_AFTER_MS - 1).entered, false);
  recordReadSuccess('b');
  recordReadFailure('b', null, OUTAGE_AFTER_MS);
  // A success in between starts the count again.
  assert.equal(recordReadFailure('b', null, OUTAGE_AFTER_MS + 1).inOutage, false);

  recordReadFailure('c', null, 0);
  assert.equal(recordReadFailure('c', null, OUTAGE_AFTER_MS).entered, true);
});

test('a stop whose feed keeps failing shows 999, no route and "no data", then recovers', async () => {
  const gladys = createdGladys();
  let reports = 0;
  setOutageListener(() => {
    reports += 1;
  });
  const now = Math.floor(Date.now() / 1000);
  const trips = encodeFeed({
    timestamp: now,
    entities: [
      {
        tripUpdate: {
          trip: { tripId: 'T1', routeId: '523' },
          stopTimeUpdates: [{ stopId: '1321', departure: { time: now + 125 } }],
        },
      },
    ],
  });
  stubFetch({ [TRIPS]: trips });
  assert.equal(await poll(gladys, STOP_ID), 'ok');
  assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), 2);
  assert.equal(lastText(gladys, `${STOP_ID}:departure_1_route`), '523');

  restoreFetch();
  const calls = stubFetch({ [TRIPS]: { status: 503, body: 'down' } });
  clearRealtimeCache();
  // Two failures: the last values stand (one timeout must not blank a board).
  await poll(gladys, STOP_ID);
  await poll(gladys, STOP_ID);
  assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), 2);
  assert.equal(reports, 0);
  // The third: unknown everywhere, and the status line told.
  const err = await poll(gladys, STOP_ID);
  assert.ok(err instanceof Error);
  assert.equal(calls.length, 1, 'the paused source is not asked again');
  assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), NO_DEPARTURE_MINUTES);
  assert.equal(lastState(gladys, `${STOP_ID}:departure_2`), NO_DEPARTURE_MINUTES);
  assert.equal(lastText(gladys, `${STOP_ID}:departure_1_route`), '');
  assert.equal(lastText(gladys, `${STOP_ID}:departures`), NO_DATA_SUMMARY.fr);
  assert.equal(reports, 1);
  const published = gladys.published.length;
  await poll(gladys, STOP_ID);
  assert.equal(gladys.published.length, published, 'the unknown states are published once');

  // The status line names it; every created device down is not "connected".
  const status = describeStatus(gladys, config);
  assert.equal(status.connected, true, 'the lines device still reads');
  assert.match(status.message.fr, /prochain essai/);
  assert.match(status.message.fr, /1 appareil/);

  // Back: real values again, and the status line told.
  restoreFetch();
  stubFetch({ [TRIPS]: trips });
  clearPauses();
  assert.equal(await poll(gladys, STOP_ID), 'ok');
  assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), 2);
  assert.equal(reports, 2);
  assert.doesNotMatch(describeStatus(gladys, config).message.fr, /prochain essai/);
});

test('every created device in outage: the integration is not "connected"', async () => {
  const gladys = createdGladys();
  stubFetch({ [TRIPS]: { status: 503, body: 'down' }, [ALERTS]: { status: 503, body: 'down' } });
  for (let i = 0; i < OUTAGE_AFTER_FAILURES; i += 1) {
    await poll(gladys, STOP_ID);
    await poll(gladys, LINES_ID);
  }
  assert.equal(lastText(gladys, `${LINES_ID}:line_capital_status`), 'Inconnu');
  assert.equal(lastText(gladys, `${LINES_ID}:line_capital_message`), '');
  const status = describeStatus(gladys, config);
  assert.equal(status.connected, false);
  assert.match(status.message.en, /Every device shows/);
});

test('a line outage drops the scene memory: no event across the hole', async () => {
  const gladys = createdGladys();
  stubFetch({ [ALERTS]: alertsFeed([lineAlert('capital')]) });
  await poll(gladys, LINES_ID);
  restoreFetch();
  stubFetch({ [ALERTS]: { status: 503, body: 'down' } });
  for (let i = 0; i < OUTAGE_AFTER_FAILURES; i += 1) await poll(gladys, LINES_ID);
  restoreFetch();
  stubFetch({ [ALERTS]: alertsFeed([]) });
  clearPauses();
  assert.equal(await poll(gladys, LINES_ID), 'ok');
  assert.equal(lastText(gladys, `${LINES_ID}:line_capital_status`), 'Normal');
  assert.deepEqual(gladys.sceneEvents, []);
});

// --- A frozen TripUpdates feed is an outage, not a board (from the HSR) -------

test('a TripUpdates feed frozen for hours, or undated, is never shown as "in 5 min"', async () => {
  const gladys = createdGladys();
  const now = Math.floor(Date.now() / 1000);
  const tripsAt = (timestamp) =>
    encodeFeed({
      timestamp,
      entities: [
        {
          tripUpdate: {
            trip: { tripId: 'T1', routeId: '523' },
            stopTimeUpdates: [{ stopId: '1321', departure: { time: now + 330 } }],
          },
        },
      ],
    });
  stubFetch({ [TRIPS]: tripsAt(now) });
  assert.equal(await poll(gladys, STOP_ID), 'ok');
  assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), 5);
  const published = gladys.published.length;

  // Six hours old, its bus still "in 5 min": refused at every read, and the
  // third makes the outage visible.
  for (const [label, feed] of [
    ['frozen', tripsAt(now - 6 * 3600)],
    ['just past the limit', tripsAt(now - STALE_FEED_SECONDS - 60)],
    ['undated', tripsAt(undefined)],
  ]) {
    clearOutages();
    restoreFetch();
    stubFetch({ [TRIPS]: feed });
    clearRealtimeCache();
    const first = await poll(gladys, STOP_ID);
    assert.ok(first instanceof Error, label);
    assert.match(
      first.userMessage.en,
      label === 'undated' ? /not dated/ : /not been updated for \d+ min/,
    );
    if (label === 'frozen') {
      assert.equal(gladys.published.length, published, 'nothing published from it');
      assert.match(first.userMessage.fr, /plus mis à jour depuis 360 min/);
    }
    await poll(gladys, STOP_ID);
    await poll(gladys, STOP_ID);
    assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), NO_DEPARTURE_MINUTES, label);
    assert.equal(lastText(gladys, `${STOP_ID}:departures`), NO_DATA_SUMMARY.fr, label);
  }

  // Nine minutes old is still real time; and the board comes back.
  clearOutages();
  restoreFetch();
  stubFetch({ [TRIPS]: tripsAt(now - 9 * 60) });
  clearRealtimeCache();
  assert.equal(await poll(gladys, STOP_ID), 'ok');
  assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), 5);
});

// --- A revocable licence: the City may withdraw the feeds without notice ------

test('a withdrawn TripUpdates feed (404, 410, empty) shows the outage, never old values', async () => {
  const now = Math.floor(Date.now() / 1000);
  const trips = encodeFeed({
    timestamp: now,
    entities: [
      {
        tripUpdate: {
          trip: { tripId: 'T1', routeId: '523' },
          stopTimeUpdates: [{ stopId: '1321', departure: { time: now + 330 } }],
        },
      },
    ],
  });
  for (const [label, answer] of [
    ['404', { status: 404, body: '<html>Not Found</html>' }],
    ['410', { status: 410, body: '' }],
    ['empty', new Uint8Array(0)],
  ]) {
    const gladys = createdGladys();
    clearOutages();
    clearPollSchedule();
    clearStateCache();
    clearRealtimeCache();
    restoreFetch();
    stubFetch({ [TRIPS]: trips });
    assert.equal(await poll(gladys, STOP_ID), 'ok', label);
    assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), 5, label);

    restoreFetch();
    stubFetch({ [TRIPS]: answer });
    // An empty body would let the last good read stand in for 5 minutes:
    // forget it, as 5 minutes later.
    clearRealtimeCache();
    const first = await poll(gladys, STOP_ID);
    assert.ok(first instanceof Error, label);
    if (label !== 'empty') {
      assert.match(first.userMessage.en, /feed is gone \(withdrawn or moved\)/, label);
      assert.match(first.userMessage.fr, /a disparu \(retiré ou déplacé\)/, label);
    }
    await poll(gladys, STOP_ID);
    await poll(gladys, STOP_ID);
    assert.equal(lastState(gladys, `${STOP_ID}:departure_1`), NO_DEPARTURE_MINUTES, label);
    assert.equal(lastText(gladys, `${STOP_ID}:departure_1_route`), '', label);
    assert.equal(lastText(gladys, `${STOP_ID}:departures`), NO_DATA_SUMMARY.fr, label);
    assert.match(describeStatus(gladys, config).message.fr, /1 appareil/, label);
  }
});

test('a withdrawn alerts feed makes every line unknown, never "Normal"', async () => {
  const gladys = createdGladys();
  stubFetch({ [ALERTS]: alertsFeed([]) });
  assert.equal(await poll(gladys, LINES_ID), 'ok');
  assert.equal(lastText(gladys, `${LINES_ID}:line_capital_status`), 'Normal');
  restoreFetch();
  stubFetch({ [ALERTS]: { status: 410, body: 'Gone' } });
  for (let i = 0; i < OUTAGE_AFTER_FAILURES; i += 1) await poll(gladys, LINES_ID);
  for (const line of NETWORK.lines) {
    assert.equal(lastText(gladys, `${LINES_ID}:line_${line.id}_status`), 'Inconnu', line.id);
    assert.equal(lastText(gladys, `${LINES_ID}:line_${line.id}_message`), '', line.id);
  }
  assert.deepEqual(gladys.sceneEvents, []);
});
