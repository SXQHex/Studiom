import { z } from "zod"

import appData from "./app-data.json" with { type: "json" }

/**
 * The studio of the target (ADR-030): the organization, its centers and rooms, members and
 * instructors, read from the target's own data arrays (`app-data.json`, written by
 * `pnpm target:data`). Names, order and counts are the target's; nothing here is typed by
 * hand, so a change in the target shows up in the mock after the fixture is written again.
 */

const fixture = z.object({
  data: z.record(z.string(), z.object({ value: z.unknown() })),
})
const arrays = fixture.parse(appData).data

function read<Schema extends z.ZodType>(key: string, schema: Schema) {
  const entry = arrays[key]
  if (!entry) throw new Error(`The target has no data array ${key}`)
  return schema.parse(entry.value)
}

const centers = read(
  "CEN",
  z.array(
    z.object({
      id: z.number(),
      n: z.string(),
      loc: z.string(),
      mgr: z.array(z.string()),
      on: z.boolean(),
      mem: z.number(),
      sal: z.number(),
    })
  )
)
/** Rooms of the first center, as Stüdyo › Dersler ve salonlar lists them. */
const firstCenterRooms = read(
  "ROOMS@5411",
  z.array(z.object({ n: z.string(), cap: z.number() }))
)
/** Rooms of the other centers: the target names only how many there are. */
const groupRooms = read("ROOMS@5734", z.record(z.string(), z.number()))
const disciplineNames = read("KD", z.array(z.string()))
const team = read(
  "TEAM",
  z.array(
    z.object({
      n: z.string(),
      m: z.string(),
      own: z.boolean(),
      st: z.boolean(),
    })
  )
)
const organizationManagers = read("OM", z.array(z.string()))
const instructors = read(
  "IN",
  z.array(
    z.object({
      id: z.number(),
      n: z.string(),
      mail: z.string(),
      on: z.boolean(),
      d: z.array(z.string()),
    })
  )
)
/** Teaching hours of each instructor (by `IN` id), Monday first; null on a day off. */
const availability = read(
  "AV",
  z.record(z.string(), z.array(z.tuple([z.string(), z.string()]).nullable()))
)
/** Closures of Stüdyo › Kapanışlar; `coach` ones are an instructor's leave. */
const closures = read(
  "CL",
  z.array(
    z.object({
      k: z.enum(["studio", "room", "coach"]),
      who: z.string(),
      from: z.string(),
      to: z.string(),
      why: z.string(),
      past: z.boolean().optional(),
    })
  )
)
/** Etkinlikler: workshops and practice nights, with their day, hours and room. */
const outings = read(
  "E",
  z.array(
    z.object({
      t: z.string(),
      type: z.enum(["pratik", "atolye"]),
      st: z.enum(["draft", "pub", "done", "cancel"]),
      d: z.string(),
      s: z.string(),
      e: z.string(),
      loc: z.enum(["in", "out"]),
      room: z.string(),
      cap: z.number().nullable(),
      fee: z.number(),
      prods: z.array(z.string()),
      duty: z.array(z.string()),
      doc: z.string(),
      why: z.string().optional(),
      reg: z.array(z.object({ $expr: z.string() })),
      att: z.object({
        on: z.boolean(),
        act: z.string(),
        why: z.string(),
        closed: z.boolean(),
      }),
      dv: z.record(z.string(), z.enum(["ok", "wait"])),
    })
  )
)
const members = read(
  "stu",
  z.array(
    z.object({
      id: z.number(),
      n: z.string(),
      on: z.boolean(),
      /** `c` = counted lessons, `t` = unlimited for a period. */
      k: z.enum(["c", "t"]),
      tot: z.number().optional(),
      av: z.number().optional(),
      debt: z.number(),
      pkg: z.string(),
      per: z.string(),
      ended: z.boolean().optional(),
      /** The member's next class in the program week, "Çar 14:30". */
      next: z.string().optional(),
    })
  )
)
const packages = read(
  "PKS",
  z.array(
    z.object({
      n: z.string(),
      t: z.enum(["c", "t"]),
      ders: z.number(),
      gun: z.number(),
      fiyat: z.number(),
      on: z.boolean(),
      arc: z.boolean(),
      frzd: z.number(),
    })
  )
)
/** Which centers sell which package. */
const packageCenters = read(
  "PROD",
  z.array(z.object({ n: z.string(), use: z.array(z.number()) }))
)
const policies = read(
  "POL@2900",
  z.array(z.object({ id: z.string(), v: z.string() }))
)
const weekly = read(
  "S@927",
  z.array(
    z.object({
      id: z.string(),
      d: z.number(),
      s: z.number(),
      l: z.number(),
      t: z.string(),
      r: z.string(),
      /** Places booked in the program's week. */
      h: z.number(),
      c: z.number(),
      p: z.number().optional(),
      /** Cancelled in the program's week. */
      x: z.number().optional(),
      /** The fixed group: members booked every week. */
      grp: z.array(z.string()).optional(),
    })
  )
)
const coaches = read("COACH", z.record(z.string(), z.string()))
/** Seans detayı: the people of its session, short names first ("Cem D."). */
const category = z.enum(["Erkek", "Kadın"])
const detailPeople = read(
  "people",
  z.array(
    z.tuple([
      z.string(),
      z.string(),
      category,
      z.string(),
      z.enum(["active", "cancelled"]),
    ])
  )
)
/** Seans detayı: the places of each category. */
const categoryPlaces = read("CAP", z.record(category, z.number()))
/** Seans detayı: the waiting list and the outcomes of its offers. */
const detailWaitlist = read(
  "WL",
  z.array(
    z.object({
      n: z.string(),
      cat: category,
      at: z.string(),
      st: z.enum(["wait", "offer", "acc", "rej", "exp", "out"]),
      res: z.string().optional(),
    })
  )
)
/** Class types of Stüdyo › Dersler; the private lesson's teacher is only named here. */
const classTypes = read(
  "TY",
  z.array(z.object({ n: z.string(), c: z.string() }))
)
/** Özel ders talepleri: each request, its asked time and how it ended. */
const requestRows = read(
  "R",
  z.array(
    z.object({
      n: z.string(),
      day: z.string(),
      t: z.string(),
      coach: z.string(),
      asked: z.string(),
      st: z.enum(["pend", "alt", "ok", "no", "wd"]),
      alt: z.string().optional(),
      until: z.string().optional(),
      note: z.string(),
      res: z.string().optional(),
    })
  )
)
/** Belgeler: the member documents, who accepted which version, and the members' order. */
const documentRows = read(
  "DOCS",
  z.array(
    z.object({
      id: z.number(),
      n: z.string(),
      v: z.number(),
      need: z.array(z.string()),
      st: z.string(),
    })
  )
)
const acceptances = read(
  "ACC@6279",
  z.record(z.string(), z.array(z.enum(["ok", "old", "none"])))
)
const documentMembers = read("M@6271", z.array(z.string()))
/** The program's short weekday names, Monday first. */
const weekdayNames = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]
/** Sample values of the message templates; the studio's name is one of them. */
const sample = read("SAMPLE", z.object({ studyo_adi: z.string() }))

/** The target's "today": Wednesday 4 November 2026; dates are kept as offsets from it. */
const targetToday = { year: 2026, month: 11, day: 4 }

export interface TargetPerson {
  id: string
  firstName: string
  lastName: string
  locale: "tr"
  email: string
  phone: string
}

/** "Ayşe Y." in the target stands for the team member Ayşe Yılmaz. */
function fullName(short: string, names: readonly string[]) {
  const [first = "", initial = ""] = short.replace(".", "").split(" ")
  const found = names.find((n) => {
    const [f = "", l = ""] = n.split(" ")
    return f === first && l.startsWith(initial)
  })
  if (!found) throw new Error(`No one in the target matches ${short}`)
  return found
}

function ascii(text: string) {
  return text
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]/g, "")
}

const people = new Map<string, TargetPerson>()
function person(name: string, email: string, phone: string): TargetPerson {
  const known = people.get(name)
  if (known) return known
  const parts = name.split(" ")
  const lastName = parts.pop() ?? ""
  const created: TargetPerson = {
    id: `per_t_${ascii(parts.join(""))}_${ascii(lastName)}`,
    firstName: parts.join(" "),
    lastName,
    locale: "tr",
    email,
    phone,
  }
  people.set(name, created)
  return created
}

const teamNames = team.map((t) => t.n)
const teamPerson = (name: string) => {
  const member = team.find((t) => t.n === name)
  return person(name, member?.m ?? `${ascii(name)}@ornek.test`, "")
}

const owner = team.find((t) => t.own)
if (!owner) throw new Error("The target team has no owner")

export const studioOwner = teamPerson(owner.n)
export const studioManagers = organizationManagers.map((m) =>
  teamPerson(fullName(m, teamNames))
)

/** Days from the target's today to a date it writes as YYYY-MM-DD. */
function isoOffset(text: string) {
  const [year = 0, month = 1, day = 1] = text.split("-").map(Number)
  return Math.round(
    (Date.UTC(year, month - 1, day) -
      Date.UTC(targetToday.year, targetToday.month - 1, targetToday.day)) /
      86_400_000
  )
}

const studioInstructors = instructors.map((i) => {
  const hours = availability[String(i.id)]
  return {
    person: person(i.n, i.mail, ""),
    active: i.on,
    /** Class types the instructor gives (Stüdyo › Eğitmenler). */
    classes: i.d,
    /** Teaching hours Monday to Sunday; null when the target sets none. */
    week:
      hours === undefined
        ? null
        : Array.from({ length: 7 }, (_, day) => {
            const span = hours[day]
            return span ? { from: span[0], to: span[1] } : null
          }),
    /** Leaves still to come, as days from the target's today. */
    leaves: closures
      .filter((c) => c.k === "coach" && c.who === i.n && c.past !== true)
      .map((c) => ({
        fromOffset: isoOffset(c.from),
        toOffset: isoOffset(c.to),
        reason: c.why,
      })),
  }
})

const allDisciplines = disciplineNames.map((name) => ({
  id: `dis_t_${ascii(name)}`,
  name,
}))

/** A class type of the program ("Salsa orta") is a discipline and a level. */
function classType(title: string) {
  const discipline = allDisciplines
    .toSorted((a, b) => b.name.length - a.name.length)
    .find((d) => title.startsWith(d.name))
  if (!discipline) return null
  const rest = title.slice(discipline.name.length).trim()
  const level =
    rest === "başlangıç"
      ? "beginner"
      : rest === "orta"
        ? "intermediate"
        : rest === "ileri"
          ? "advanced"
          : "all"
  return { disciplineId: discipline.id, level } as const
}

const centerIds = centers.map((c, i) => ({
  id: `ctr_t_${ascii(c.n.split(" ")[0] ?? String(i))}`,
  target: c.id,
}))
const centerId = (targetId: number) => {
  const found = centerIds.find((c) => c.target === targetId)
  if (!found) throw new Error(`No center ${String(targetId)} in the target`)
  return found.id
}

const cancelHours = Number.parseInt(
  policies.find((p) => p.id === "iptal")?.v ?? "",
  10
)

export const studioTemplates = packages
  .filter((p) => p.on && !p.arc)
  .map((p) => ({
    id: `tpl_t_${ascii(p.n)}`,
    name: p.n,
    kind: p.n.startsWith("Deneme") ? ("trial" as const) : ("standard" as const),
    disciplineIds: allDisciplines.map((d) => d.id),
    credits: p.t === "t" ? null : p.ders,
    validityDays: p.gun,
    freezeDays: p.frzd,
    cancelHours,
    centerIds: (
      packageCenters.find((c) => c.n === p.n)?.use ?? centers.map((c) => c.id)
    ).map(centerId),
    price: p.fiyat,
    currency: "TRY" as const,
    makeupMax: 0,
  }))

const templateId = (name: string) => {
  const found = studioTemplates.find((t) => t.name === name)
  if (!found) throw new Error(`No package ${name} in the target`)
  return found.id
}

const monthNames = [
  "Oca",
  "Şub",
  "Mar",
  "Nis",
  "May",
  "Haz",
  "Tem",
  "Ağu",
  "Eyl",
  "Eki",
  "Kas",
  "Ara",
]

/** Days from the target's today to "15 Eki" or "1 Kasım", in the nearest year. */
function offsetOf(text: string) {
  const [dayText = "", monthText = ""] = text.trim().split(" ")
  const month = monthNames.findIndex((m) => monthText.startsWith(m)) + 1
  if (month === 0) throw new Error(`Not a target date: ${text}`)
  const day = Number.parseInt(dayText, 10)
  const today = Date.UTC(
    targetToday.year,
    targetToday.month - 1,
    targetToday.day
  )
  const candidates = [-1, 0, 1].map((y) =>
    Math.round(
      (Date.UTC(targetToday.year + y, month - 1, day) - today) / 86_400_000
    )
  )
  return candidates.reduce((best, next) =>
    Math.abs(next) < Math.abs(best) ? next : best
  )
}

/** "1 Eki - 31 Ara" and "1 - 30 Kasım" as offsets of the first and last day. */
function periodOf(text: string) {
  const [from = "", to = ""] = text.split(" - ")
  const end = offsetOf(to)
  const month = to.trim().split(" ")[1] ?? ""
  return {
    startOffset: from.includes(" ")
      ? offsetOf(from)
      : offsetOf(`${from} ${month}`),
    endOffset: end,
  }
}

export interface StudioMember {
  person: TargetPerson
  templateId: string
  startOffset: number
  endOffset: number
  /** Lessons spent or set aside; null for an unlimited package. */
  creditsUsed: number | null
  debt: number
  /** Ended, used up or expired: the target lists the member as Pasif. */
  active: boolean
  /** The class the member comes to next, as the program labels it ("Çar 14:30"). */
  next: string | null
}

const studioMembers: StudioMember[] = members.map((m) => {
  const [first = "", last = ""] = m.n.split(" ")
  const { startOffset, endOffset } = periodOf(m.per)
  return {
    // The target's own address and number rule (Üyeler).
    person: person(
      m.n,
      `${ascii(first)}.${ascii(last)}@ornek.test`,
      `+90 532 000 00 ${String(m.id).padStart(2, "0")}`
    ),
    templateId: templateId(m.pkg),
    startOffset,
    endOffset,
    creditsUsed: m.k === "c" ? (m.tot ?? 0) - (m.av ?? 0) : null,
    debt: m.debt,
    active: m.on,
    next: m.next === undefined || m.next === "" ? null : m.next,
  }
})

/** "3 Kas 12:05" of the target: a day from its today and a wall-clock time. */
export interface TargetMoment {
  dayOffset: number
  time: string
}

function momentOf(text: string): TargetMoment {
  const parts = text.trim().split(" ")
  return {
    dayOffset: offsetOf(parts.slice(0, 2).join(" ")),
    time: parts[2] ?? "00:00",
  }
}

/** The target's categories are the dance roles: Erkek leads, Kadın follows. */
const roleOf = (c: z.infer<typeof category>) =>
  c === "Erkek" ? ("leader" as const) : ("follower" as const)

const outcomes = {
  wait: "waiting",
  offer: "waiting",
  acc: "accepted",
  rej: "declined",
  exp: "expired",
  out: "removed",
} as const

/**
 * The session the target's Seans detayı shows (`seans`, the program's slot `f`): its
 * participants in order with their category, the category places and the waiting list.
 * A person the target names who is not a member of the first center (`Baran Yücel`) is
 * `null`: a member of another center whose package is valid here stands in.
 */
export interface DetailSeed {
  roleCapacity: { leader: number; follower: number }
  roster: {
    person: TargetPerson
    role: "leader" | "follower"
    cancelled: boolean
  }[]
  waitlist: {
    person: TargetPerson | null
    role: "leader" | "follower"
    joined: TargetMoment
    outcome: (typeof outcomes)[keyof typeof outcomes]
    resolved: TargetMoment | null
  }[]
}

function memberNamed(name: string) {
  return (
    studioMembers.find(
      (m) => `${m.person.firstName} ${m.person.lastName}` === name
    )?.person ?? null
  )
}

const memberNames = () =>
  studioMembers.map((m) => `${m.person.firstName} ${m.person.lastName}`)

const detailSeed: DetailSeed = {
  roleCapacity: {
    leader: categoryPlaces.Erkek ?? 0,
    follower: categoryPlaces.Kadın ?? 0,
  },
  roster: detailPeople.map(([short, , cat, , state]) => {
    const found = memberNamed(fullName(short, memberNames()))
    if (!found) throw new Error(`No member ${short} in the target`)
    return {
      person: found,
      role: roleOf(cat),
      cancelled: state === "cancelled",
    }
  }),
  waitlist: detailWaitlist.map((w) => ({
    person: memberNamed(w.n),
    role: roleOf(w.cat),
    joined: momentOf(w.at),
    outcome: outcomes[w.st],
    resolved: w.res === undefined ? null : momentOf(w.res),
  })),
}

interface StudioSlot {
  weekday: number
  time: string
  minutes: number
  room: string
  capacity: number
  booked: number
  label: string
  title: string
  instructor: TargetPerson
  disciplineId: string
  level: "all" | "beginner" | "intermediate" | "advanced"
  members: TargetPerson[]
  once: boolean
  /** Cancelled in the program's week; it stays on the program, struck through. */
  cancelled: boolean
  /** Members of the class's fixed group, booked into every week (Ö2). */
  group: TargetPerson[]
  /** The session of Seans detayı, in the program's week. */
  detail?: DetailSeed
}

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

const instructorNamed = (short: string) =>
  person(
    fullName(
      short,
      instructors.map((i) => i.n)
    ),
    "",
    ""
  )

/** "Özel ders · Selin Aksoy": the class type and the member it is for. */
function privateLesson(title: string) {
  const [type = "", member = ""] = title.split(" · ")
  const coach = classTypes.find((c) => c.n === type)?.c
  const booked = studioMembers.find(
    (m) => `${m.person.firstName} ${m.person.lastName}` === member
  )
  // The target gives a private lesson no discipline; it is held under the studio's first.
  const discipline = allDisciplines[0]
  if (!coach || !booked || !discipline) return null
  return {
    title: type,
    instructor: instructorNamed(coach),
    disciplineId: discipline.id,
    level: "all" as const,
    members: [booked.person],
    /** A private lesson is held once, in the program's week. */
    once: true,
  }
}

/**
 * A class that is not one discipline and level ("Hafta sonu atölyesi") is held under its
 * teacher's first class type.
 */
function teacherClassType(coach: string) {
  const teacher = instructors.find(
    (i) =>
      i.n ===
      fullName(
        coach,
        instructors.map((x) => x.n)
      )
  )
  const first = teacher?.d[0]
  return first === undefined ? null : classType(first)
}

/**
 * The program's week of the first center: weekly classes and the private lessons of
 * accepted requests, each with the places the target shows booked.
 */
const schedule = weekly.flatMap((s): StudioSlot[] => {
  const coach = coaches[s.t]
  const type = s.p
    ? null
    : (classType(s.t) ?? (coach ? teacherClassType(coach) : null))
  const lesson = s.p ? privateLesson(s.t) : null
  const shared = {
    weekday: s.d + 1,
    time: clock(s.s),
    minutes: s.l,
    room: s.r,
    capacity: s.c,
    booked: s.h,
    label: `${weekdayNames[s.d] ?? ""} ${clock(s.s)}`,
    cancelled: s.x === 1,
    group: (s.grp ?? []).map((name) => {
      const member = studioMembers.find(
        (m) => `${m.person.firstName} ${m.person.lastName}` === name
      )
      if (!member) throw new Error(`No member ${name} in the target`)
      return member.person
    }),
  }
  if (lesson) return [{ ...shared, ...lesson }]
  if (!type || !coach) return []
  return [
    {
      ...shared,
      // app.js opens Seans detayı for the program's slot `f` of this week.
      ...(s.id === "f" ? { detail: detailSeed } : {}),
      title: s.t,
      instructor: instructorNamed(coach),
      members: [],
      once: false,
      ...type,
    },
  ]
})

/**
 * The documents a member still has to accept before booking (`SHARED.pendingDocs` with
 * "Rezervasyon"): published ones they have not accepted in their current version.
 */
function bookingDocuments(name: string) {
  const index = documentMembers.indexOf(name)
  if (index < 0) return []
  return documentRows
    .filter(
      (d) =>
        d.st === "on" &&
        d.need.includes("Rezervasyon") &&
        acceptances[String(d.id)]?.[index] !== "ok"
    )
    .map((d) => `${d.n} v${String(d.v)}`)
}

/** "16:00 - 17:00" as its start and its minutes. */
function spanOf(text: string) {
  const [from = "", to = ""] = text.split(" - ")
  return { time: from, minutes: minutesOfClock(to) - minutesOfClock(from) }
}

/** "16:30" as minutes after midnight. */
function minutesOfClock(text: string) {
  const [h = 0, m = 0] = text.split(":").map(Number)
  return h * 60 + m
}

/** "Cum 6 Kas" without its weekday, as days from the target's today. */
const dayOffsetOf = (text: string) =>
  offsetOf(text.split(" ").slice(1).join(" "))

const requestStatus = {
  pend: "pending",
  alt: "proposed",
  ok: "accepted",
  no: "declined",
  wd: "withdrawn",
} as const

export interface StudioRequest {
  person: TargetPerson
  instructor: TargetPerson
  dayOffset: number
  time: string
  minutes: number
  askedOffset: number
  status: (typeof requestStatus)[keyof typeof requestStatus]
  note: string | null
  proposal: { dayOffset: number; time: string; answerBy: TargetMoment } | null
  reason: string | null
}

/** The first center's private lesson requests, newest asked first as the target lists them. */
const studioRequests: StudioRequest[] = requestRows.map((r) => {
  const asker = memberNamed(r.n)
  if (!asker) throw new Error(`No member ${r.n} in the target`)
  const [altDay = "", altSpan = ""] = (r.alt ?? "").split(", ")
  const span = spanOf(r.t)
  return {
    person: asker,
    instructor: instructorNamed(r.coach),
    dayOffset: dayOffsetOf(r.day),
    time: span.time,
    minutes: span.minutes,
    askedOffset: offsetOf(r.asked),
    status: requestStatus[r.st],
    note: r.note === "" ? null : r.note,
    proposal:
      r.alt === undefined || r.until === undefined
        ? null
        : {
            dayOffset: dayOffsetOf(altDay),
            time: spanOf(altSpan).time,
            answerBy: momentOf(r.until),
          },
    reason:
      r.st === "no" && r.res !== undefined
        ? r.res.replace(/^Reddedildi: /, "")
        : null,
  }
})

/** Members of the first center with documents to accept, by person id. */
const studioDocuments = documentMembers.flatMap((name) => {
  const signer = memberNamed(name)
  const documents = bookingDocuments(name)
  return signer && documents.length > 0 ? [{ person: signer, documents }] : []
})

const eventStatus = {
  draft: "draft",
  pub: "published",
  done: "done",
  cancel: "cancelled",
} as const

const eventMethod = { Havale: "transfer", Nakit: "cash", Kart: "card" } as const

/**
 * One registration of the target, written as a call: `R('Selin Aksoy', 'paid', 450,
 * { m: 'Havale' })`. The name, payment and amount are its arguments; the last one
 * may carry the method, a warning or a cancelled place.
 */
export interface StudioRegistration {
  person: TargetPerson
  payment: "free" | "paid" | "due"
  amount: number
  method: (typeof eventMethod)[keyof typeof eventMethod] | null
  warning: string | null
  cancelled: boolean
  mark: "attended" | "no_show" | null
}

function registrationOf(text: string): StudioRegistration {
  const call =
    /^R\('([^']+)', '(free|paid|due)'(?:, (\d+))?(?:, \{(.*)\})?\)$/.exec(text)
  if (!call) throw new Error(`Unreadable registration ${text}`)
  const [, name = "", payment = "free", amount = "0", extra = ""] = call
  const asker = memberNamed(name)
  if (!asker) throw new Error(`No member ${name} in the target`)
  const method = /m: '([^']+)'/.exec(extra)?.[1]
  const warning = /warn: '((?:[^'\\]|\\.)*)'/.exec(extra)?.[1]
  return {
    person: asker,
    payment: z.enum(["free", "paid", "due"]).parse(payment),
    amount: Number(amount),
    method:
      method === undefined
        ? null
        : eventMethod[z.enum(["Havale", "Nakit", "Kart"]).parse(method)],
    warning: warning === undefined ? null : warning.replaceAll("\\'", "'"),
    cancelled: /st: 'cancel'/.test(extra),
    mark: z
      .enum(["attended", "no_show"])
      .nullable()
      .parse(/mk: '([^']+)'/.exec(extra)?.[1] ?? null),
  }
}

/** The first center's events, as days from the target's today (Ö1). */
const studioEvents = outings.map((e) => ({
  title: e.t,
  kind: e.type === "pratik" ? ("practice" as const) : ("workshop" as const),
  status: eventStatus[e.st],
  dayOffset: isoOffset(e.d),
  time: e.s,
  endTime: e.e,
  room: e.loc === "in" ? e.room : null,
  capacity: e.cap,
  fee: e.type === "pratik" ? null : e.fee,
  products: e.prods,
  duty: e.duty.map(instructorNamed),
  document: e.doc === "" ? null : e.doc,
  cancelReason: e.why ?? null,
  registrations: e.reg.map((r) => registrationOf(r.$expr)),
  attendance: {
    actualStart: e.att.on ? e.att.act : null,
    reason: e.att.why === "" ? null : e.att.why,
    closed: e.att.closed,
  },
  verified: Object.entries(e.dv)
    .filter(([, state]) => state === "ok")
    .map(([name]) => instructorNamed(name)),
}))

/**
 * The second records of Kişileri birleştir's suggestions (target `MG`): a manager entered a
 * member again. The target builds them in its script, not in a data array, so they are
 * written here from it; the Üyeler list shows each one as a passive trial member.
 */
export interface StudioDuplicate {
  person: Omit<TargetPerson, "email"> & { email: string | null }
  /** Whether the record has its own account (target `acct`). */
  account: boolean
  /** The day the record was opened, from the target's today ("Yönetici, 20 Eki 2026"). */
  createdOffset: number
  member: StudioMember
}

function duplicateOf(
  name: string,
  values: {
    email: string | null
    phone?: string
    account: boolean
    createdOffset: number
    debt: number
  }
): StudioDuplicate {
  const original = memberNamed(name)
  if (!original) throw new Error(`No member ${name} in the target`)
  const record = {
    ...original,
    id: `${original.id}_2`,
    email: values.email,
    phone: values.phone ?? original.phone,
  }
  return {
    person: record,
    account: values.account,
    createdOffset: values.createdOffset,
    member: {
      person: { ...record, email: values.email ?? "" },
      templateId: templateId("Deneme dersi"),
      startOffset: values.createdOffset,
      endOffset: values.createdOffset + 29,
      creditsUsed: 1,
      debt: values.debt,
      active: false,
      next: null,
    },
  }
}

export const studioDuplicates: StudioDuplicate[] = [
  duplicateOf("Selin Aksoy", {
    email: null,
    account: false,
    createdOffset: -15,
    debt: 0,
  }),
  duplicateOf("Cem Demir", {
    email: "cem.d@ornek.test",
    phone: "+90 535 111 22 33",
    account: false,
    createdOffset: -2,
    debt: 150,
  }),
  duplicateOf("Merve Tan", {
    email: "merve.tan2@ornek.test",
    account: true,
    createdOffset: -21,
    debt: 0,
  }),
]

export const studio = {
  name: sample.studyo_adi,
  disciplines: allDisciplines,
  centers: centers.map((c, index) => {
    const rooms =
      index === 0
        ? firstCenterRooms.map((r) => ({ name: r.n, capacity: r.cap }))
        : Object.entries(groupRooms)
            .slice(0, c.sal)
            .map(([name, capacity]) => ({ name, capacity }))
    return {
      id: centerId(c.id),
      name: c.n,
      city: c.loc,
      manager: teamPerson(fullName(c.mgr[0] ?? "", teamNames)),
      rooms: rooms.map((r) => ({
        id: `room_t_${ascii(c.n.split(" ")[0] ?? "")}_${ascii(r.name)}`,
        name: r.name,
        capacity: r.capacity,
      })),
      /** Named members of the target; the other centers only give a count. */
      members: index === 0 ? studioMembers : [],
      generatedMembers: index === 0 ? 0 : c.mem,
      instructors: index === 0 ? studioInstructors : [],
      schedule: index === 0 ? schedule : [],
      events: index === 0 ? studioEvents : [],
      requests: index === 0 ? studioRequests : [],
      documents: index === 0 ? studioDocuments : [],
    }
  }),
}

/** Everyone the target studio names, in the order they first appear. */
export const studioPeople = () => [...people.values()]
