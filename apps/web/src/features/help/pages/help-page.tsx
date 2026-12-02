import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Link } from "@workspace/ui/components/link"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import { SearchField } from "@workspace/ui/components/search-field"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Kbd, KbdGroup } from "@workspace/ui/components/kbd"
import { StateView } from "@workspace/ui/components/state-view"

import { PageBody, PageHeader } from "@/components/layouts/page-header"

import { platformSettingsQuery } from "@/features/system/api/settings"

import { filterFaq, useFaq } from "../components/faq"

/**
 * The help page every shell opens from its foot: questions, the way to support
 * and the keyboard shortcuts. One page for all, inside the shell it was opened from.
 */
export function HelpPage() {
  const { t, i18n } = useTranslation("help")
  const locale = i18n.resolvedLanguage ?? i18n.language
  const [query, setQuery] = useState("")
  // Where the support team answers: a platform setting (T47).
  const supportEmail = useQuery(platformSettingsQuery).data?.supportEmail
  const groups = filterFaq(useFaq(), query, locale)
  const shortcuts = [
    { keys: ["Ctrl", "K"], text: t("shortcuts.search") },
    { keys: ["Esc"], text: t("shortcuts.close") },
    { keys: ["Enter"], text: t("shortcuts.open") },
  ]

  return (
    <PageBody>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Field className="max-w-md">
            <FieldLabel htmlFor="help-search">{t("search")}</FieldLabel>
            <SearchField
              id="help-search"
              icon={false}
              value={query}
              onChange={setQuery}
            />
          </Field>
          {groups.length === 0 ? (
            <StateView kind="empty" title={t("noMatch")} />
          ) : (
            groups.map((group) => (
              <section
                key={group.id}
                aria-labelledby={`help-${group.id}`}
                className="flex flex-col gap-2"
              >
                <h2 id={`help-${group.id}`} className="text-base font-medium">
                  {group.title}
                </h2>
                <Accordion
                  allowsMultipleExpanded
                  className="rounded-xl border px-4"
                >
                  {group.items.map((item) => (
                    <AccordionItem key={item.question} id={item.question}>
                      <AccordionTrigger className="py-3">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="pb-3 text-muted-foreground">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            ))
          )}
        </div>
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>{t("contact.title")}</h2>
              </CardTitle>
              <CardDescription>{t("contact.text")}</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                {supportEmail === undefined ? null : (
                  <>
                    <dt className="text-muted-foreground">
                      {t("contact.email")}
                    </dt>
                    <dd>
                      <Link
                        href={`mailto:${supportEmail}`}
                        className="underline underline-offset-4"
                      >
                        {supportEmail}
                      </Link>
                    </dd>
                  </>
                )}
                <dt className="text-muted-foreground">
                  {t("contact.response")}
                </dt>
                <dd>{t("contact.responseValue")}</dd>
                <dt className="text-muted-foreground">{t("contact.hours")}</dt>
                <dd>{t("contact.hoursValue")}</dd>
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>{t("shortcuts.title")}</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="flex flex-col gap-3 text-sm">
                {shortcuts.map((shortcut) => (
                  <div
                    key={shortcut.text}
                    className="flex items-center justify-between gap-3"
                  >
                    <dt>{shortcut.text}</dt>
                    <dd>
                      <KbdGroup>
                        {shortcut.keys.map((key) => (
                          <Kbd key={key}>{key}</Kbd>
                        ))}
                      </KbdGroup>
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageBody>
  )
}
