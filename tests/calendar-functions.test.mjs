import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import moment from "moment-timezone";

const moduleSource = readFileSync(new URL("../MMM-CalendarExtPlan.js", import.meta.url), "utf8");

function loadModule({ now = Date.now(), timeZone = "Europe/Berlin" } = {}) {
  let definition;
  class FakeDate extends Date {
    static now() {
      return now;
    }
  }
  const context = {
    config: { locale: "de-DE", timezone: timeZone },
    Date: FakeDate,
    Module: {
      register: (_name, moduleDefinition) => {
        definition = moduleDefinition;
      }
    },
    clearTimeout,
    moment,
    setTimeout
  };
  runInNewContext(moduleSource, context);
  return {
    context,
    module: Object.assign(Object.create(definition), { config: definition.defaults })
  };
}

test("normalizes supported timestamp formats to milliseconds", () => {
  const { context } = loadModule();

  assert.equal(context.toTimestampMs(1766246400), 1766246400000);
  assert.equal(context.toTimestampMs("1766246400"), 1766246400000);
  assert.equal(context.toTimestampMs("2025-12-20T16:00:00+01:00"), Date.parse("2025-12-20T15:00:00Z"));
});

test("rejects missing and invalid event dates", () => {
  const { context } = loadModule();

  for (const value of [null, undefined, "", "2025-99-99"]) {
    assert.equal(Number.isNaN(context.toTimestampMs(value)), true);
    assert.equal(context.normalizeEventDateFields({ startDate: value, endDate: 1766246400 }), null);
  }
});

test("normalizes source aliases without losing event metadata", () => {
  const { context } = loadModule();
  const sourceEvent = {
    description: "Keep this metadata",
    endDate: "1766250000",
    fullDayEvent: true,
    name: "work",
    startDate: "1766246400",
    styleName: "important"
  };

  assert.deepEqual(
    JSON.parse(JSON.stringify(context.normalizeEventDateFields(sourceEvent))),
    {
      calendarName: "work",
      className: "important",
      description: "Keep this metadata",
      endDate: 1766250000000,
      fullDayEvent: true,
      isFullday: true,
      name: "work",
      startDate: 1766246400000,
      styleName: "important"
    }
  );
});

test("calculates day boundaries across a DST transition", () => {
  const { context } = loadModule();
  const noonOnDstDay = Date.parse("2026-03-29T12:00:00Z");

  assert.equal(new Date(context.startOfDayMs(noonOnDstDay)).toISOString(), "2026-03-28T23:00:00.000Z");
  assert.equal(new Date(context.endOfDayMs(noonOnDstDay)).toISOString(), "2026-03-29T21:59:59.999Z");
});

test("creates local calendar days and excludes events ending at the boundary", () => {
  const now = Date.parse("2026-03-29T12:00:00Z");
  const { module } = loadModule({ now });
  const slots = module.makeSlot(
    { dayCount: 1, fromNow: 0 },
    [
      { startDate: now - 86_400_000, endDate: Date.parse("2026-03-28T23:00:00Z") },
      { startDate: Date.parse("2026-03-28T23:30:00Z"), endDate: now }
    ]
  );

  assert.equal(slots.length, 1);
  assert.equal(new Date(slots[0].startX).toISOString(), "2026-03-28T23:00:00.000Z");
  assert.equal(slots[0].events.length, 1);
  assert.equal(slots[0].events[0].startDate, Date.parse("2026-03-28T23:30:00Z"));
});

test("places multi-day events into every overlapping slot", () => {
  const { module } = loadModule({ now: Date.parse("2026-03-28T12:00:00Z") });
  const event = {
    endDate: Date.parse("2026-03-29T20:00:00Z"),
    startDate: Date.parse("2026-03-28T20:00:00Z")
  };
  const slots = module.makeSlot({ dayCount: 3, fromNow: 0 }, [event]);

  assert.equal(JSON.stringify(slots.map(({ events }) => events.length)), "[1,1,0]");
});

test("filters CalendarExt2 queries to the configured local range", () => {
  const { module } = loadModule({ now: Date.parse("2026-03-29T12:00:00Z") });
  let request;
  module.config = { dayCount: 2, fromNow: 0 };
  module.sendNotification = (notification, payload) => {
    assert.equal(notification, "CALEXT2_EVENT_QUERY");
    request = payload;
  };

  module.updateRequest2();

  assert.equal(
    request.filter({
      endDate: Date.parse("2026-03-29T12:00:00Z") / 1000,
      startDate: Date.parse("2026-03-29T10:00:00Z") / 1000
    }),
    true
  );
  assert.equal(
    request.filter({
      endDate: Date.parse("2026-03-31T10:00:00Z") / 1000,
      startDate: Date.parse("2026-03-31T10:00:00Z") / 1000
    }),
    false
  );
  assert.equal(
    request.filter({
      endDate: "2025-99-99",
      startDate: "2025-99-99"
    }),
    false
  );
});

test("normalizes CalendarExt2 callback events before updating content", () => {
  const { module } = loadModule();
  let request;
  let updatedPayload;
  module.config = { dayCount: 1, fromNow: 0 };
  module.sendNotification = (_notification, payload) => {
    request = payload;
  };
  module.updateContent = (payload) => {
    updatedPayload = payload;
  };

  module.updateRequest2();
  request.callback([
    { endDate: "1766250000", name: "demo", startDate: "1766246400" },
    { endDate: null, startDate: null }
  ]);

  assert.equal(updatedPayload.message, "SCHEDULE_FOUND");
  assert.equal(updatedPayload.events.length, 1);
  assert.equal(updatedPayload.events[0].calendarName, "demo");
  assert.equal(updatedPayload.events[0].startDate, 1766246400000);
});
