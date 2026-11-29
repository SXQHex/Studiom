import { cn } from "cn"
import {
  composeRenderProps,
  Tab as TabPrimitive,
  TabList as TabListPrimitive,
  TabPanel as TabPanelPrimitive,
  Tabs as TabsPrimitive,
  type TabListProps,
  type TabPanelProps,
  type TabProps,
  type TabsProps,
} from "react-aria-components"

function Tabs({ className, ...props }: TabsProps) {
  return (
    <TabsPrimitive
      data-slot="tabs"
      className={composeRenderProps(className, (base) =>
        cn("group/tabs flex gap-2 data-[orientation=horizontal]:flex-col", base)
      )}
      {...props}
    />
  )
}

function TabsList<T extends object>({ className, ...props }: TabListProps<T>) {
  return (
    <TabListPrimitive
      data-slot="tabs-list"
      className={composeRenderProps(className, (base) =>
        cn(
          "inline-flex w-fit items-center justify-center gap-1 rounded-lg bg-muted p-[3px] text-muted-foreground data-[orientation=vertical]:h-fit data-[orientation=vertical]:flex-col",
          base
        )
      )}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabProps) {
  return (
    <TabPrimitive
      data-slot="tabs-trigger"
      className={composeRenderProps(className, (base) =>
        cn(
          "inline-flex h-8 flex-1 cursor-default items-center justify-center gap-1.5 rounded-md border border-transparent px-2.5 text-sm font-medium whitespace-nowrap text-foreground/70 transition-[color,box-shadow] outline-none hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-selected:bg-background data-selected:text-foreground data-selected:shadow-sm dark:data-selected:border-input dark:data-selected:bg-input/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          base
        )
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabPanelProps) {
  return (
    <TabPanelPrimitive
      data-slot="tabs-content"
      className={composeRenderProps(className, (base) =>
        cn(
          "flex-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          base
        )
      )}
      {...props}
    />
  )
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
