# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [0.1.8] - 2026-12-31

### Fixed

- A short failure of ETS no longer empties the devices nor loses events. They show 999 or "Unknown" after
  about 3 minutes, three failed reads in a row at least; it was after three failed reads, one minute when
  the refresh interval is 30 seconds. "Departure approaching" and "Departure approaching (choice)" forget
  the thresholds crossed meanwhile only after 5 minutes without a good read.
- "Line status changed" starts, once, for a line that went down or came back while ETS was not answering,
  or while its alerts were too old, at the first good read. Such an event was lost after three failed
  reads, or as soon as the alerts were too old.
- A device on a stop ETS removed: the status line gives the number of the stop, and still says what is
  left to add, or why another device cannot be read.
- "Stop removed from the ETS timetable" shows only when that is the cause, not during a failure of ETS or
  of the timetable service.

## [0.1.7] - 2026-12-31

### Fixed

- 9 stops ETS removed from its timetable (1212, 1404, 1405, 3132, 4569, 11316, 22665, 22994 and 23556) are no longer proposed by "Find a stop" nor near your home. A device on one of them stays,
  and says that ETS removed the stop, instead of "The timetable service (Transitous) is not
  answering".

## [0.1.6] - 2026-12-31

### Security

- `ws` 8.23.4 in the lock (GHSA-rx28-c24h-x234, memory exhaustion through retained buffers;
  dependency of the integration SDK).

### Added

- The timetable (Transitous) completes the real time: the buses ETS does not announce
  yet are listed too, marked "~". A stop no longer says "no departure" (999) when a bus
  is due: 999 now means no departure, neither tracked nor scheduled. Each stop asks
  Transitous once every half hour.
- Scene trigger "Departure approaching (choice)": the choice of the departures that
  count, tracked live only or also scheduled. The scenes made with "Departure
  approaching" keep working unchanged: the buses tracked live, the LRT by its timetable.
- Scene variables "Tracked live (yes/no)" and "Tracked or scheduled", for both
  triggers and for "Read the next departures", which also gets "Following one tracked
  live".

### Changed

- Stop list of December 31: 65 stops added, 5 renamed, none removed.
- "Read the next departures", the widget and the devices give a scheduled departure
  when no tracked bus comes before it. The action fails when the list may miss the
  route asked for, instead of answering "0 departure".
- "Departure approaching" starts once per passage of a bus and number of minutes, even
  when the estimate swings (a loop that comes back starts it again); never for a bus
  already gone. An event Gladys refuses is sent once more.

### Fixed

- "No departure" (999) at a stop where a bus was due within the hour.
- Some buses, on a detour, were listed without their route.
- A bus ending its trip at the stop was listed as a departure.
- A feed ETS stopped updating kept showing its last departures: after 10 minutes the
  stops say so.
- A timetable that does not answer or does not cover today is said: "(incomplete
  list)", or "departures unknown".
- The logs hold neither the name of the house nor those of the stops.
- Requests failing together no longer double the pause of a source each time.
- A feed withdrawn, moved or refused is said as such, and read again after 5 minutes to
  an hour.

## [0.1.5] - 2026-12-10

### Fixed

- Line status widget: the title showed "[object Object]".

## [0.1.4] - 2026-12-08

### Changed

- Cover: the official logo of City of Edmonton (with its trademark notice)

## [0.1.3] - 2026-12-03

### Security

- `ws` 8.23.1 in the lock (GHSA-37g9-w4hg-h9qr, memory exhaustion from unbounded pong replies; dependency of the integration SDK).

## [0.1.2] - 2026-11-24

### Changed

- Integration SDK 0.16 (no change for the devices).
- Declared for Canada only (`countries: ["CA"]`): the Gladys catalog of an
  instance located elsewhere no longer lists it in its browse views (the
  search still finds it). Requires Gladys 5.3.0 or later.

## [0.1.1] - 2026-10-13

### Changed

- Shared tooling of the LM1LC3N7 Gladys integrations: CI on Node 22 and 24 with `npm audit`, Release workflow driven by this changelog, GitHub Releases from its sections, grouped Dependabot updates.
- Gladys integration SDK 0.15: poll-frequency and batch validation of the discovered devices, state heartbeat, the SDK fake Gladys for the tests.

## [0.1.0] - 2026-10-11

### Added

- First version, derived from gladys-calgary-transit (Calgary Transit).
- Next departures of every ETS stop, without any key or account: real time
  from the ETS GTFS-Realtime feed for the buses, the timetable from
  Transitous for the LRT platforms.
- Status of the Capital, Metro and Valley LRT lines, from the ETS service
  alerts.
- The closest stops suggested from the house location.
- Stop search by name or number, in the stop list shipped with the image.
- Dashboard widgets, scene triggers and scene actions (Gladys 5.1.0+).

[Unreleased]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.8...HEAD
[0.1.8]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.7...v0.1.8
[0.1.7]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.6...v0.1.7
[0.1.6]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/LM1LC3N7/gladys-edmonton-transit/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/LM1LC3N7/gladys-edmonton-transit/releases/tag/v0.1.0
