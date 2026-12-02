import { cn } from "cn"

/** A result that is announced when it changes (a polite live status). */
function Status({ className, ...props }: React.ComponentProps<"output">) {
  return <output data-slot="status" className={cn(className)} {...props} />
}

export { Status }
