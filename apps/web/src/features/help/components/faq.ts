import { useTranslation } from "react-i18next"

export interface FaqGroup {
  /** Stable and free of spaces, for the heading's id. */
  id: string
  title: string
  items: { question: string; answer: string }[]
}

/** The questions, spelled out so i18next-cli sees every key. */
export function useFaq(): FaqGroup[] {
  const { t } = useTranslation("help")
  return [
    {
      id: "account",
      title: t("groups.account"),
      items: [
        { question: t("faq.shells.q"), answer: t("faq.shells.a") },
        { question: t("faq.theme.q"), answer: t("faq.theme.a") },
        { question: t("faq.user.q"), answer: t("faq.user.a") },
      ],
    },
    {
      id: "pages",
      title: t("groups.pages"),
      items: [
        { question: t("faq.search.q"), answer: t("faq.search.a") },
        { question: t("faq.access.q"), answer: t("faq.access.a") },
        { question: t("faq.centers.q"), answer: t("faq.centers.a") },
      ],
    },
    {
      id: "support",
      title: t("groups.support"),
      items: [
        { question: t("faq.supportMode.q"), answer: t("faq.supportMode.a") },
        { question: t("faq.contact.q"), answer: t("faq.contact.a") },
      ],
    },
  ]
}

/** The groups and questions that hold every word of the search, ignoring case. */
export function filterFaq(
  groups: readonly FaqGroup[],
  query: string,
  locale: string
): FaqGroup[] {
  const words = query.toLocaleLowerCase(locale).split(/\s+/).filter(Boolean)
  if (words.length === 0) return [...groups]
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const text = `${item.question} ${item.answer}`.toLocaleLowerCase(locale)
        return words.every((word) => text.includes(word))
      }),
    }))
    .filter((group) => group.items.length > 0)
}
