import type { Faker } from "@faker-js/faker"
import type {
  InboxMessage,
  PrivateRequest,
  WaitlistOffer,
} from "@workspace/contracts/desk"
import type { Center } from "@workspace/contracts/organization"
import type { Binding, Person } from "@workspace/contracts/person"
import type { Booking, Session } from "@workspace/contracts/schedule"

import { accountEmail } from "../account"
import { addMinutes, localTimeToUtc, localToday } from "./clock"

/** The records of the center front desk, built from the generated world. */
export interface DeskSeed {
  privateRequests: PrivateRequest[]
  inboxMessages: InboxMessage[]
  waitlistOffers: WaitlistOffer[]
}

interface DeskInput {
  faker: Faker
  now: Date
  centers: readonly Center[]
  people: readonly Person[]
  bindings: readonly Binding[]
  sessions: readonly Session[]
  bookings: readonly Booking[]
}

const subjects = [
  {
    subject: "Paket yenileme",
    body: "Merhaba, 8 seanslık paketim bu hafta bitiyor. Aynı paketi yenilemek istiyorum, ödemeyi derste yapabilir miyim?",
  },
  {
    subject: "Perşembe dersine gelemiyorum",
    body: "Perşembe akşamki dersime iş nedeniyle gelemeyeceğim. Hakkım yanmadan başka bir güne alabilir misiniz?",
  },
  {
    subject: "Fatura talebi",
    body: "Geçen ay yaptığım ödeme için şirket adına fatura kesilmesini rica ediyorum. Vergi bilgilerimi ekte gönderiyorum.",
  },
  {
    subject: "Dondurma isteği",
    body: "Ayın 20'sine kadar şehir dışındayım. Paketimi bu süre için dondurabilir misiniz?",
  },
  {
    subject: "Seviye önerisi",
    body: "Başlangıç grubunda üçüncü ayım. Orta seviyeye geçmem için eğitmenin görüşünü alabilir miyim?",
  },
  {
    subject: "Park yeri",
    body: "Akşam derslerinde stüdyonun yakınında park yeri var mı? Yeni başladım, bilgi verirseniz sevinirim.",
  },
] as const

const formSubjects = [
  {
    subject: "Deneme dersi",
    body: "Daha önce hiç dans etmedim. Hafta içi akşam bir deneme dersine katılmak istiyorum.",
  },
  {
    subject: "Fiyat bilgisi",
    body: "Reformer derslerinin aylık ücretini ve paket seçeneklerini öğrenebilir miyim?",
  },
] as const

const requestNotes = [
  "Düğün dansımız için iki kişilik ders istiyoruz.",
  "Dönüşlerde zorlanıyorum, teknik çalışmak istiyorum.",
  null,
  "Bel fıtığım var, eğitmenin bilmesini isterim.",
] as const

function fullName(p: Person) {
  return `${p.firstName} ${p.lastName}`
}

/**
 * Private session requests and inbox messages per active center, and one open
 * waiting list offer where a waiting list exists. Everything is relative to now.
 */
export function seedDesk({
  faker,
  now,
  centers,
  people,
  bindings,
  sessions,
  bookings,
}: DeskInput): DeskSeed {
  const seed: DeskSeed = {
    privateRequests: [],
    inboxMessages: [],
    waitlistOffers: [],
  }
  const nowIso = now.toISOString()
  const peopleById = new Map(people.map((p) => [p.id, p]))
  let requestCount = 0
  let messageCount = 0

  for (const center of centers) {
    if (center.status !== "active") continue
    const members = bindings
      .filter(
        (b) =>
          b.scope === "member" &&
          b.status === "active" &&
          b.homeCenterId === center.id
      )
      .flatMap((b) => peopleById.get(b.personId) ?? [])
    const instructors = bindings.filter(
      (b) =>
        b.scope === "instructor" &&
        b.role === "instructor" &&
        b.status === "active" &&
        b.centerId === center.id
    )
    const disciplineOf = new Map(
      sessions
        .filter((s) => s.centerId === center.id)
        .map((s) => [s.instructorId, s.disciplineId])
    )
    if (members.length === 0) continue
    const today = localToday(now, center.timeZone)

    // Private lesson requests: two waiting, one proposed, one declined.
    const statuses: PrivateRequest["status"][] = [
      "pending",
      "pending",
      "proposed",
      "declined",
    ]
    statuses.forEach((status, index) => {
      const person = members[(index * 7) % members.length]
      const teacher = instructors[index % Math.max(1, instructors.length)]
      const disciplineId = teacher && disciplineOf.get(teacher.personId)
      if (!person || !teacher || !disciplineId) return
      const day = today.add({ days: 2 + index })
      const startsAt = localTimeToUtc(
        day,
        ["11:00", "14:00", "17:00"][index % 3] ?? "11:00",
        center.timeZone
      )
      requestCount++
      seed.privateRequests.push({
        id: `prq_${String(requestCount).padStart(4, "0")}`,
        centerId: center.id,
        personId: person.id,
        personName: fullName(person),
        instructorId: teacher.personId,
        disciplineId,
        startsAt,
        durationMinutes: index % 2 === 0 ? 60 : 45,
        note: requestNotes[index % requestNotes.length] ?? null,
        status,
        proposal:
          status === "proposed"
            ? {
                startsAt: localTimeToUtc(
                  day.add({ days: 1 }),
                  "12:00",
                  center.timeZone
                ),
                answerBy: addMinutes(nowIso, 2 * 24 * 60),
                message: "Bu saat dolu, ertesi gün öğlen uygun.",
              }
            : null,
        reason:
          status === "declined"
            ? "Eğitmenin bu hafta özel ders saati kalmadı."
            : null,
        withdrawnBy: null,
        roomId: null,
        sessionId: null,
        createdAt: addMinutes(nowIso, -(index + 1) * 5 * 60),
      })
    })

    // Inbox: member mail and public form messages, newest first, two archived.
    const writers = faker.helpers.arrayElements(members, subjects.length)
    subjects.forEach((text, index) => {
      const person = writers[index]
      if (!person) return
      messageCount++
      const receivedAt = addMinutes(nowIso, -(index * 9 + 1) * 60 - index * 7)
      seed.inboxMessages.push({
        id: `msg_${String(messageCount).padStart(4, "0")}`,
        centerId: center.id,
        personId: person.id,
        fromName: fullName(person),
        fromEmail: accountEmail(person),
        channel: index % 3 === 2 ? "app" : "email",
        subject: text.subject,
        body: text.body,
        receivedAt,
        readAt: index < 2 ? null : addMinutes(receivedAt, 30),
        archivedAt: index >= 4 ? addMinutes(receivedAt, 90) : null,
      })
    })
    formSubjects.forEach((text, index) => {
      const firstName = faker.person.firstName()
      const lastName = faker.person.lastName()
      messageCount++
      seed.inboxMessages.push({
        id: `msg_${String(messageCount).padStart(4, "0")}`,
        centerId: center.id,
        personId: null,
        fromName: `${firstName} ${lastName}`,
        fromEmail: faker.internet
          .email({ firstName, lastName, provider: "example.com" })
          .toLowerCase(),
        channel: "public_form",
        subject: text.subject,
        body: text.body,
        receivedAt: addMinutes(nowIso, -(index * 26 + 3) * 60),
        readAt: null,
        archivedAt: null,
      })
    })
  }

  // The first person waiting for the soonest full session has a running offer.
  const waiting = bookings
    .filter((b) => b.status === "waitlisted")
    .flatMap((b) => {
      const session = sessions.find((s) => s.id === b.sessionId)
      // An offer means a place is open: only a full session's queue waits for one.
      const placed = bookings.filter(
        (x) => x.sessionId === b.sessionId && x.status === "booked"
      ).length
      return session && session.startsAt > nowIso && placed >= session.capacity
        ? [{ b, session }]
        : []
    })
    .toSorted(
      (x, y) =>
        x.session.startsAt.localeCompare(y.session.startsAt) ||
        x.b.createdAt.localeCompare(y.b.createdAt)
    )[0]
  if (waiting) {
    seed.waitlistOffers.push({
      bookingId: waiting.b.id,
      offeredAt: addMinutes(nowIso, -40),
      expiresAt: addMinutes(nowIso, 80),
    })
  }
  return seed
}
