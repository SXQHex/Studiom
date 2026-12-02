import * as React from "react"
import { cn } from "cn"
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
} from "lucide-react"
import {
  Button as ButtonPrimitive,
  Calendar as CalendarPrimitive,
  CalendarCell as CalendarCellPrimitive,
  CalendarGrid as CalendarGridPrimitive,
  CalendarGridBody as CalendarGridBodyPrimitive,
  CalendarGridHeader as CalendarGridHeaderPrimitive,
  CalendarHeaderCell as CalendarHeaderCellPrimitive,
  composeRenderProps,
  DateInput as DateInputPrimitive,
  DatePicker as DatePickerPrimitive,
  DateSegment as DateSegmentPrimitive,
  Dialog as DialogPrimitive,
  Group as GroupPrimitive,
  Heading as HeadingPrimitive,
  Popover as PopoverPrimitive,
  TimeField as TimeFieldPrimitive,
  type DatePickerProps,
  type DateValue,
  type TimeFieldProps,
  type TimeValue,
} from "react-aria-components"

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
          className="rounded-sm px-px outline-none data-focused:bg-foreground/10 data-placeholder:text-muted-foreground data-[type=literal]:px-0 data-[type=literal]:text-muted-foreground"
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

const navButton =
  "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none data-disabled:opacity-50 data-focus-visible:ring-3 data-focus-visible:ring-ring/50 data-hovered:bg-muted data-hovered:text-foreground"

/** A date typed in the locale's own format, with a month calendar (the target's date box). */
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
        <ButtonPrimitive className={cn(navButton, "-me-1 size-6 shrink-0")}>
          <CalendarIcon aria-hidden="true" className="size-4" />
        </ButtonPrimitive>
      </GroupPrimitive>
      <PopoverPrimitive
        data-slot="date-picker-content"
        placement="bottom end"
        offset={4}
        className="z-50 rounded-md bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none data-entering:animate-in data-entering:fade-in-0 data-entering:zoom-in-95 data-exiting:animate-out data-exiting:fade-out-0 data-exiting:zoom-out-95"
      >
        <DialogPrimitive className="p-3 outline-none">
          <CalendarPrimitive>
            <header className="flex items-center justify-between gap-2 pb-2">
              <ButtonPrimitive slot="previous" className={navButton}>
                <ChevronLeftIcon
                  aria-hidden="true"
                  className="size-4 rtl:rotate-180"
                />
              </ButtonPrimitive>
              <HeadingPrimitive className="text-sm font-medium" />
              <ButtonPrimitive slot="next" className={navButton}>
                <ChevronRightIcon
                  aria-hidden="true"
                  className="size-4 rtl:rotate-180"
                />
              </ButtonPrimitive>
            </header>
            <CalendarGridPrimitive className="border-separate border-spacing-0.5">
              <CalendarGridHeaderPrimitive>
                {(day) => (
                  <CalendarHeaderCellPrimitive className="size-8 text-xs font-normal text-muted-foreground">
                    {day}
                  </CalendarHeaderCellPrimitive>
                )}
              </CalendarGridHeaderPrimitive>
              <CalendarGridBodyPrimitive>
                {(date) => (
                  <CalendarCellPrimitive
                    date={date}
                    className="flex size-8 items-center justify-center rounded-md text-sm tabular-nums outline-none data-focus-visible:ring-3 data-focus-visible:ring-ring/50 data-hovered:bg-muted data-outside-month:hidden data-unavailable:line-through data-selected:bg-primary data-selected:text-primary-foreground data-disabled:text-muted-foreground/50"
                  />
                )}
              </CalendarGridBodyPrimitive>
            </CalendarGridPrimitive>
          </CalendarPrimitive>
        </DialogPrimitive>
      </PopoverPrimitive>
    </DatePickerPrimitive>
  )
}

export { DatePicker, TimeField }
