import { cn } from "cn"
import {
  composeRenderProps,
  ListBox as ListBoxPrimitive,
  ListBoxItem as ListBoxItemPrimitive,
  type ListBoxItemProps,
  type ListBoxProps,
} from "react-aria-components"

/** A list of options moved through with the arrow keys. */
function ListBox<T extends object>({ className, ...props }: ListBoxProps<T>) {
  return (
    <ListBoxPrimitive
      data-slot="list-box"
      className={composeRenderProps(className, (base) =>
        cn("outline-none", base)
      )}
      {...props}
    />
  )
}

function ListBoxItem<T extends object>({
  className,
  ...props
}: ListBoxItemProps<T>) {
  return (
    <ListBoxItemPrimitive
      data-slot="list-box-item"
      className={composeRenderProps(className, (base) =>
        cn(
          "cursor-pointer outline-none data-focus-visible:ring-3 data-focus-visible:ring-ring/50 data-focus-visible:ring-inset data-hovered:bg-muted/50",
          base
        )
      )}
      {...props}
    />
  )
}

export { ListBox, ListBoxItem }
