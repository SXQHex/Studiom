import { cn } from "cn"
import {
  composeRenderProps,
  Link as LinkPrimitive,
  type LinkProps,
} from "react-aria-components"

/** A text link; routes through the router set in `UiProvider`. */
function Link({ className, ...props }: LinkProps) {
  return (
    <LinkPrimitive
      data-slot="link"
      className={composeRenderProps(className, (base) =>
        cn(
          "cursor-pointer rounded-sm outline-none data-focus-visible:ring-3 data-focus-visible:ring-ring/50",
          base
        )
      )}
      {...props}
    />
  )
}

export { Link }
