/* MagicMirror²
* Module: MMM-CalendarExtPlan
*
* By eouia
*/

function toTimestampMs(value) {
  if (value === null || value === undefined || value === "") {
    return NaN
  }
  if (value instanceof Date) {
    return value.getTime()
  }
  if (typeof value === "number") {
    return (value > 9999999999) ? value : (value * 1000)
  }
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const numeric = Number(value)
    return (numeric > 9999999999) ? numeric : (numeric * 1000)
  }
  const parsed = moment(value)
  return parsed.isValid() ? parsed.valueOf() : NaN
}

function getTimeZone() {
  if (typeof config !== "undefined" && config.timezone) {
    return config.timezone
  }
  return moment.tz.guess() || "UTC"
}

function toMoment(timestampMs) {
  return moment(timestampMs).tz(getTimeZone())
}

function startOfDayMs(timestampMs) {
  return toMoment(timestampMs).startOf("day").valueOf()
}

function endOfDayMs(timestampMs) {
  return toMoment(timestampMs).endOf("day").valueOf()
}

function addDaysMs(timestampMs, days) {
  return toMoment(timestampMs).add(days, "days").valueOf()
}

function getCalendarParts(timestampMs) {
  const date = toMoment(timestampMs)
  return {
    year: date.year(),
    month: date.month() + 1,
    day: date.date(),
    week: date.isoWeek(),
    weekday: date.isoWeekday(),
  }
}

function sameDate(aMs, bMs) {
  return toMoment(aMs).isSame(toMoment(bMs), "day")
}

function getLocale() {
  return (typeof config !== "undefined" && (config.locale || config.language)) || undefined
}

function formatDate(valueMs, format, locale, fallbackFormat="") {
  const pattern = typeof format === "string" ? format : fallbackFormat
  return toMoment(valueMs).locale(locale || moment.locale()).format(pattern)
}

function normalizeEventDateFields(ev) {
  const startDate = toTimestampMs(ev.startDate)
  const endDate = toTimestampMs(ev.endDate)
  if (!Number.isFinite(startDate) || !Number.isFinite(endDate)) {
    return null
  }
  return {
    ...ev,
    startDate: startDate,
    endDate: endDate,
    calendarName: ev.calendarName || ev.name || "calendar",
    className: ev.className || ev.styleName || "",
    isFullday: !!(ev.isFullday || ev.fullDayEvent),
  }
}

Module.register("MMM-CalendarExtPlan",{
  defaults: {
    maxItems: 100,
    refreshInterval: 60*60*1000, // millisec.
    dateFormat: "MMM D.",
    eventTimeFormat: "HH:mm",
    dayCount: 5,
    fromNow: 0,
    criteria: [],
    source: "CALEXT2", // or "CALENDAR"
  },

  getStyles: function() {
    return ["MMM-CalendarExtPlan.css"]
  },

  getScripts: function() {
    return ["moment.js", "moment-timezone.js"]
  },

  start: function() {
    this.events = []
  },

  getDom: function() {
    const dom = document.createElement("div")
    dom.className = "CXP"
    const table = document.createElement("table")
    table.className = "CellTable"
    let cg = document.createElement("colgroup")
    cg.className = "tColGroup"
    cg = this.makeTColGroup(cg)
    table.appendChild(cg)
    let thead = document.createElement("tr")
    thead.className = "tHead"
    thead = this.makeTHeader(thead)
    table.appendChild(thead)
    this.makeTBody(table)
    dom.appendChild(table)
    return dom
  },

  makeTHeader: function(head) {
    const the = document.createElement("th")
    head.appendChild(the)
    for (let i = 0; i < this.config.criteria.length; i++) {
      const cr = this.config.criteria[i]
      const th = document.createElement("th")
      th.innerHTML = (cr.title) ? cr.title : ""
      th.className = cr.className
      head.appendChild(th)
    }
    return head
  },

  makeTColGroup: function(cg) {
    const cgh = document.createElement("col")
    cgh.className = "headerWidth"
    cg.appendChild(cgh)
    for (let i = 0; i < this.config.criteria.length; i++) {
      const th = document.createElement("col")
      cg.appendChild(th)
    }
    return cg
  },

  makeTBody: function(table) {
    if (!this.slots) return table
    if (this.slots.length <= 0) return table
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i]
      const calendarParts = getCalendarParts(slot.startX)
      const dayStart = slot.startX
      const dayEnd = slot.endX
      const isToday = sameDate(Date.now(), slot.startX)
      const tr = document.createElement("tr")
      tr.classList.add("dIndex_" + i)
      tr.classList.add("year_" + calendarParts.year)
      tr.classList.add("month_" + calendarParts.month)
      tr.classList.add("day_" + calendarParts.day)
      tr.classList.add("week_" + calendarParts.week)
      tr.classList.add("weekday_" + calendarParts.weekday)
      tr.classList.add("eventCount_" + slot.events.length)
      if (isToday) tr.classList.add("today")
      const locale = getLocale()
      const th = document.createElement("th")
      th.innerHTML = formatDate(slot.startX, this.config.dateFormat, locale, "MMM D.")
      th.className = "day"
      tr.appendChild(th)
      for (let j = 0; j < this.config.criteria.length; j++) {
        const cr = this.config.criteria[j]
        const td = document.createElement("td")
        td.classList.add(cr.className)
        td.classList.add("cIndex_" + j)
        const dv = document.createElement("div")
        dv.className = "wrapper"
        const events = slot.events.filter((ev)=>{
          if (cr.calendars.length == 0 || cr.calendars.includes(ev.calendarName)) {
            if (typeof cr.filter == "function") {
              return cr.filter(ev)
            } else {
              return true
            }
          } else {
            return false
          }
        })
        for (let k = 0; k < events.length; k++) {
          const ev = events[k]
          const event = document.createElement("div")
          event.classList.add("event")
          if (ev.icon) {
            const icon = document.createElement("span")
            icon.className = "iconify eventIcon"
            icon.dataset.icon = ev.icon
            event.appendChild(icon)
          }
          const time = document.createElement("div")
          time.className = "eventTime"
          const es = ev.startDate
          const ee = ev.endDate
          if (ev.isFullday) time.classList.add("fullday")
          const start = document.createElement("div")
          start.className = "start"
          start.innerHTML = (ev.isFullday)
            ? ""
            : formatDate(es, this.config.eventTimeFormat, locale, "HH:mm")
          if (es >= dayStart && es <= dayEnd) {
            start.classList.add("startHere")
          }
          time.appendChild(start)
          const end = document.createElement("div")
          end.className = "end"
          end.innerHTML = (ev.isFullday)
            ? ""
            : formatDate(ee, this.config.eventTimeFormat, locale, "HH:mm")
          if (ee >= dayStart && ee <= dayEnd) {
            end.classList.add("endHere")
          }
          time.appendChild(end)
          event.appendChild(time)
          const title = document.createElement("div")
          title.className = "eventTitle"
          title.innerHTML = ev.title
          event.appendChild(title)
          dv.appendChild(event)
        }
        td.appendChild(dv)
        tr.appendChild(td)
      }
      table.appendChild(tr)
    }
    return table
  },


  refreshScreen: function() {
    clearTimeout(this.refreshTimer)
    this.refreshTimer = null
    this.updateDom()
    this.refreshTimer = setTimeout(()=>{
      this.refreshScreen()
    }, this.config.refreshInterval)
  },

  notificationReceived: function(notification, payload) {
    if (notification == "DOM_OBJECTS_CREATED") {
      if (this.config.source == "CALEXT2") {
        this.updateRequest2()
      }
      this.refreshScreen()
    }
    if (notification == "CALENDAR_EVENTS" && this.config.source == "CALENDAR") {
      this.updateContentFromCalendarEvents(payload)
    }
    if (notification == "CALEXT2_CALENDAR_MODIFIED" && this.config.source == "CALEXT2") {
      setTimeout(() => {
        this.updateRequest2()
      }, 1000)
    }
  },

  updateContentFromCalendarEvents: function(events=[]) {
    if (!Array.isArray(events)) return
    const converted = []
    for (let i = 0; i < events.length; i++) {
      const normalized = normalizeEventDateFields(events[i])
      if (normalized) converted.push(normalized)
    }
    this.updateContent({
      message: "SCHEDULE_FOUND",
      events: converted,
    })
  },

  updateContent: function(payload=null) {
    let events = []
    if (payload != null) {
      if(payload.message == "SCHEDULE_FOUND") {
        events = payload.events
        events.sort((a, b)=>{
          if (a.startDate == b.startDate) {
            return a.endDate - b.endDate
          } else {
            return a.startDate - b.startDate
          }
        })
      }
      this.slots = this.makeSlot(
        {
          fromNow: this.config.fromNow,
          dayCount: this.config.dayCount
        },
        events
      )
      this.refreshScreen()
    }
  },

  makeSlot: function (duration, events=[]) {
    const slots = []
    const baseDay = startOfDayMs(Date.now())
    for(let i = 0; i < duration.dayCount; i++) {
      const startX = addDaysMs(baseDay, duration.fromNow + i)
      const endX = endOfDayMs(startX)
      const daySlot = {
        dIndex: i,
        startX: startX,
        endX: endX,
        events: [],
      }
      slots.push(daySlot)
    }
    for (let j = 0; j < events.length; j++) {
      const ev = events[j]
      for (let k = 0; k < slots.length; k++) {
        const ds = slots[k]
        const es = ev.startDate
        const ee = ev.endDate
        if (es <= ds.endX && ee > ds.startX) {
          ds.events.push(ev)
        }
      }
    }
    return slots
  },

  updateRequest2: function() {
    const payload = {
      filter: (e) => {
        const now = Date.now()
        const from = startOfDayMs(addDaysMs(now, this.config.fromNow))
        const to = endOfDayMs(addDaysMs(from, this.config.dayCount - 1))
        const eventStart = toTimestampMs(e.startDate)
        const eventEnd = toTimestampMs(e.endDate)
        if (!Number.isFinite(eventStart) || !Number.isFinite(eventEnd)) {
          return false
        }
        if (eventStart > to || eventEnd <= from) {
          return false
        }
        return true
      },
      callback: (events) => {
        if (!Array.isArray(events)) return
        const normalizedEvents = []
        for (let i = 0; i < events.length; i++) {
          const normalized = normalizeEventDateFields(events[i])
          if (normalized) normalizedEvents.push(normalized)
        }
        const payload = {
          message: "SCHEDULE_FOUND",
          events: normalizedEvents
        }
        this.updateContent(payload)
      }
    }
    this.sendNotification("CALEXT2_EVENT_QUERY", payload)
  },

  getWholeCalendars: function(crit = []) {
    let calendars = []
    for (let i=0; i < crit.length; i++) {
      const cr = crit[i]
      const cal = Object.prototype.hasOwnProperty.call(cr, "calendars") ? cr.calendars : []
      calendars = calendars.concat(cal)
    }
    return calendars
  }

})
