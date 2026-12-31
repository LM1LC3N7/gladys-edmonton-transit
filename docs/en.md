# ETS Edmonton

The **next ETS departures** (bus in real time, LRT timetable) and the
**status of the LRT lines** near your home, in Gladys.

This integration is not affiliated with Edmonton Transit Service nor the City
of Edmonton.

## Get started in 3 steps

No technical knowledge is needed, and no account: there is **nothing to
create, no key**.

1. **Check the address of your house in Gladys**: _Settings → Houses_. The
   house must have a position on the map. The integration uses it to find the
   stops near you. The position stays in your Gladys.
2. **Install the integration** from the integration catalog, and accept the
   access to the house location. Open its configuration page and press
   **Save**, without filling anything in.
3. Open the **Discover** tab of the integration. The 3 stops closest to your
   home are offered there, with their name and the direction of their routes,
   e.g. "ETS – 100 Street & 102 Avenue (411 → Downtown | Macewan, 523 →
   Downtown)", as well as the **ETS – LRT** device. Press **Add** on each one
   you want.

That's it. You now get the **next departures** at each stop and the status of
the LRT lines.

The message at the top of the configuration page always tells you what to do
next. For example: "Ready: 3 stops and the lines to add. Open the Discover
tab…".

Device names start with **ETS –**, so they are easy to find in the device
list of Gladys. You can rename them freely in Gladys.

### Showing the departures on the dashboard

1. Open the dashboard, then press **Edit**.
2. Add a widget and choose **ETS departures**.
3. Choose the stop, then save.

The **ETS line status** widget is added the same way.

Departures tracked in real time are green. Scheduled times carry a **~** and
are grey: "~12 min" means "scheduled in 12 minutes". When something is missing
from the list, the card says it under the departures.

## Where the departures come from

- **Buses**: the ETS real-time predictions, read every minute for all your
  stops at once.
- **LRT** (Capital, Metro and Valley lines): ETS publishes no prediction for
  them. Their platforms show the **timetable**. An LRT platform is a stop of its
  own, one per direction ("Churchill Station" has two).
- **Buses not announced yet**: ETS announces a bus only shortly before it leaves. The
  next ones come from the **timetable** of the stop (grey, with a **~**). A bus shows
  once: as soon as it is tracked, its prediction replaces the scheduled time. A bus
  late to leave its first stop goes off the list 30 seconds after its scheduled time,
  and comes back once ETS tracks it. A cancelled trip, a stop a bus skips (a detour), a
  bus gone by early and a bus ending its trip at your stop are not shown.
- **The timetable, the directions and the stop descriptions** come from
  Transitous, a free community service. Each of your stops asks it once every
  half hour (48 requests a day); a stop with a route filter at a busy terminal
  asks up to three times more, to find a rare route. The suggested stops and
  those you search are asked about once a day. A restart of the integration asks
  again.
- **If the timetable does not answer**, or does not cover today, the tracked
  buses still show, with "(incomplete list)" in the summary. If no tracked bus is
  coming either, the stop says that the departures are unknown, never a wrong "no
  departure". The timetable is asked again a few minutes later, then ever less often
  while the failure lasts (6 hours apart at most). A stop refused while the others are
  answered is asked again after 5 minutes, then 10, 20 and 30.

### When ETS stops answering

A failed read changes nothing on the devices. After about 3 minutes (3 failed reads in a
row at least), they show 999 and an empty route (stops), `Unknown` (LRT lines), never
the last known departures; the status line and the widgets say why. A line that went
down or came back meanwhile starts its scenes at the first good read. After more than 5
minutes, "Departure approaching" does not announce late the thresholds crossed
meanwhile. A feed dated more than 10 minutes ago counts as a failed read. A feed ETS no
longer serves (HTTP 404 or 410) or refuses (401, 403) is said as such, and read again
after 5 minutes, 10, 30, then once an hour, until it comes back.

## Watching other stops (work, school…)

For a stop far from home:

1. At the bottom of the configuration page, press **Find a stop**. Type a
   street, a station or the stop number, e.g. "Churchill" or "100 Street 102
   Avenue".
2. The answer lists the stops with their number and the direction of their
   routes, e.g. `1321 — 100 Street & 102 Avenue (411 → Downtown | Macewan,
523 → Downtown)`.
3. Copy the number (`1321`) in **Stops**, save, then add the stop in the
   **Discover** tab.

The number is the one written on every ETS stop sign.

### Going further

The **Stops** field accepts several numbers separated by commas, a route
filter after `@` and a name after `:`.

| Entry                  | Meaning                                |
| ---------------------- | -------------------------------------- |
| `1321`                 | every route calling at stop 1321       |
| `1321@523`             | route 523 only                         |
| `1321@523\|411`        | routes 523 and 411                     |
| `1321@523:Bus to work` | route 523, displayed as "Bus to work"  |
| `18761@Capital`        | the Capital Line at Churchill, one way |

## What each device holds

**Stop:**

- **Next departure**, **Departure 2**…: the minutes to wait. 999 means no
  departure is coming.
- **Next departure route**…: the route ("9", "523", "Capital" for the LRT).
- **Next departures**: a summary, e.g. `523 3 min · 411 ~25 min` ("~":
  scheduled, not tracked).

**LRT:** for each line (Capital, Metro, Valley), a **status** (`Normal`,
`Disrupted`, `Notice` or `Unknown`) and the **message** of the ETS alert. No
service, reduced service or major delays are a disruption; a detour or any
other announcement is a notice. Elevators and escalators, and the alerts
about a single station, do not change the status of a line.

## Scenes

**Triggers:**

- **Departure approaching**: a bus **tracked live** gets under 1, 2, 3, 5, 10 or
  15 minutes. Example: "when the 523 is 5 minutes away, turn the hall light on".
  The scenes you already have keep working, without any change.
- **Departure approaching (choice)**: the same, with one more choice, **Departures
  that count**. "Tracked live only", the initial setting, is the trigger above.
  "Also scheduled, not tracked" counts the times marked **~** too: the scene may
  then start for a bus that comes much later, or that has gone by early.
- **LRT**: its platforms only have a timetable. **Departure approaching** starts there at
  the scheduled time, as before; the other trigger needs "Also scheduled, not tracked".
- For both:
  - A bus starts the scene once per passage for a given number of minutes, even
    when its time swings, or when it is first scheduled, then tracked (restarting the
    integration forgets it). If Gladys refuses the event, it is sent once more, at
    the next read, if it still holds.
  - A bus already under that number of minutes when it comes on the list does not
    start the scene, nor does a bus that has already left.
  - When ETS stops tracking a bus on its approach, its scheduled time counts
    again for "Also scheduled, not tracked", if the bus was within 2 minutes of it.
  - **Route**: write it exactly as the board shows it, capitals included (`523`,
    `900X`, `Capital`). "900x" never starts the scene.
  - The scene gets the stop, the route, the minutes, **Tracked live** (yes/no) and
    **Tracked or scheduled** (in words).
- **Line status changed**: a line is disrupted, gets back to normal, or
  receives a notice. Example: "if the Capital Line is disrupted, send me a
  message".

**Actions:**

- **Read the next departures**: e.g. a message every morning "Your 523 comes
  in {{minutes}} minutes ({{timing}})". It gives the first departure even when it is
  only scheduled: **Tracked live** and **Tracked or scheduled** say so, **Following
  one tracked live** says it for the one after. The action fails, rather than answer
  "0 departure", when the list may miss the route asked for.
- **Read a line status**: returns the status, the ETS message and `normal`
  (true or false).

## Troubleshooting

| Message or symptom                                                                 | What to do                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "set the address of your house"                                                    | _Settings → Houses_: place the house on the map, then save the configuration of the integration again.                                                                                     |
| "Gladys did not share the location of your house"                                  | Reinstall the integration and accept the location access, or type stop numbers.                                                                                                            |
| Nothing in the Discover tab                                                        | Read the message of the configuration page: it says what is missing.                                                                                                                       |
| "Stop … is not in the ETS stop list"                                               | Check the number on the sign. A brand new stop comes with the next version of the integration.                                                                                             |
| "ETS has removed stop … from its timetable", "Stop removed from the ETS timetable" | Choose another stop with **Find a stop**, add it, then delete the old device.                                                                                                              |
| "ETS did not answer well lately: next try in …"                                    | Nothing to do: the integration tries again by itself at that time; the devices show 999 / `Unknown`.                                                                                       |
| "(incomplete list)", "The timetable service (Transitous) is not answering"         | Nothing to do: the tracked buses still show. The timetable is asked again, ever less often while the failure lasts (6 hours apart at most).                                                |
| "…has not been updated for … min"                                                  | The ETS feed has stopped: nothing to do, the devices come back with it.                                                                                                                    |
| "The ETS open data feed is gone", "…refuses the feed"                              | The City moved, withdrew or restricted its feed: watch the updates of this integration.                                                                                                    |
| A stop stays at 999                                                                | No departure in the next 16 hours, or a route filter matching no route of the stop.                                                                                                        |
| The "Departure approaching" scene does not start                                   | The bus was not tracked live (**~**): use "Departure approaching (choice)" and choose "Also scheduled, not tracked". Or the **Route** is not written as on the board (`900X`, not `900x`). |
| An LRT platform shows "~" times                                                    | Normal: ETS publishes no real time for the LRT, the timetable is shown.                                                                                                                    |

## Privacy, data and licences

- The house location is only used to look the nearby stops up, in the stop
  list shipped with the integration: it is sent nowhere.
- Stop list, real time and alerts: ETS data, City of Edmonton open data,
  under the
  [City of Edmonton Open Data Terms of Use](https://data.edmonton.ca/stories/s/City-of-Edmonton-Open-Data-Terms-of-Use/msh8-if28)
  (the stop list is updated with every version).
- Timetable, directions and stop descriptions: [Transitous](https://transitous.org/sources/),
  a free community service, from the ETS data.
- Integration code: Apache 2.0 licence.

City of Edmonton and its logo are trademarks of the City of Edmonton. This integration is unofficial and is not affiliated with, endorsed or sponsored by the City of Edmonton.
