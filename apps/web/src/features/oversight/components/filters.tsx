import { SearchIcon } from "lucide-react"
import { Label } from "react-aria-components"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

/** A segment of fixed choices, such as the period of a list. */
export function Segment<Value extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: Value
  options: readonly { id: Value; label: string }[]
  onChange: (value: Value) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium" aria-hidden>
        {label}
      </span>
      <ToggleGroup
        aria-label={label}
        variant="outline"
        spacing={0}
        size="sm"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[String(value)]}
        onSelectionChange={(keys) => {
          const next = options.find((o) => keys.has(String(o.id)))
          if (next) onChange(next.id)
        }}
        className="flex-wrap"
      >
        {options.map((o) => (
          <ToggleGroupItem key={String(o.id)} id={String(o.id)}>
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

/** A select with "all" first; the empty id stands for all. */
export function ChoiceFilter<Value extends string>({
  label,
  all,
  value,
  options,
  onChange,
}: {
  label: string
  all: string
  value: Value | undefined
  options: readonly { id: Value; label: string }[]
  onChange: (value: Value | undefined) => void
}) {
  return (
    <Select
      className="flex w-full max-w-60 flex-col gap-2"
      value={value ?? ""}
      onChange={(key) => {
        onChange(options.find((o) => o.id === key)?.id)
      }}
    >
      <Label className="text-sm font-medium">{label}</Label>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem id="">{all}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.id} id={o.id}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** A search box with its label shown above, like the other filters. */
export function SearchFilter({
  id,
  label,
  placeholder,
  value,
  onChange,
}: {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex w-full max-w-72 flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          type="search"
          placeholder={placeholder}
          value={value}
          onChange={(event) => {
            onChange(event.target.value)
          }}
        />
      </InputGroup>
    </div>
  )
}
