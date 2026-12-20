# MMM-CalendarExtPlan

Plugin module for the default `calendar` module and MMM-CalendarExt2, to display schedule plan

## Screenshot

![screenshot](screenshot.png)

## Install

This module needs the default `calendar` module or `MMM-CalendarExt2` as source of events.

```sh
cd ~/MagicMirror/modules
git clone https://github.com/MagicMirrorModules/MMM-CalendarExtPlan
```

### Update

```sh
cd ~/MagicMirror/modules/MMM-CalendarExtPlan
git pull
```

## Configuration

**`Default values`**.
```js
{
  module: "MMM-CalendarExtPlan",
  position: "bottom_bar",
  config: {
    maxItems: 100,
    refreshInterval: 60*60*1000, // millisec.
    dateFormat: "MMM D.",
    eventTimeFormat: "HH:mm",
    dayCount: 5,
    fromNow: 0,
    source: "CALEXT2", // or "CALENDAR"
    criteria: [],
  }
},
```

- `maxItems` : The number of events to load. Set it as enough for your environment.
- `refreshInterval` : Interval for rendering.
- `dateFormat` : Moment.js format string for day headers, using MagicMirror `language`/`locale` and the configured `timezone`.
- `eventTimeFormat` : Moment.js format string for event start/end times, using MagicMirror `language`/`locale` and the configured `timezone`.
- `dayCount` : How many day cells will be displayed.
- `fromNow` : If you want to display from **Yesterday**, set it to `-1`. **Today** will be `0`, **Tomorrow** will be `1`, and so on.
- `source` : `CALENDAR` or `CALEXT2`. Default is `CALEXT2` for compatibility with existing installations.
- `criteria` : Array of criterion to show.

When using the default `calendar` module, make sure its config enables `broadcastEvents: true`.

### Which source should I use?

For `MMM-CalendarExtPlan`, both sources work well, but they have different trade-offs.

- `CALENDAR`: simpler setup, fewer dependencies, good for normal schedule views. It provides less event metadata, so advanced filtering or styling options can be more limited.
- `CALEXT2` (default): richer event data, usually better for complex filters and advanced layouts. It requires additional module setup and configuration.

Recommendation:

- Use `CALENDAR` if you want a minimal, robust setup.
- Use `CALEXT2` if you need advanced event details and more flexible criteria logic.

### Criteria

**Example of `criteria`**
```js
criteria: [
  {
    title: "All",
    calendars: ["demo"],
  },
  {
    title: "Work",
    calendars: ["demo"],
    filter: (ev) => ev.title.includes("Work"),
  }
],
```
Assuming your default `calendar` module has a calendar named `demo`.

- `title` : Title of criterion to show
- `calendars` : **REQUIRED** Array of calendars. `[]` will be all calendars.
- `className` : Optional CSS class for this criterion.
- `filter` : You can filter events to show more precisely with this callback function. In above example, `filter` makes to show only events whose title contains `Work`.

### Event properties

You can use these properties for `filter` callback.
**events from `MMM-CalendarExt2`**
```js
calendarId:0
calendarName:"epl"
className:""
description:"Germany Broadcasters ..."
duration:7200
endDate:"1579449600"
endDateJ:"2020-01-19T16:00:00.000Z"
icon:"emojione-flag-for-flag-united-kingdom"
isFullday:false
isMoment:false
isOneday:true
isPassed:false
location:"Turf Moor, Burnley"
ms_busystatus:"BUSY"
startDate:"1579442400"
startDateJ:"2020-01-19T14:00:00.000Z"
styleName:""
title:"⚽️ Burnley v Leicester City"
uid:"0:1579442400:1579449600:5d01f5f61ac243b8e0e58017"
```

**events from default `calendar` module**
```js
calendarName:"epl"
class:""
className:"" // converted alias
color:"#f0f0f0"
description:"Germany Broadcasters ..."
endDate:1579449600000 // normalized to milliseconds
fullDayEvent:false
isFullday:false // converted alias
location:"Turf Moor, Burnley"
startDate:1579442400000 // normalized to milliseconds
symbol:"sports-soccer"
title:"⚽️ Burnley v Leicester City"
```

All source properties remain available to `criteria.filter`; only `startDate`, `endDate`, and a few compatibility aliases are normalized.

> `MMM-CalendarExt2` is more advanced than the default `calendar` module. So I recommend `MMM-CalendarExt2` for full features.
> For example, icon support depends on the source/event payload.

## Styling

See `MMM-CalendarExtPlan.css` then override what you need in `css/custom.css`
- custom class (`className`)
```css
.CXP .testClass .event .eventTitle {
  color: Green;
}
```

- To display time of end
```css
.CXP .event .eventTime .end.endHere {
  display:inline-block
}
```

- To change height of day cell
```css
.CXP {
  --cell-height: 100px;
}
```

- To adjust height for full events. (Not recommended)
```css
.CXP {
  --cell-height: null
}
```

- Not to hide overflowed title. (Not recommended)
```css
.CXP .event {
  overflow: none;
  white-space: normal;
}
```
