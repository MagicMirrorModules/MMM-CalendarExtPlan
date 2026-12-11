const config = {
  address: '0.0.0.0',
  ipWhitelist: [],
  logLevel: ['INFO', 'LOG', 'WARN', 'ERROR', 'DEBUG'],
  modules: [
    {
      module: 'clock',
      position: 'top_left',
    },
    {
      module: 'calendar',
      position: 'top_right',
      config: {
        calendars: [
          {
            name: 'demo',
            url: 'http://localhost:8080/modules/MMM-CalendarExtPlan/demo-categories.ics',
          },
        ],
        broadcastEvents: true,
        broadcastPastEvents: true,
        maximumNumberOfDays: 60,
        maximumEntries: 50,
        showSymbol: true,
      },
    },
    {
      module: 'MMM-CalendarExtPlan',
      position: 'bottom_bar',
      config: {
        source: 'CALENDAR',
        dateFormat: 'ddd, MMM D.',
        eventTimeFormat: 'HH:mm',
        dayCount: 5,
        fromNow: 0,
        criteria: [
          {
            title: 'All',
            calendars: ['demo'],
          },
          {
            title: 'Work',
            calendars: ['demo'],
            filter: (ev) => ev.title.includes('Work'),
          },
        ],
      },
    },
  ],
}

/** ************* DO NOT EDIT THE LINE BELOW ***************/
if (typeof module !== 'undefined') {
  module.exports = config
}
