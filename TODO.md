# TODO

## Next patch

- Migration review minors: see `_lots/migration-reviews/w12-gladys-edmonton-transit-r1.md`.
- 2026-12-08 — Logo: permitted; https://www.edmonton.ca/conditionsofuse ('Trade Marks': the City logo, crest and banner are registered trademarks of the City; no ban on use, content licensed for personal non-commercial use unmodified); logo = https://www.edmonton.ca/themes/coe_edmontonca/images/interface/coe-logo.svg (header of https://www.edmonton.ca, ETS being a City service); holder the City of Edmonton read there; card moved to the south-east corner (title).

Next patch: a feed refused with another 4xx than 401 or 403 (except 404, 408, 410), or by a redirect to another host, must count as refused (src/api/realtime.js:140, see gladys-rome-transit); since 2026-12-31 08:22 UTC the feed holds copies without a vehicle at the scheduled time shown as tracked live (903 of 87,822), not covered by CLAUDE.md:132 and TODO.md:10; labels of the routes 460, 071, CapRep and F1 lost from the table; the manifest says tracked live for the old trigger, which starts at the scheduled time for the LRT

Next patch: states Gladys refuses (it is restarting) count as failed reads of ETS (`pollDevice`, no `PublishError` as in gladys-ttc)

- A failure of 4 or 5 minutes is read as one of 7: after an error of the server the pauses of `src/api/http.js` are 1, 2, then 4
  minutes. The approaches crossed meanwhile are lost, as in 0.1.7.
- `npm run update-stops` lists the numbers ETS gave to another stop ("To check by hand"): their devices read the new stop.

Next patch: minors E1, E2 and E4 of _lots/hors-lot/review-tables2-r3.md (src/status.js:85 and :196, a test for a removed stop then a feed down)

## Real time completed with the timetable (2026-12-31)

- **Neither `skipsStops` nor `listsEveryStop`**: 19 reads (2026-12-30 23:20 to 12-31 07:52
  UTC). A stop left out by a detour is SKIPPED in the feed, and no stop still ahead of the
  vehicle was missing from a trip.
- **Copies of a trip**: of 217,276 calls due within the hour, 19,271 were a bus the feed
  lists twice, 4,040 of them at another minute (22.6 min apart at most). The update with a
  vehicle is the one shown (`withoutCopies`).
- **`src/scenes/triggers.js`**: `departure_approaching` keeps starting by the timetable at
  the LRT platforms, as it did in 0.1.5; the new trigger needs the choice "also scheduled".
- **Known limits**: a scheduled departure may be a bus that does not run (nothing in the
  feed says so). `delay` is wrong on 0.7 % of the calls with a vehicle: only the colour of a
  late bus in the widget uses it.
- Not verified: the text of the City of Edmonton Open Data Terms of Use (its page needs a
  browser).
