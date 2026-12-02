import { parseDate, parseTime } from "@internationalized/date"
import { DatePicker, TimeField } from "@workspace/ui/components/date-field"

/**
 * Date and time fields over plain strings ("2026-11-28", "14:00"), so forms keep the values
 * the browser's date and time boxes gave. The look follows the app's language
 * (ADR-025); the label is a separate element named by `labelledBy`.
 */
function dateOf(value: string) {
  try {
    return parseDate(value)
  } catch {
    return null
  }
}

function timeOf(value: string) {
  try {
    return parseTime(value)
  } catch {
    return null
  }
}

interface FieldProps {
  value: string
  onChange: (value: string) => void
  /** The id of the label element that names the field. */
  labelledBy?: string
  /** A name of its own when no label is shown. */
  label?: string
  className?: string
  isRequired?: boolean
  isInvalid?: boolean
  isReadOnly?: boolean
  isDisabled?: boolean
}

export function DateText({
  value,
  onChange,
  labelledBy,
  label,
  min,
  className,
  isRequired = false,
  isInvalid = false,
  isReadOnly = false,
}: FieldProps & { min?: string }) {
  const minValue = min === undefined ? null : dateOf(min)
  return (
    <DatePicker
      {...(labelledBy === undefined ? {} : { "aria-labelledby": labelledBy })}
      {...(label === undefined ? {} : { "aria-label": label })}
      {...(minValue === null ? {} : { minValue })}
      {...(className === undefined ? {} : { className })}
      value={dateOf(value)}
      isRequired={isRequired}
      isInvalid={isInvalid}
      isReadOnly={isReadOnly}
      onChange={(next) => {
        onChange(next === null ? "" : next.toString())
      }}
    />
  )
}

export function TimeText({
  value,
  onChange,
  labelledBy,
  label,
  className,
  isRequired = false,
  isInvalid = false,
  isReadOnly = false,
  isDisabled = false,
}: FieldProps) {
  return (
    <TimeField
      {...(labelledBy === undefined ? {} : { "aria-labelledby": labelledBy })}
      {...(label === undefined ? {} : { "aria-label": label })}
      {...(className === undefined ? {} : { className })}
      value={timeOf(value)}
      isRequired={isRequired}
      isInvalid={isInvalid}
      isReadOnly={isReadOnly}
      isDisabled={isDisabled}
      onChange={(next) => {
        onChange(next === null ? "" : next.toString().slice(0, 5))
      }}
    />
  )
}
