import * as React from "react"
import { cn } from "cn"
import { CalendarIcon, ClockIcon } from "lucide-react"
import {
  composeRenderProps,
  DateInput as DateInputPrimitive,
  DatePicker as DatePickerPrimitive,
  DateSegment as DateSegmentPrimitive,
  Dialog as DialogPrimitive,
  Group as GroupPrimitive,
  TimeField as TimeFieldPrimitive,
  type DatePickerProps,
  type DateValue,
  type TimeFieldProps,
  type TimeValue,
} from "react-aria-components"

import { Button } from "@workspace/ui/components/button"
import { Calendar } from "@workspace/ui/components/calendar"
import { Popover } from "@workspace/ui/components/popover"

/** The box around the segments: it looks like `Input` and rings when a segment has focus. */
const box =
  "flex h-9 w-full min-w-0 items-center gap-1 rounded-md border border-input bg-transparent ps-2.5 pe-2 text-base shadow-xs transition-[color,box-shadow] outline-none data-focus-within:border-ring data-focus-within:ring-3 data-focus-within:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:data-invalid:border-destructive/50 dark:data-invalid:ring-destructive/40"

function DateInput({
  className,
  ...props
}: Omit<React.ComponentProps<typeof DateInputPrimitive>, "children">) {
  return (
    <DateInputPrimitive
      data-slot="date-input"
      className={composeRenderProps(className, (base) =>
        cn("flex min-w-0 flex-1 items-center tabular-nums", base)
      )}
      {...props}
    >
      {(segment) => (
        <DateSegmentPrimitive
          segment={segment}
          className="inline-flex h-6 min-w-6 items-center justify-center rounded-sm px-1 outline-none data-focused:bg-foreground/10 data-placeholder:text-muted-foreground data-[type=literal]:min-w-0 data-[type=literal]:px-0 data-[type=literal]:text-muted-foreground"
        />
      )}
    </DateInputPrimitive>
  )
}

/** A time typed in the locale's own format (the target's time box). */
function TimeField<T extends TimeValue>({
  className,
  ...props
}: Omit<TimeFieldProps<T>, "children" | "className"> & {
  className?: string
}) {
  return (
    <TimeFieldPrimitive data-slot="time-field" className="w-full" {...props}>
      <GroupPrimitive className={cn(box, className)}>
        <DateInput />
        <ClockIcon
          aria-hidden="true"
          className="pointer-events-none size-4 shrink-0 text-muted-foreground"
        />
      </GroupPrimitive>
    </TimeFieldPrimitive>
  )
}

/**
 * A date typed in the locale's own format, with a month calendar (the target's date box).
 * Composed from the shadcn Button, Popover and Calendar.
 */
function DatePicker<T extends DateValue>({
  className,
  ...props
}: Omit<DatePickerProps<T>, "children" | "className"> & {
  className?: string
}) {
  return (
    <DatePickerPrimitive data-slot="date-picker" className="w-full" {...props}>
      <GroupPrimitive className={cn(box, className)}>
        <DateInput />
        <Button
          variant="ghost"
          size="icon-xs"
          className="-me-1 text-muted-foreground"
        >
          <CalendarIcon aria-hidden="true" className="size-4" />
        </Button>
      </GroupPrimitive>
      <Popover placement="bottom end" className="w-auto p-0">
        <DialogPrimitive className="outline-none">
          <Calendar />
        </DialogPrimitive>
      </Popover>
    </DatePickerPrimitive>
  )
}

export { DatePicker, TimeField }
