import {
  fromDate,
  toCalendarDate,
  type CalendarDate,
} from "@internationalized/date"
import type { Organization } from "@workspace/contracts/organization"
import {
  application,
  assignmentRequest,
  billingProfile,
  defaultBookingPolicy,
  memberDocument,
  messageTemplate,
  organizationClosure,
  organizationProfile,
  ownershipTransfer,
  policies,
  reminderSettings,
  securitySettings,
  workSchedule,
  type Application,
  type AssignmentRequest,
  type BillingProfile,
  type Holiday,
  type MemberDocument,
  type MessageTemplate,
  type OrganizationProfile,
  type Policies,
  type ReminderSettings,
  type SecuritySettings,
  type WorkSchedule,
} from "@workspace/contracts/organization-admin"
import { id } from "@workspace/contracts/primitives"
import { z } from "zod"

import { people } from "./catalog"
import {
  studio,
  studioManagers,
  studioOwner,
  studioPeople,
} from "./target/studio"

/**
 * Ownership and closing of one organization, kept apart from the tenant record
 * so the Platform shell's organization stays as it is.
 */
const ownershipRecord = z.object({
  organizationId: id,
  transfer: ownershipTransfer.nullable(),
  closure: organizationClosure.nullable(),
})
type OwnershipRecord = z.infer<typeof ownershipRecord>

/** Collections of Yönetim › Organizasyon (T30, T32, T36–T38, T41). */
export const organizationAdminSchemas = {
  workSchedules: workSchedule,
  messageTemplates: messageTemplate,
  reminderSettings,
  documents: memberDocument,
  policies,
  profiles: organizationProfile,
  securitySettings,
  billingProfiles: billingProfile,
  ownership: ownershipRecord,
  assignmentRequests: assignmentRequest,
  applications: application,
}

export interface OrganizationAdminDataset {
  workSchedules: WorkSchedule[]
  messageTemplates: MessageTemplate[]
  reminderSettings: ReminderSettings[]
  documents: MemberDocument[]
  policies: Policies[]
  profiles: OrganizationProfile[]
  securitySettings: SecuritySettings[]
  billingProfiles: BillingProfile[]
  ownership: OwnershipRecord[]
  assignmentRequests: AssignmentRequest[]
  applications: Application[]
}

export function emptyOrganizationAdmin(): OrganizationAdminDataset {
  return {
    workSchedules: [],
    messageTemplates: [],
    reminderSettings: [],
    documents: [],
    policies: [],
    profiles: [],
    securitySettings: [],
    billingProfiles: [],
    ownership: [],
    assignmentRequests: [],
    applications: [],
  }
}

const dayMs = 86_400_000

/** The reference drawing's booking defaults. */
const defaultPolicy = defaultBookingPolicy

/** Fixed-date official holidays in Türkiye, month and day. */
const officialHolidays: { month: number; day: number; name: string }[] = [
  { month: 1, day: 1, name: "Yılbaşı" },
  { month: 4, day: 23, name: "Ulusal Egemenlik ve Çocuk Bayramı" },
  { month: 5, day: 1, name: "Emek ve Dayanışma Günü" },
  { month: 5, day: 19, name: "Atatürk'ü Anma, Gençlik ve Spor Bayramı" },
  { month: 7, day: 15, name: "Demokrasi ve Millî Birlik Günü" },
  { month: 8, day: 30, name: "Zafer Bayramı" },
  { month: 10, day: 29, name: "Cumhuriyet Bayramı" },
]

/** The next occurrence of every official holiday, within a year of today. */
function upcomingHolidays(today: CalendarDate, organizationId: string) {
  const days: Holiday[] = officialHolidays.map((h) => {
    let date = today.set({ month: h.month, day: h.day })
    if (date.compare(today) < 0) date = date.add({ years: 1 })
    return {
      id: `hol_${organizationId}_${String(h.month)}_${String(h.day)}`,
      date: date.toString(),
      name: h.name,
      kind: "official",
      // Demokrasi Günü stays a working day by default, as many studios keep it.
      closed: h.month !== 7,
    }
  })
  return days.toSorted((a, b) => a.date.localeCompare(b.date))
}

function week(
  opensAt: string,
  closesAt: string,
  sunday: boolean
): WorkSchedule["week"] {
  return [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    weekday,
    open: weekday < 7 || sunday,
    opensAt: weekday === 6 || weekday === 7 ? "10:00" : opensAt,
    closesAt: weekday === 6 || weekday === 7 ? "18:00" : closesAt,
  }))
}

const templateTexts: Pick<
  MessageTemplate,
  "key" | "kind" | "subject" | "body" | "requiredFields"
>[] = [
  {
    key: "booking_confirmed",
    kind: "transactional",
    subject: "Rezervasyonun onaylandı: {session_name}",
    body: "Merhaba {member_name}, {session_time} tarihindeki {session_name} seansına yerin ayrıldı. Görüşmek üzere, {organization_name}.",
    requiredFields: ["session_name", "session_time"],
  },
  {
    key: "booking_cancelled",
    kind: "transactional",
    subject: "Rezervasyonun iptal edildi",
    body: "Merhaba {member_name}, {session_time} tarihindeki {session_name} rezervasyonun iptal edildi.",
    requiredFields: ["session_name", "session_time"],
  },
  {
    key: "spot_offered",
    kind: "transactional",
    subject: "{session_name} için yer açıldı",
    body: "Merhaba {member_name}, bekleme listesinde olduğun {session_name} seansında yer açıldı. Teklif süresi dolmadan kabul et.",
    requiredFields: ["session_name"],
  },
  {
    key: "payment_receipt",
    kind: "transactional",
    subject: "Ödeme makbuzun",
    body: "Merhaba {member_name}, ödemen alındı. Teşekkürler, {organization_name}.",
    requiredFields: [],
  },
  {
    key: "session_reminder",
    kind: "reminder",
    subject: "Yaklaşan seansın: {session_name}",
    body: "Merhaba {member_name}, {session_time} tarihinde {session_name} seansın var. Gelemeyeceksen iptal etmeyi unutma.",
    requiredFields: ["session_time"],
  },
  {
    key: "credits_low",
    kind: "reminder",
    subject: "Kalan hakkın: {credits_left}",
    body: "Merhaba {member_name}, paketinde {credits_left} seans hakkın kaldı. Yeni seanslar için paketini yenileyebilirsin.",
    requiredFields: ["credits_left"],
  },
  {
    key: "package_expiring",
    kind: "reminder",
    subject: "Paketin {expires_on} tarihinde bitiyor",
    body: "Merhaba {member_name}, paketin {expires_on} tarihinde sona erecek. Yenilemek için {organization_name} ekibine yazabilirsin.",
    requiredFields: ["expires_on"],
  },
  {
    key: "debt_reminder",
    kind: "reminder",
    subject: "Açık bakiye hatırlatması",
    body: "Merhaba {member_name}, {debt_amount} tutarında açık bakiyen görünüyor. Ödeme için {organization_name} ekibiyle görüşebilirsin.",
    requiredFields: ["debt_amount"],
  },
]

const contractText =
  "Bu sözleşme üye ile organizasyon arasındaki hizmet koşullarını düzenler. Paketler satın alındığı tarihteki koşullarla kullanılır. Rezervasyon ve iptal kuralları Politikalar bölümünde yayımlanır."
const privacyText =
  "Kişisel verilerin üyelik, rezervasyon ve ödeme işlemleri için işlenir. Verilerin yalnız hizmetin sunulduğu merkezle paylaşılır ve yasal saklama süresi bitince silinir."
const healthText =
  "Derslere katılmama engel bir sağlık durumum olmadığını, varsa eğitmene önceden bildireceğimi beyan ederim."

interface Context {
  now: Date
  organizations: readonly Organization[]
  centerIds: (organizationId: string) => string[]
  /** Active members of the organization, for acceptance counts. */
  members: (organizationId: string) => number
}

/**
 * Yönetim › Organizasyon records for every tenant. Days are relative to now,
 * like the rest of the seed (ADR-007).
 */
export function seedOrganizationAdmin(context: Context) {
  const { now, organizations } = context
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * dayMs).toISOString()
  const today = toCalendarDate(fromDate(now, "Europe/Istanbul"))
  const data = emptyOrganizationAdmin()

  for (const org of organizations) {
    const owner = [...Object.values(people), ...studioPeople()].find(
      (p) => p.id === org.ownerPersonId
    )
    const ownerName = owner ? `${owner.firstName} ${owner.lastName}` : org.name
    const set = org.setupCompleted
    const members = context.members(org.id)
    const age = Math.max(
      1,
      Math.round((now.getTime() - Date.parse(org.createdAt)) / dayMs)
    )

    data.workSchedules.push({
      organizationId: org.id,
      week:
        org.planId === "starter"
          ? week("08:00", "21:00", false)
          : week("07:00", "22:00", true),
      holidays: set ? upcomingHolidays(today, org.id) : [],
      updatedAt: set ? daysAgo(Math.min(age, 60)) : null,
      updatedByName: set ? ownerName : null,
    })

    for (const text of templateTexts) {
      data.messageTemplates.push({
        id: `msg_${org.id}_${text.key}`,
        organizationId: org.id,
        ...text,
        // One reminder text was retired at the Pro tenant.
        status:
          org.id === "org_pro" && text.key === "debt_reminder"
            ? "archived"
            : "active",
        updatedAt: null,
        updatedByName: null,
      })
    }

    data.reminderSettings.push({
      organizationId: org.id,
      sessionReminder: { enabled: true, hoursBefore: 3 },
      creditsLow: { enabled: true, threshold: 2 },
      packageExpiring: { enabled: true, daysBefore: 5 },
      debtReminder: { enabled: org.id === "org_business" },
      channels: { email: true, inApp: true },
      quietHours: { enabled: true, start: "22:00", end: "08:00" },
      updatedAt: null,
      updatedByName: null,
    })

    if (set) {
      const accepted = (share: number) => Math.round(members * share)
      data.documents.push(
        {
          id: `doc_${org.id}_contract`,
          organizationId: org.id,
          title: "Üyelik sözleşmesi",
          kind: "contract",
          requiresAcceptance: true,
          draft:
            org.id === "org_business"
              ? `${contractText} Dondurma talepleri en geç 24 saat önce iletilir.`
              : null,
          versions: [
            {
              version: 2,
              body: contractText,
              note: "İptal kuralları Politikalar'a taşındı.",
              publishedAt: daysAgo(Math.min(age - 1, 40)),
              publishedByName: ownerName,
              acceptances: accepted(0.82),
            },
            {
              version: 1,
              body: "Bu sözleşme üye ile organizasyon arasındaki hizmet koşullarını düzenler.",
              note: "İlk sürüm.",
              publishedAt: daysAgo(age),
              publishedByName: ownerName,
              acceptances: accepted(0.18),
            },
          ],
          updatedAt: org.id === "org_business" ? daysAgo(2) : null,
          updatedByName: org.id === "org_business" ? ownerName : null,
        },
        {
          id: `doc_${org.id}_privacy`,
          organizationId: org.id,
          title: "KVKK aydınlatma metni",
          kind: "privacy",
          requiresAcceptance: false,
          draft: null,
          versions: [
            {
              version: 1,
              body: privacyText,
              note: "İlk sürüm.",
              publishedAt: daysAgo(age),
              publishedByName: ownerName,
              acceptances: 0,
            },
          ],
          updatedAt: null,
          updatedByName: null,
        }
      )
      if (org.planId !== "starter") {
        data.documents.push({
          id: `doc_${org.id}_health`,
          organizationId: org.id,
          title: "Sağlık beyanı",
          kind: "health",
          requiresAcceptance: true,
          draft: null,
          versions: [
            {
              version: 1,
              body: healthText,
              note: "İlk sürüm.",
              publishedAt: daysAgo(Math.min(age - 1, 90)),
              publishedByName: ownerName,
              acceptances: accepted(0.94),
            },
          ],
          updatedAt: null,
          updatedByName: null,
        })
      }
    }

    data.policies.push({
      organizationId: org.id,
      versions:
        set && age > 30
          ? [
              {
                version: 2,
                policy: defaultPolicy,
                publishedAt: daysAgo(30),
                publishedByName: ownerName,
              },
              {
                version: 1,
                policy: { ...defaultPolicy, freeCancelHours: 24 },
                publishedAt: daysAgo(age),
                publishedByName: ownerName,
              },
            ]
          : [
              {
                version: 1,
                policy: defaultPolicy,
                publishedAt: daysAgo(age),
                publishedByName: ownerName,
              },
            ],
    })

    data.profiles.push({
      organizationId: org.id,
      displayName: org.name,
      contactEmail: `merhaba@${org.slug}.example.com`,
      phone: set ? "+90 212 555 01 00" : "",
      website: set ? `https://${org.slug}.example.com` : "",
      about: set
        ? `${org.name}, her seviyeye açık grup ve özel seanslar sunar.`
        : "",
      accent: org.planId === "business" ? "ocean" : "graphite",
      logoName: set ? `${org.slug}-logo.svg` : null,
      publicPage: {
        published: set && org.status !== "suspended",
        slug: org.slug,
        showSchedule: true,
        showInstructors: true,
        showEvents: org.planId !== "starter",
        applicationsOpen: set,
        availability: "status",
        consentText:
          "Organizasyonun benimle telefon veya e-posta ile iletişime geçmesini kabul ediyorum.",
        consentVersion: set ? 2 : 1,
      },
      updatedAt: set ? daysAgo(Math.min(age, 20)) : null,
      updatedByName: set ? ownerName : null,
    })

    data.securitySettings.push({
      organizationId: org.id,
      mfa: org.planId === "business" ? "managers" : "optional",
      sessionHours: 24,
      methods: { password: true, google: true },
      updatedAt: null,
      updatedByName: null,
    })

    data.billingProfiles.push({
      organizationId: org.id,
      legalName: `${org.name} Spor Hizmetleri Ltd. Şti.`,
      taxOffice: set ? "Kadıköy" : "",
      taxNumber: set ? "1234567890" : "",
      address: set ? "Caferağa Mah. Moda Cad. No: 12, Kadıköy, İstanbul" : "",
      email: `fatura@${org.slug}.example.com`,
    })

    data.ownership.push({
      organizationId: org.id,
      transfer: null,
      closure: null,
    })
  }

  // The studio's org. manager asked to run the last center; it waits for the owner.
  const asking = studioManagers[0]
  const lastCenter = studio.centers.at(-1)
  if (
    organizations.some((o) => o.id === "org_business") &&
    asking &&
    lastCenter
  )
    data.assignmentRequests.push({
      id: "asg_business_manager",
      organizationId: "org_business",
      personId: asking.id,
      personName: `${asking.firstName} ${asking.lastName}`,
      centerId: lastCenter.id,
      note: `Ocak sonuna kadar ${lastCenter.name}'yi ben yürüteyim.`,
      status: "pending",
      requestedAt: daysAgo(1),
      decidedAt: null,
    })

  data.applications.push(...seedApplications(context, daysAgo))
  return data
}

function seedApplications(
  context: Context,
  daysAgo: (days: number) => string
): Application[] {
  const hoursAgo = (hours: number) =>
    new Date(context.now.getTime() - hours * 3_600_000).toISOString()
  const base = {
    phone: null,
    message: "",
    consentVersion: 2,
    closeReason: null,
    handledAt: null,
    handledByName: null,
  } as const
  const rows: Application[] = [
    {
      ...base,
      id: "app_biz_1",
      organizationId: "org_business",
      name: "Derya Uçar",
      email: "derya.ucar@example.net",
      phone: "+90 532 000 11 22",
      interest: "trial",
      disciplineId: "dis_t_pilates",
      sessionLabel: null,
      message: "Bel fıtığım var, pilates için uygun bir seviye önerir misiniz?",
      status: "new",
      centerId: null,
      routing: null,
      receivedAt: hoursAgo(3),
    },
    {
      ...base,
      id: "app_biz_2",
      organizationId: "org_business",
      name: "Onur Yalçın",
      email: "onur.yalcin@example.net",
      interest: "info",
      disciplineId: "dis_t_salsa",
      sessionLabel: null,
      message: "Eşimle birlikte başlamak istiyoruz, hafta sonu grubu var mı?",
      status: "new",
      centerId: null,
      routing: null,
      receivedAt: hoursAgo(20),
    },
    {
      ...base,
      id: "app_biz_3",
      organizationId: "org_business",
      name: "Sophie Wagner",
      email: "sophie.wagner@example.net",
      interest: "trial",
      disciplineId: "dis_t_bachata",
      sessionLabel: "Bachata başlangıç · Pzt 18:30",
      status: "routed",
      centerId: "ctr_t_besiktas",
      routing: "auto",
      receivedAt: daysAgo(2),
      handledAt: daysAgo(2),
    },
    {
      ...base,
      id: "app_biz_4",
      organizationId: "org_business",
      name: "Pınar Ateş",
      email: "pinar.ates@example.net",
      interest: "trial",
      disciplineId: "dis_t_pilates",
      sessionLabel: null,
      status: "routed",
      centerId: "ctr_t_bostanci",
      routing: "manual",
      receivedAt: daysAgo(4),
      handledAt: daysAgo(3),
      handledByName: studioManagers[0]
        ? `${studioManagers[0].firstName} ${studioManagers[0].lastName}`
        : null,
    },
    {
      ...base,
      id: "app_biz_5",
      organizationId: "org_business",
      name: "Test Test",
      email: "asdf@example.net",
      interest: "info",
      disciplineId: null,
      sessionLabel: null,
      message: "asdf",
      status: "closed",
      centerId: null,
      routing: null,
      closeReason: "spam",
      receivedAt: daysAgo(6),
      handledAt: daysAgo(6),
      handledByName: `${studioOwner.firstName} ${studioOwner.lastName}`,
    },
    {
      ...base,
      id: "app_pro_1",
      organizationId: "org_pro",
      name: "Batuhan Er",
      email: "batuhan.er@example.net",
      interest: "trial",
      disciplineId: "dis_pro_salsa",
      sessionLabel: "Salsa başlangıç · Sal 20:00",
      status: "routed",
      centerId: "ctr_pro_kadikoy",
      routing: "auto",
      receivedAt: hoursAgo(5),
      handledAt: hoursAgo(5),
    },
    {
      ...base,
      id: "app_pro_2",
      organizationId: "org_pro",
      name: "Aslı Tunç",
      email: "asli.tunc@example.net",
      interest: "info",
      disciplineId: "dis_pro_reformer",
      sessionLabel: null,
      message: "Özel seans fiyatlarını öğrenebilir miyim?",
      status: "new",
      centerId: null,
      routing: null,
      receivedAt: daysAgo(1),
    },
    {
      ...base,
      id: "app_starter_1",
      organizationId: "org_starter",
      name: "Gül Karaca",
      email: "gul.karaca@example.net",
      interest: "trial",
      disciplineId: "dis_starter_hatha",
      sessionLabel: null,
      status: "new",
      centerId: null,
      routing: null,
      receivedAt: hoursAgo(9),
    },
  ]
  return rows.filter((r) => context.centerIds(r.organizationId).length > 0)
}
