import { NumberField } from "@workspace/ui/components/number-field"

/**
 * A whole-number field over a string value ("" when empty), for forms that hold the text the
 * browser's number box gave. The number is shown in the app's language (ADR-025).
 */
export function NumberText({
  id,
  value,
  onChange,
  min,
  max,
  step,
  describedBy,
  className,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  min?: number | undefined
  max?: number | undefined
  step?: number
  describedBy?: string
  className?: string
}) {
  const number = value.trim() === "" ? Number.NaN : Number(value)
  return (
    <NumberField
      id={id}
      aria-labelledby={`${id}-label`}
      {...(min === undefined ? {} : { minValue: min })}
      {...(max === undefined ? {} : { maxValue: max })}
      {...(step === undefined ? {} : { step })}
      {...(describedBy === undefined
        ? {}
        : { "aria-describedby": describedBy })}
      {...(className === undefined ? {} : { className })}
      formatOptions={{ useGrouping: false, maximumFractionDigits: 0 }}
      value={number}
      onChange={(next) => {
        onChange(Number.isNaN(next) ? "" : String(next))
      }}
    />
  )
}
