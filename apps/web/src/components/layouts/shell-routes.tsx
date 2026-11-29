import { getRouteApi } from "@tanstack/react-router"

import {
  moduleCatalog,
  type ModuleGroup,
} from "@/features/capabilities/api/modules"

import { ShellLayout, ShellPage } from "./shell-layout"

const platform = getRouteApi("/platform")
const management = getRouteApi("/management")
const me = getRouteApi("/me")
const platformPage = getRouteApi("/platform/$module/$page")
const managementPage = getRouteApi("/management/$group/$module/$page")
const mePage = getRouteApi("/me/$module")

export function PlatformShell() {
  return <ShellLayout shell="platform" data={platform.useLoaderData()} />
}

export function ManagementShell() {
  return <ShellLayout shell="management" data={management.useLoaderData()} />
}

export function MeShell() {
  return <ShellLayout shell="me" data={me.useLoaderData()} />
}

export function PlatformPage() {
  const data = platform.useLoaderData()
  const { module, page } = platformPage.useParams()
  return <ShellPage data={data} address={{ group: "platform", module, page }} />
}

function isModuleGroup(group: string): group is ModuleGroup {
  return group === "center" || group === "organization"
}

export function ManagementPage() {
  const data = management.useLoaderData()
  const { group, module, page } = managementPage.useParams()
  // An unknown group reads like an unknown page.
  const address = isModuleGroup(group)
    ? { group, module, page }
    : { group: "center" as const, module: "", page: "" }
  return <ShellPage data={data} address={address} />
}

export function MePage() {
  const data = me.useLoaderData()
  const { module } = mePage.useParams()
  const known = moduleCatalog.me.some((m) => m.id === module)
  return (
    <ShellPage
      data={data}
      address={{ group: "me", module, page: known ? module : "" }}
    />
  )
}
