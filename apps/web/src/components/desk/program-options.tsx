import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import { Switch } from "@workspace/ui/components/switch"
import { Label } from "@workspace/ui/components/label"

/** A switch with its title and a line under it (target `.opt-row`). */
export function SwitchRow({
  title,
  description,
  isSelected,
  onChange,
}: {
  title: string
  description: string
  isSelected: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-[0.8125rem] text-muted-foreground tabular-nums">
          {description}
        </p>
      </div>
      <Switch aria-label={title} isSelected={isSelected} onChange={onChange} />
    </div>
  )
}

/** A choice between cards with a title and a hint each (target `.scope` + `.opt`). */
export function OptionCards<Id extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string
  value: Id | null
  options: readonly {
    id: Id
    title: string
    hint: string
    disabled?: boolean
  }[]
  onChange: (id: Id) => void
}) {
  return (
    <RadioGroup
      value={value}
      onChange={(key) => {
        const picked = options.find((o) => o.id === key)
        if (picked) onChange(picked.id)
      }}
      className="gap-2"
    >
      <Label className="mb-0.5 text-sm font-medium">{legend}</Label>
      {options.map((o) => (
        <RadioGroupItem
          key={o.id}
          value={o.id}
          isDisabled={o.disabled === true}
          className="rounded-lg border px-3 py-2.5 data-[selected]:border-foreground"
        >
          <span>
            <b className="block font-medium">{o.title}</b>
            <small className="block text-xs text-muted-foreground">
              {o.hint}
            </small>
          </span>
        </RadioGroupItem>
      ))}
    </RadioGroup>
  )
}
