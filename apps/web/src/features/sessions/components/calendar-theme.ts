import type { PluginInput } from "@fullcalendar/react"

/**
 * The studio's own FullCalendar theme (ADR-018): every part of the time grid gets a class of
 * `calendar.css`, which draws the target's program grid (`app.css`, "Ders programı").
 */
export const studioCalendarTheme: PluginInput = {
  name: "studio-calendar-theme",
  optionDefaults: {
    className: "sc",
    viewClass: "sc-view",
    tableHeaderClass: "sc-head",
    dayHeaderRowClass: "sc-head-row",
    dayHeaderClass: ({ isToday }) => (isToday ? "sc-h sc-today" : "sc-h"),
    dayHeaderInnerClass: "sc-h-in",
    dayHeaderAlign: "center",
    dayHeaderDividerClass: "sc-head-div",
    slotHeaderRowClass: "sc-axis-row",
    slotHeaderClass: "sc-axis",
    slotHeaderInnerClass: ({ isFirst }) =>
      isFirst ? "sc-axis-in sc-axis-first" : "sc-axis-in",
    slotHeaderDividerClass: "sc-axis-div",
    slotLaneClass: "sc-slot",
    // Saturday and Sunday are shaded, as the target's `.cal-col.off`.
    dayLaneClass: ({ dow }) =>
      dow === 0 || dow >= 6 ? "sc-col sc-off" : "sc-col",
    dayLaneInnerClass: "sc-col-in",
    fillerClass: "sc-filler",
    nowIndicatorHeaderClass: "sc-now-head",
    nowIndicatorLineClass: "sc-now",
    nowIndicatorDotClass: "sc-now-dot",
    highlightClass: "sc-highlight",
    columnEventClass: "sc-ev-col",
    columnEventInnerClass: "sc-ev-in",
    slotHeaderFormat: { hour: "2-digit", minute: "2-digit", hour12: false },
  },
}
