/** A calendar date (`2027-01-01`) in words, read without a time zone shift. */
export function formatCalendarDate(
  date: string,
  locale: string,
  style: "medium" | "full" = "medium"
): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: style,
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`))
}
