import { cn } from "cn"
import {
  Checkbox as CheckboxPrimitive,
  CheckboxGroup as CheckboxGroupPrimitive,
  composeRenderProps,
  type CheckboxGroupProps,
  type CheckboxProps,
} from "react-aria-components"
import { CheckIcon } from "lucide-react"

function Checkbox({ className, children, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive
      data-slot="checkbox"
      className={cn(
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input shadow-xs transition-shadow outline-none group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary data-focus-visible:border-ring data-focus-visible:ring-3 data-focus-visible:ring-ring/50 data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 dark:data-invalid:border-destructive/50 dark:data-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary data-selected:border-primary data-selected:bg-primary data-selected:text-primary-foreground data-invalid:data-selected:border-primary dark:data-selected:bg-primary",
        className
      )}
      {...props}
    >
      {composeRenderProps(
        children,
        (content, { isSelected, isIndeterminate }) => (
          <>
            <span
              data-slot="checkbox-indicator"
              className="grid place-content-center text-current transition-none [&>svg]:size-3.5"
            >
              {(isSelected || isIndeterminate) && <CheckIcon />}
            </span>
            {content}
          </>
        )
      )}
    </CheckboxPrimitive>
  )
}

/** A group of checkboxes with one label (`Label` inside it names the group). */
function CheckboxGroup({ className, ...props }: CheckboxGroupProps) {
  return (
    <CheckboxGroupPrimitive
      data-slot="checkbox-group"
      className={composeRenderProps(className, (base) =>
        cn("grid w-full gap-2", base)
      )}
      {...props}
    />
  )
}

/**
 * A checkbox whose whole row is the hit area: the box sits beside `children`,
 * as `RadioGroupItem` does for radios. Style the row through `className`.
 */
function CheckboxRow({ className, children, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive
      data-slot="checkbox-row"
      className={composeRenderProps(className, (base) =>
        cn(
          "group/checkbox flex cursor-pointer items-start gap-2.5 text-sm outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60",
          base
        )
      )}
      {...props}
    >
      {composeRenderProps(children, (content, { isSelected }) => (
        <>
          <span
            data-slot="checkbox-indicator"
            className="mt-0.5 grid size-4 shrink-0 place-content-center rounded-[4px] border border-input shadow-xs transition-shadow group-data-[focus-visible]/checkbox:border-ring group-data-[focus-visible]/checkbox:ring-3 group-data-[focus-visible]/checkbox:ring-ring/50 group-data-[selected]/checkbox:border-primary group-data-[selected]/checkbox:bg-primary group-data-[selected]/checkbox:text-primary-foreground dark:bg-input/30 dark:group-data-[selected]/checkbox:bg-primary [&>svg]:size-3.5"
          >
            {isSelected ? <CheckIcon /> : null}
          </span>
          {content}
        </>
      ))}
    </CheckboxPrimitive>
  )
}

export { Checkbox, CheckboxGroup, CheckboxRow }
