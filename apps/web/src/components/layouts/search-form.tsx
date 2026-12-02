import { Form } from "@workspace/ui/components/form"
import { Kbd } from "@workspace/ui/components/kbd"
import { Label } from "@workspace/ui/components/label"
import { SidebarInput } from "@workspace/ui/components/sidebar"
import { SearchIcon } from "lucide-react"

export function SearchForm({
  label,
  placeholder,
  onOpen,
  ...props
}: Omit<React.ComponentProps<typeof Form>, "onSubmit"> & {
  label: string
  placeholder: string
  /** The field only opens the search window, by a press or by Enter. */
  onOpen: () => void
}) {
  return (
    <Form
      {...props}
      onSubmit={(event) => {
        event.preventDefault()
        onOpen()
      }}
    >
      <div className="relative">
        <Label htmlFor="search" className="sr-only">
          {label}
        </Label>
        <SidebarInput
          id="search"
          placeholder={placeholder}
          readOnly
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K Meta+K"
          onClick={onOpen}
          className="h-8 ps-7 pe-14"
        />
        <SearchIcon className="pointer-events-none absolute start-2 top-1/2 size-4 -translate-y-1/2 opacity-50 select-none" />
        <Kbd className="pointer-events-none absolute inset-e-2 top-1/2 -translate-y-1/2">
          Ctrl K
        </Kbd>
      </div>
    </Form>
  )
}
