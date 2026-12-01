import { cn } from "cn"
import {
  composeRenderProps,
  Switch as SwitchPrimitive,
  type SwitchProps,
} from "react-aria-components"

/** An on/off choice; `children` is its visible label, or give it `aria-label`. */
function Switch({ className, children, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive
      data-slot="switch"
      className={composeRenderProps(className, (base) =>
        cn(
          "group/switch inline-flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
          base
        )
      )}
      {...props}
    >
      {composeRenderProps(children, (content) => (
        <>
          <span
            data-slot="switch-track"
            className="inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-input p-0.5 transition-colors group-data-[focus-visible]/switch:ring-3 group-data-[focus-visible]/switch:ring-ring/50 group-data-[selected]/switch:bg-primary dark:bg-input/80 dark:group-data-[selected]/switch:bg-primary"
          >
            <span
              data-slot="switch-thumb"
              className="size-4 rounded-full bg-background shadow-[0_1px_2px_oklch(0_0_0/25%)] transition-transform group-data-[selected]/switch:translate-x-4 rtl:group-data-[selected]/switch:-translate-x-4"
            />
          </span>
          {content}
        </>
      ))}
    </SwitchPrimitive>
  )
}

export { Switch }
