import { cn } from "cn"
import { SearchIcon } from "lucide-react"
import {
  SearchField as SearchFieldPrimitive,
  type SearchFieldProps,
} from "react-aria-components"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"

/** A search box with its icon; Escape clears it (ADR-025). */
function SearchField({
  className,
  placeholder,
  icon = true,
  ...props
}: Omit<SearchFieldProps, "children" | "className"> & {
  className?: string
  placeholder?: string
  icon?: boolean
}) {
  return (
    <SearchFieldPrimitive
      data-slot="search-field"
      className={cn("w-full", className)}
      {...props}
    >
      <InputGroup>
        {icon ? (
          <InputGroupAddon>
            <SearchIcon aria-hidden />
          </InputGroupAddon>
        ) : null}
        <InputGroupInput
          className="[&::-webkit-search-cancel-button]:hidden"
          {...(placeholder === undefined ? {} : { placeholder })}
        />
      </InputGroup>
    </SearchFieldPrimitive>
  )
}

export { SearchField }
