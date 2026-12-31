// -----------------------------------------------------------------------------
// The stop table (gtfs/) and the script that generates it.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import {
  fold,
  normalizeRoute,
  routeLabel,
  searchStops,
  stopByCode,
  stopsNear,
} from '../src/api/stops.js';
import {
  buildRoutes,
  buildStops,
  retiredKeys,
  reusedKeys,
  parseCsv,
  routeLabel as gtfsRouteLabel,
  zipEntries,
  buildQuiet,
} from '../scripts/update-stops.mjs';
import { NETWORK } from '../src/network.js';

test('a stop code gives its name, its position and its GTFS stop_ids', () => {
  const stop = stopByCode('1321');
  assert.equal(stop.name, '100 Street & 102 Avenue');
  assert.deepEqual(stop.ids, ['1321']);
  // An LRT platform is a stop of its own, one per direction.
  const platform = stopByCode('18761');
  assert.equal(platform.name, 'Churchill Station');
  assert.deepEqual(platform.ids, ['18761']);
  assert.deepEqual(platform.query, ['18761']);
  // No real time for the LRT: the platform reads the timetable.
  assert.equal(platform.scheduleOnly, true);
  assert.equal(stopByCode('1321').scheduleOnly, false);
  assert.equal(stopByCode(' 1321 '), stop);
  assert.equal(stopByCode('01321'), null);
  assert.equal(stopByCode('00000'), null);
});

test('route ids become the labels riders use', () => {
  assert.equal(routeLabel('523'), '523');
  // The real-time feeds name the route by its short name.
  assert.equal(routeLabel('201'), '201');
  // Its ids keep the zeros riders do not say.
  assert.equal(routeLabel('009'), '9');
  assert.equal(routeLabel('021R'), 'Capital');
  assert.equal(routeLabel('nope'), null);
  assert.equal(normalizeRoute(' 099 '), '99');
  assert.equal(normalizeRoute('0'), '0');
  assert.equal(normalizeRoute('r4'), 'R4');
});

test('a route id of the feed is looked up in the table only', () => {
  assert.equal(routeLabel('constructor'), null);
  assert.equal(routeLabel('toString'), null);
});

test('what a sister network says of its routes', (t) => {
  const own = { routeLabel: NETWORK.routeLabel, keepRouteZeros: NETWORK.keepRouteZeros };
  t.after(() => Object.assign(NETWORK, own));
  // Hamilton, Guelph: the table of the day first, then the one shipped.
  NETWORK.routeLabel = (id) => (id === '5829' ? '10' : null);
  assert.deepEqual(['5829', '523', 'nope'].map(routeLabel), ['10', '523', null]);
  // Rome: "05" and "5" are two lines.
  NETWORK.keepRouteZeros = true;
  assert.equal(normalizeRoute(' 05b '), '05B');
});

test('the stops near a point come closest first, within the radius', () => {
  const near = stopsNear({ lat: 53.544, lon: -113.489 }, 150);
  assert.ok(near.length > 0);
  assert.ok(near.every((stop) => stop.distance <= 150));
  assert.deepEqual(
    near.map((stop) => stop.distance),
    [...near.map((stop) => stop.distance)].sort((a, b) => a - b),
  );
  assert.ok(near.slice(0, 2).some((stop) => stop.code === '18761'));
});

test('the search matches every word of the query, or the code itself', () => {
  assert.deepEqual(
    // The two platforms of a station share a name, not a code.
    searchStops('churchill station').map((stop) => stop.code),
    ['18761', '18762'],
  );
  assert.equal(searchStops('1321')[0].code, '1321');
  assert.deepEqual(searchStops('   '), []);
  // The stops of the regional neighbours are not in the table: 1001 is the
  // ETS Abbottsfield Transit Centre, not St. Albert's nor Strathcona's.
  assert.equal(stopByCode('1001').name, 'Abbottsfield Transit Centre');
  assert.equal(stopByCode('A0001'), null);
  assert.equal(fold('Côte-des-Neiges'), 'cote des neiges');
});

test('the CSV parser handles quotes, commas in fields and a byte order mark', () => {
  const rows = parseCsv('﻿stop_id,stop_name\r\n1,"Main St, ""North"""\n2,Plain\n');
  assert.deepEqual(rows, [
    { stop_id: '1', stop_name: 'Main St, "North"' },
    { stop_id: '2', stop_name: 'Plain' },
  ]);
});

test('the stop table groups the platforms of a station under its code', () => {
  const rows = parseCsv(
    [
      'stop_id,stop_code,stop_name,stop_lat,stop_lon,location_type,parent_station',
      'S,3009,RIDEAU,45.4262,-75.6917,1,',
      'A,3009,RIDEAU A,45.4261,-75.6916,0,S',
      'B,3009,RIDEAU B,45.4263,-75.6918,0,S',
      'E,,RIDEAU ENTRANCE,45.4263,-75.6918,2,S',
      'X,0513,WOODROFFE / STRANDHERD,45.27,-75.75,0,',
      'Y,0513,STRANDHERD / WOODROFFE,45.27,-75.75,0,',
      'Z,,NO CODE,45,-75,0,',
    ].join('\n'),
  );
  const { stops, shared } = buildStops(rows, (row) => row.stop_name);
  assert.deepEqual(stops, [
    // No common parent: two places, two stops.
    ['0513-X', 'WOODROFFE / STRANDHERD', 45.27, -75.75, ['X'], ['X']],
    ['0513-Y', 'STRANDHERD / WOODROFFE', 45.27, -75.75, ['Y'], ['Y']],
    ['3009', 'RIDEAU', 45.4262, -75.6917, ['S', 'A', 'B'], ['S']],
  ]);
  assert.deepEqual(shared, { '0513': ['0513-X', '0513-Y'] });
  assert.equal(gtfsRouteLabel({ route_id: '1', route_short_name: '099' }), '99');
  // A network versioning its route_ids (ETS): the short name maps too.
  assert.deepEqual(
    buildRoutes([
      { route_id: '201-20786', route_short_name: '201' },
      { route_id: '201-20801', route_short_name: '201' },
      { route_id: '7', route_short_name: '7' },
    ]),
    { 7: '7', 201: '201', '201-20786': '201', '201-20801': '201' },
  );
  assert.equal(
    gtfsRouteLabel({ route_id: '2', route_short_name: '', route_long_name: 'Expo Line' }),
    'Expo Line',
  );
});

test('a new GTFS changes no key of the table and drops no stop', () => {
  const header = 'stop_id,stop_code,stop_name,stop_lat,stop_lon,parent_station';
  const first = buildStops(
    parseCsv(
      [
        header,
        '7,100,Alone,45.1,-75.1,',
        '8,200,East,45.2,-75.2,',
        '9,200,West,45.3,-75.3,',
        '10,300,Closed,45.4,-75.4,',
      ].join('\n'),
    ),
    (row) => row.stop_name,
  );
  const rows = parseCsv(
    [
      header,
      // A new code; a new name.
      '7,71000,Alone renamed,45.1,-75.1,',
      // Two descriptions of one stop, the new one first.
      '8_merged_22,72000,East new,45.2,-75.2,',
      '8_merged_11,200,East,45.2,-75.2,',
      // New stops: two with a code of the table, one with its own.
      '11,100,Other,45.5,-75.5,',
      '12,200,Third,45.6,-75.6,',
      '13,73000,New,45.7,-75.7,',
    ].join('\n'),
  );
  const second = buildStops(rows, (row) => row.stop_name, new Set(), first);
  assert.deepEqual(second.stops, [
    ['100', 'Alone renamed', 45.1, -75.1, ['7'], ['7']],
    ['100-11', 'Other', 45.5, -75.5, ['11'], ['11']],
    ['200-8', 'East', 45.2, -75.2, ['8', '8_merged_22', '8_merged_11'], ['8_merged_11']],
    // Not in the GTFS any more: as they were.
    ['200-9', 'West', 45.3, -75.3, ['9'], ['9']],
    ['200-12', 'Third', 45.6, -75.6, ['12'], ['12']],
    ['300', 'Closed', 45.4, -75.4, ['10'], ['10']],
    ['73000', 'New', 45.7, -75.7, ['13'], ['13']],
  ]);
  assert.deepEqual(second.shared, { 100: ['100-11'], 200: ['200-8', '200-9', '200-12'] });
  // The table it starts from is left alone.
  assert.deepEqual(first.shared, { 200: ['200-8', '200-9'] });
  // Run again, nothing moves; with other merged ids, the former ones go.
  const again = (next) => buildStops(next, (row) => row.stop_name, new Set(), second).stops;
  assert.deepEqual(again(rows), second.stops);
  const later = again(parseCsv(`${header}\n8_merged_33,72000,East,45.2,-75.2,`));
  assert.deepEqual(later[2], ['200-8', 'East', 45.2, -75.2, ['8', '8_merged_33'], ['8_merged_33']]);
});

test('a stop that keeps its code, name and place under a new stop_id is the same stop', () => {
  const table = {
    stops: [
      ['100', 'Main / First', 45.1, -75.1, ['7'], ['7']],
      ['200', 'Second', 45.2, -75.1, ['8'], ['8']],
    ],
  };
  const header = 'stop_id,stop_code,stop_name,stop_lat,stop_lon,location_type,parent_station\n';
  const build = (lines) => {
    const rows = parseCsv(header + lines);
    const { stops, shared } = buildStops(rows, (row) => row.stop_name, new Set(), table);
    return [
      stops.map(([key, , , , ids, query]) => [key, ids, query]),
      shared,
      retiredKeys(stops, rows),
    ];
  };
  const second = ['200', ['8'], ['8']];
  assert.deepEqual(build('70,100,Main & First,45.1005,-75.1,,'), [
    [['100', ['7', '70'], ['70']], second],
    {},
    ['200'],
  ]);
  const old = ['100', ['7'], ['7']];
  for (const [label, line] of [
    ['another name', '70,100,Elsewhere,45.1,-75.1,,'],
    ['111 m away', '70,100,Main / First,45.101,-75.1,,'],
    ['an entrance', '70,100,Main / First,45.1,-75.1,2,'],
    ['another code', '70,101,Main / First,45.1,-75.1,,'],
    ['two of them', '70,100,Main / First,45.1,-75.1,,\n71,100,Main / First,45.1,-75.1,,'],
    ['the stop_id of another stop', '8,100,Main / First,45.1,-75.1,,'],
  ]) {
    const [entries, , retired] = build(line);
    assert.deepEqual(entries[0], old, label);
    assert.ok(retired.includes('100'), label);
  }
});

test('a number given to another stop is listed, to check by hand', () => {
  const header = 'stop_id,stop_code,stop_name,stop_lat,stop_lon,location_type,parent_station\n';
  const known = [['100', 'Main / First', 45.1, -75.1, ['100'], ['100']]];
  // A thousandth of a degree of latitude is 111 m.
  for (const [line, expected] of [
    ['100,100,Main & First,45.104,-75.1,,', []],
    ['100,100,Main & First,45.105,-75.1,,', ['100']],
    ['100,100,Elsewhere,45.1008,-75.1,,', []],
    ['100,100,Elsewhere,45.101,-75.1,,', ['100']],
    ['200,200,Another,45.2,-75.1,,', []],
  ]) {
    const { stops } = buildStops(parseCsv(header + line), (row) => row.stop_name, new Set(), {
      stops: known,
    });
    assert.ok(
      stops.some(([key]) => key === '100'),
      'the key stays',
    );
    assert.deepEqual(reusedKeys(known, stops), expected, line);
  }
  assert.deepEqual(reusedKeys([], known), []);
});

test('a stop ETS removed is still known, and never proposed', () => {
  const removed = stopByCode('1212');
  assert.equal(removed.retired, true);
  assert.equal(stopByCode('1321').retired, false);
  // Without service for now, but in the GTFS: a stop like the others.
  assert.equal(stopByCode('1551').retired, false);
  assert.ok(!searchStops('1212').some((stop) => stop.code === '1212'));
  assert.ok(!searchStops(removed.name, { limit: 99 }).some((stop) => stop.code === '1212'));
  assert.ok(!stopsNear(removed, 100).some((stop) => stop.code === '1212'));
});

test('a platform added to a station of the table joins it, whatever its code', () => {
  const station = [
    'stop_id,stop_code,stop_name,stop_lat,stop_lon,location_type,parent_station',
    'S,10001,Terminal,44.1,-63.1,1,',
    'A,7601,Bay 1,44.11,-63.1,0,S',
    'B,,Bay 2,44.12,-63.1,0,S',
    'T,10002,Other terminal,44.5,-63.5,1,',
    'C,7701,Other bay,44.51,-63.5,0,T',
    // Two platforms of a parent that has no code.
    'P,4000,Platform 1,45.1,-75.1,0,U',
    'Q,4000,Platform 2,45.1,-75.1,0,U',
  ];
  const build = (lines, known) =>
    buildStops(parseCsv(lines.join('\n')), (row) => row.stop_name, new Set(), known);
  const of = (table) => Object.fromEntries(table.stops.map(([key, , , , ...ids]) => [key, ids]));
  const first = build(station);
  assert.deepEqual(of(first), {
    4000: [['P', 'Q'], ['U']],
    7601: [['A'], ['A']],
    7701: [['C'], ['C']],
    10001: [['S', 'A', 'B'], ['S']],
    10002: [['T', 'C'], ['T']],
  });
  assert.deepEqual(build(station, first), first);

  const second = build(
    [
      ...station,
      // Without a code, with the code of its station, with its own.
      'D,,Bay 3,44.13,-63.1,0,S',
      'E,10001,Bay 4,44.14,-63.1,0,S',
      'F,7605,Bay 5,44.15,-63.1,0,S',
      // The code of the platforms next to it.
      'R,4000,Platform 3,45.1,-75.1,0,U',
      // An entrance is no platform; the code alone does not make a stop a platform.
      'G,,Entrance,44.16,-63.1,2,S',
      'H,10001,Far away,46,-60,0,',
    ],
    first,
  );
  assert.deepEqual(of(second), {
    4000: [['P', 'Q', 'R'], ['U']],
    7601: [['A'], ['A']],
    7605: [['F'], ['F']],
    7701: [['C'], ['C']],
    10001: [['S', 'A', 'B', 'D', 'E', 'F'], ['S']],
    '10001-H': [['H'], ['H']],
    10002: [['T', 'C'], ['T']],
  });
  assert.deepEqual(second.shared, { 10001: ['10001-H'] });
  assert.equal(second.stops.find(([key]) => key === '10001')[1], 'Terminal');

  // A bay given a code later is a stop too; one moved to the other station leaves the
  // first; one closed stays, the feed may still name it.
  const third = of(
    build(
      station
        .filter((line) => !line.startsWith('C,'))
        .map((line) => line.replace('B,,Bay 2', 'B,7602,Bay 2').replace('0,S', '0,T')),
      first,
    ),
  );
  assert.deepEqual(third, {
    4000: [['P', 'Q'], ['U']],
    7601: [['A'], ['A']],
    7602: [['B'], ['B']],
    7701: [['C'], ['C']],
    10001: [['S'], ['S']],
    10002: [['C', 'T', 'A', 'B'], ['T']],
  });
});

test('the ZIP reader finds a deflated file in an archive', () => {
  const name = Buffer.from('stops.txt');
  const content = Buffer.from('stop_id\n1\n');
  const data = deflateRawSync(content);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(content.length, 22);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(content.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(0, 42);
  const centralOffset = local.length + name.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + name.length, 12);
  end.writeUInt32LE(centralOffset, 16);
  const zip = Buffer.concat([local, name, data, central, name, end]);
  const entries = zipEntries(zip);
  assert.equal(entries.get('stops.txt')().toString(), 'stop_id\n1\n');
  assert.throws(() => zipEntries(Buffer.alloc(40)), /Not a ZIP/);
});

test('the City of Edmonton Open Data Terms of Use travel with the data and every text', async () => {
  const { readFileSync } = await import('node:fs');
  const url = NETWORK.gtfs.termsUrl;
  assert.equal(
    url,
    'https://data.edmonton.ca/stories/s/City-of-Edmonton-Open-Data-Terms-of-Use/msh8-if28',
  );
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  for (const path of ['README.md', 'docs/en.md', 'docs/fr.md', 'NOTICE']) {
    assert.ok(read(path).includes(url), `${path} lacks the terms URL`);
  }
  for (const path of ['gtfs/stops.json', 'gtfs/routes.json', 'gtfs/quiet.json']) {
    assert.equal(JSON.parse(read(path)).terms, url, `${path} lacks the terms field`);
  }
  assert.ok(read('scripts/update-stops.mjs').includes('NETWORK.gtfs.termsUrl'));
});

test('the periods without any service, out of the calendar of the GTFS', () => {
  const week = (days) =>
    Object.fromEntries(
      ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(
        (day, index) => [day, days[index]],
      ),
    );
  const service = (service_id, days, start_date, end_date) => ({
    service_id,
    ...week(days),
    start_date,
    end_date,
  });
  const change = (date, service_id, exception_type) => ({ date, service_id, exception_type });
  const calendar = [
    service('week', '1111100', '20261221', '20270115'),
    service('weekend', '0000011', '20261221', '20270115'),
    // On the calendar, without any trip: no bus.
    service('empty', '1111111', '20261201', '20270131'),
  ];
  const trips = 'route_id,service_id,trip_id\n1,week,A\n1,weekend,B\n1,eve,C\n';
  const stopTimes = [
    '\uFEFFtrip_id,arrival_time,departure_time,stop_id',
    'A,06:10:00,06:11:00,1',
    'A,,,2',
    'A,25:20:00,25:20:00,3',
    'B, 7:00:00,07:00:30,1',
    'B,23:00:00,23:00:00,3',
    'C,05:00:00,05:00:00,1',
    'C,27:26:00,27:25:00,3',
    'UNKNOWN,01:00:00,47:00:00,3',
    '',
  ].join('\r\n');
  const build = (exceptions, more = {}) =>
    buildQuiet({ calendar, exceptions, trips, stopTimes, timeZone: 'America/Toronto', ...more });
  const quiet = build([
    change('20261225', 'week', '2'),
    // The evening before runs late: until 03:26 on January 1.
    change('20261231', 'week', '2'),
    change('20261231', 'eve', '1'),
    change('20270101', 'week', '2'),
    // Two days in a row, and the day before them runs late too.
    change('20270108', 'eve', '1'),
    change('20270109', 'weekend', '2'),
    change('20270110', 'weekend', '2'),
  ]);
  assert.deepEqual(quiet, {
    // What comes after January 15 is not said: no day of it is quiet.
    until: '20270131',
    periods: [
      { days: ['20261225'], from: '2026-12-25T06:20:00.000Z', to: '2026-12-26T12:00:00.000Z' },
      { days: ['20270101'], from: '2027-01-01T08:26:00.000Z', to: '2027-01-02T12:00:00.000Z' },
      {
        days: ['20270109', '20270110'],
        from: '2027-01-09T08:26:00.000Z',
        to: '2027-01-11T11:10:00.000Z',
      },
    ],
  });
  // A GTFS of calendar_dates.txt only, across the night the clocks go forward (March 14).
  const dates = ['20270313', '20270315'].map((date) => change(date, 'week', '1'));
  assert.deepEqual(build(dates, { calendar: [] }), {
    until: '20270315',
    periods: [
      { days: ['20270314'], from: '2027-03-14T06:20:00.000Z', to: '2027-03-15T10:10:00.000Z' },
    ],
  });
  // The times of March 14 count from 12 hours before its noon, 23:00 the day before.
  const spring = build(
    ['20270313', '20270314', '20270316'].map((date) => change(date, 'week', '1')),
    { calendar: [], stopTimes: 'trip_id,arrival_time,departure_time\nA,01:00:00,02:00:00' },
  );
  assert.equal(spring.periods[0].from, '2027-03-14T06:00:00.000Z');
  // Two timetables, a day apart.
  const apart = [
    service('week', '1111111', '20270101', '20270103'),
    service('weekend', '1111111', '20270105', '20270107'),
  ];
  assert.deepEqual(build([], { calendar: apart }).periods, [
    { days: ['20270104'], from: '2027-01-04T06:20:00.000Z', to: '2027-01-05T12:00:00.000Z' },
  ]);
  assert.deepEqual(build([], { calendar: [service('week', '1111111', '20270101', '20270107')] }), {
    until: '20270107',
    periods: [],
  });
});
