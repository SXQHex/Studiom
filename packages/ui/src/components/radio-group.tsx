import { cn } from "cn"
import {
  composeRenderProps,
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  type RadioGroupProps,
  type RadioProps,
} from "react-aria-components"

function RadioGroup({ className, ...props }: RadioGroupProps) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={composeRenderProps(className, (base) =>
        cn("grid w-full gap-2", base)
      )}
      {...props}
    />
  )
}

/** One choice of a radio group; `children` sits beside the circle. */
function RadioGroupItem({ className, children, ...props }: RadioProps) {
  return (
    <RadioPrimitive
      data-slot="radio-group-item"
      className={composeRenderProps(className, (base) =>
        cn(
          "group/radio flex cursor-pointer items-start gap-2.5 text-sm data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60",
          base
        )
      )}
      {...props}
    >
      {composeRenderProps(children, (content) => (
        <>
          <span
            data-slot="radio-group-indicator"
            className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-input shadow-xs transition-shadow group-data-[focus-visible]/radio:border-ring group-data-[focus-visible]/radio:ring-3 group-data-[focus-visible]/radio:ring-ring/50 group-data-[selected]/radio:border-primary group-data-[selected]/radio:bg-primary dark:bg-input/30 dark:group-data-[selected]/radio:bg-primary"
          >
            <span className="size-1.5 rounded-full bg-primary-foreground opacity-0 group-data-[selected]/radio:opacity-100" />
          </span>
          {content}
        </>
      ))}
    </RadioPrimitive>
  )
}

/** A colour choice: a round swatch ringed when chosen. Name it with `aria-label`. */
function RadioGroupSwatch({
  className,
  color,
  ...props
}: Omit<RadioProps, "children"> & { color: string }) {
  return (
    <RadioPrimitive
      data-slot="radio-group-swatch"
      className={composeRenderProps(className, (base) =>
        cn(
          "flex size-9 cursor-pointer items-center justify-center rounded-full ring-offset-2 ring-offset-background outline-none data-focus-visible:ring-3 data-focus-visible:ring-ring/50 data-selected:ring-2 data-selected:ring-foreground",
          base
        )
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="size-7 rounded-full"
        style={{ backgroundColor: color }}
      />
    </RadioPrimitive>
  )
}

export { RadioGroup, RadioGroupItem, RadioGroupSwatch }
