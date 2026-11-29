import type {
  Debt,
  PackageTemplate,
  SoldPackage,
} from "@workspace/contracts/commerce"
import type { ExceptionEvent } from "@workspace/contracts/exception"
import type {
  Center,
  Discipline,
  Organization,
} from "@workspace/contracts/organization"
import type { AuditEntry } from "@workspace/contracts/oversight"
import type { Binding, Person } from "@workspace/contracts/person"
import type { SupportSession } from "@workspace/contracts/platform"
import type { Booking, Session } from "@workspace/contracts/schedule"

/** What the Gözetim seed reads from the rest of the mock world. */
export interface OversightSource {
  now: Date
  organizations: readonly Organization[]
  centers: readonly Center[]
  disciplines: readonly Discipline[]
  people: readonly Person[]
  bindings: readonly Binding[]
  packageTemplates: readonly PackageTemplate[]
  packages: readonly SoldPackage[]
  debts: readonly Debt[]
  sessions: readonly Session[]
  bookings: readonly Booking[]
  supportSessions: readonly SupportSession[]
}

export interface OversightDataset {
  /** Exceptions besides the seeded discounts, one of each kind per center. */
  exceptions: ExceptionEvent[]
  auditEntries: AuditEntry[]
}

const hourMs = 3_600_000

/**
 * Ready sample records for İstisnalar and Denetim (ADR-024): the mock never
 * writes them itself. Every record points at people, packages and sessions of
 * the same center, so a row always reads true.
 */
export function seedOversight(source: OversightSource): OversightDataset {
  const { now } = source
  const hoursAgo = (hours: number) =>
    new Date(now.getTime() - hours * hourMs).toISOString()
  const exceptions: ExceptionEvent[] = []
  const auditEntries: AuditEntry[] = []
  let excCount = 0
  let audCount = 0
  const excId = () => `exc_seed_${String(++excCount).padStart(4, "0")}`
  const audId = () => `aud_${String(++audCount).padStart(4, "0")}`

  const personById = new Map(source.people.map((p) => [p.id, p]))
  const nameOf = (id: string) => {
    const p = personById.get(id)
    return p ? `${p.firstName} ${p.lastName}` : id
  }
  const disciplineName = (id: string) =>
    source.disciplines.find((d) => d.id === id)?.name ?? ""
  const templateOf = (pkg: SoldPackage) =>
    source.packageTemplates.find(
      (t) => t.id === pkg.templateId && t.version === pkg.templateVersion
    )

  const audit = (
    entry: Omit<AuditEntry, "id" | "kind" | "result" | "selfAssigned"> &
      Partial<Pick<AuditEntry, "kind" | "result" | "selfAssigned">>
  ) => {
    auditEntries.push({
      kind: "action",
      result: "ok",
      selfAssigned: false,
      ...entry,
      id: audId(),
    })
  }

  for (const org of source.organizations) {
    const orgBindings = source.bindings.filter(
      (b) =>
        b.status === "active" &&
        b.scope !== "platform" &&
        b.organizationId === org.id
    )
    const owner = orgBindings.find(
      (b) => b.scope === "organization" && b.role === "owner"
    )
    const orgManager = orgBindings.find(
      (b) => b.scope === "organization" && b.role === "org_manager"
    )
    const centers = source.centers.filter(
      (c) => c.organizationId === org.id && c.status === "active"
    )

    centers.forEach((center, centerIndex) => {
      const atCenter = orgBindings.filter(
        (b) =>
          (b.scope === "center" || b.scope === "instructor") &&
          b.centerId === center.id
      )
      const manager = atCenter.find(
        (b) => b.scope === "center" && b.role === "center_manager"
      )
      if (!manager) return
      const staff =
        atCenter.find((b) => b.scope === "center" && b.role === "staff") ??
        manager
      const packages = source.packages
        .filter((p) => p.centerId === center.id)
        .toSorted((a, b) => b.soldAt.localeCompare(a.soldAt))
      const pastSessions = source.sessions
        .filter(
          (s) =>
            s.centerId === center.id &&
            s.status === "scheduled" &&
            Date.parse(s.endsAt) < now.getTime() - 24 * hourMs
        )
        .toSorted((a, b) => b.startsAt.localeCompare(a.startsAt))
      // Spread the centers' records, so the feed is not grouped by center.
      const shift = centerIndex * 5

      // --- Exceptions: one of each kind the center did (ADR-003) -----------
      const attended = pastSessions
        .slice(2)
        .flatMap((s) =>
          source.bookings
            .filter((b) => b.sessionId === s.id && b.status === "attended")
            .map((b) => ({ session: s, booking: b }))
        )
        .at(0)
      if (attended) {
        exceptions.push({
          id: excId(),
          organizationId: org.id,
          centerId: center.id,
          kind: "retroactive_attendance",
          actorPersonId: staff.personId,
          actorBindingId: staff.id,
          subjectPersonId: attended.booking.personId,
          packageId: attended.booking.packageId,
          amount: null,
          reason:
            "Seans günü yoklama alınamadı; eğitmenin kâğıt listesinden işlendi.",
          createdAt: hoursAgo(30 + shift),
        })
      }
      const free = packages.at(3)
      if (free) {
        exceptions.push({
          id: excId(),
          organizationId: org.id,
          centerId: center.id,
          kind: "free_grant",
          actorPersonId: manager.personId,
          actorBindingId: manager.id,
          subjectPersonId: free.personId,
          packageId: free.id,
          amount: null,
          reason: "Eğitmen gelmediği için iptal edilen seansın karşılığı.",
          createdAt: hoursAgo(52 + shift),
        })
      }
      const adjusted = packages.find((p) => p.creditsTotal !== null)
      if (adjusted) {
        exceptions.push({
          id: excId(),
          organizationId: org.id,
          centerId: center.id,
          kind: "credit_adjustment",
          actorPersonId: manager.personId,
          actorBindingId: manager.id,
          subjectPersonId: adjusted.personId,
          packageId: adjusted.id,
          amount: null,
          reason: "Salon arızasında yanan 2 hak geri yüklendi.",
          createdAt: hoursAgo(96 + shift),
        })
      }
      const debt = source.debts.find(
        (d) => d.centerId === center.id && d.status === "open"
      )
      if (debt) {
        exceptions.push({
          id: excId(),
          organizationId: org.id,
          centerId: center.id,
          kind: "debt_correction",
          actorPersonId: manager.personId,
          actorBindingId: manager.id,
          subjectPersonId: debt.personId,
          packageId: debt.packageId,
          amount: debt.amount,
          reason: "Aynı satış iki kez borç yazılmış; fazla kayıt silindi.",
          createdAt: hoursAgo(150 + shift),
        })
      }
      const refunded = packages.at(-1)
      if (refunded) {
        exceptions.push({
          id: excId(),
          organizationId: org.id,
          centerId: center.id,
          kind: "refund",
          actorPersonId: manager.personId,
          actorBindingId: manager.id,
          subjectPersonId: refunded.personId,
          packageId: refunded.id,
          amount: {
            amountMinor: Math.round(refunded.price.amountMinor / 200) * 100,
            currency: refunded.price.currency,
          },
          reason: "Şehir değiştirdiği için kalan hakların yarısı iade edildi.",
          createdAt: hoursAgo(220 + shift),
        })
      }
      const template = source.packageTemplates.find(
        (t) => t.status === "active" && t.centerIds.includes(center.id)
      )
      if (template && centerIndex === 0) {
        exceptions.push({
          id: excId(),
          organizationId: org.id,
          centerId: center.id,
          kind: "price_deviation",
          actorPersonId: manager.personId,
          actorBindingId: manager.id,
          subjectPersonId: null,
          packageId: null,
          amount: {
            amountMinor:
              Math.round((template.suggestedPrice.amountMinor * 0.8) / 100) *
              100,
            currency: template.suggestedPrice.currency,
          },
          reason: `${template.name}: açılış haftası kampanya fiyatı.`,
          createdAt: hoursAgo(300 + shift),
        })
      }

      // --- Audit: the center's own actions --------------------------------
      for (const [index, pkg] of packages.slice(0, 6).entries()) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "sales",
          action: "package_sold",
          actorPersonId: (index % 2 === 0 ? staff : manager).personId,
          actorBindingId: (index % 2 === 0 ? staff : manager).id,
          target: `${nameOf(pkg.personId)} · ${templateOf(pkg)?.name ?? ""}`,
          detail: null,
          at: pkg.soldAt,
        })
      }
      for (const [index, session] of pastSessions.slice(0, 4).entries()) {
        const taker = atCenter.find(
          (b) =>
            b.scope === "instructor" &&
            (b.personId === session.instructorId ||
              session.assistantIds.includes(b.personId))
        )
        if (!taker) continue
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "program",
          action: "attendance_taken",
          actorPersonId: taker.personId,
          actorBindingId: taker.id,
          target: sessionLabel(session, center, disciplineName),
          detail: null,
          at: new Date(
            Date.parse(session.endsAt) + (index + 1) * 600_000
          ).toISOString(),
        })
      }
      const cancelled = source.sessions.find(
        (s) => s.centerId === center.id && s.status === "cancelled"
      )
      if (cancelled) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "program",
          action: "session_cancelled",
          actorPersonId: manager.personId,
          actorBindingId: manager.id,
          target: sessionLabel(cancelled, center, disciplineName),
          detail: cancelled.cancelReason,
          at: hoursAgo(20 + shift),
        })
      }
      const frozen = packages.find((p) => p.status === "frozen")
      if (frozen) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "sales",
          action: "package_frozen",
          actorPersonId: staff.personId,
          actorBindingId: staff.id,
          target: `${nameOf(frozen.personId)} · ${templateOf(frozen)?.name ?? ""}`,
          detail: null,
          at: hoursAgo(70 + shift),
        })
      }
      const invited = source.bindings.find(
        (b) =>
          b.status === "invited" &&
          b.scope === "member" &&
          b.homeCenterId === center.id
      )
      if (invited) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "people",
          action: "member_invited",
          actorPersonId: staff.personId,
          actorBindingId: staff.id,
          target: nameOf(invited.personId),
          detail: null,
          at: hoursAgo(26 + shift),
        })
      }
      if (staff !== manager) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "centers",
          action: "staff_modules_changed",
          actorPersonId: manager.personId,
          actorBindingId: manager.id,
          target: nameOf(staff.personId),
          detail: "Satış modülü açıldı.",
          at: hoursAgo(400 + shift),
        })
        // Refusals are on record too (ADR-001).
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "sales",
          action: "refund_issued",
          actorPersonId: staff.personId,
          actorBindingId: staff.id,
          target: refunded ? nameOf(refunded.personId) : center.name,
          result: "denied",
          detail: "İade yalnız merkez yöneticisine açık.",
          at: hoursAgo(222 + shift),
        })
      }
      if (refunded) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "sales",
          action: "refund_issued",
          actorPersonId: manager.personId,
          actorBindingId: manager.id,
          target: `${nameOf(refunded.personId)} · ${templateOf(refunded)?.name ?? ""}`,
          detail: null,
          at: hoursAgo(220 + shift),
        })
      }
      const paid = packages.at(1)
      if (paid) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "sales",
          action: "payment_recorded",
          actorPersonId: staff.personId,
          actorBindingId: staff.id,
          target: nameOf(paid.personId),
          result: "failed",
          detail: "Kart ödemesi bankadan onay almadı; tahsilat kaydedilmedi.",
          at: hoursAgo(5 + shift),
        })
      }

      // The owner running a center assigned themself (ADR-003).
      if (owner && manager.personId === owner.personId) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "organizations",
          action: "center_manager_assigned",
          actorPersonId: owner.personId,
          actorBindingId: owner.id,
          target: `${nameOf(owner.personId)} · ${center.name}`,
          selfAssigned: true,
          detail: null,
          at: hoursAgo(24 * 40),
        })
      } else if (owner) {
        audit({
          organizationId: org.id,
          centerId: center.id,
          module: "organizations",
          action: "center_manager_assigned",
          actorPersonId: owner.personId,
          actorBindingId: owner.id,
          target: `${nameOf(manager.personId)} · ${center.name}`,
          detail: null,
          at: hoursAgo(24 * 38 + shift),
        })
      }

      // --- Access log: an organization manager opened members -------------
      const reader = orgManager ?? owner
      if (reader && centers.length > 1) {
        for (const [index, pkg] of packages.slice(2, 5).entries()) {
          audit({
            organizationId: org.id,
            centerId: center.id,
            kind: "access",
            module: "oversight",
            action: "person_opened",
            actorPersonId: reader.personId,
            actorBindingId: reader.id,
            target: nameOf(pkg.personId),
            detail: null,
            at: hoursAgo(3 + index * 17 + shift),
          })
        }
      }
    })

    // --- Organization-wide actions ----------------------------------------
    if (owner) {
      const firstTemplate = source.packageTemplates.find(
        (t) => t.organizationId === org.id
      )
      if (firstTemplate) {
        audit({
          organizationId: org.id,
          centerId: null,
          module: "definitions",
          action: "template_saved",
          actorPersonId: (orgManager ?? owner).personId,
          actorBindingId: (orgManager ?? owner).id,
          target: firstTemplate.name,
          detail: null,
          at: hoursAgo(24 * 12),
        })
      }
      audit({
        organizationId: org.id,
        centerId: null,
        module: "definitions",
        action: "document_published",
        actorPersonId: owner.personId,
        actorBindingId: owner.id,
        target: "Üyelik sözleşmesi",
        detail: null,
        at: hoursAgo(24 * 20),
      })
      audit({
        organizationId: org.id,
        centerId: null,
        module: "definitions",
        action: "policies_published",
        actorPersonId: (orgManager ?? owner).personId,
        actorBindingId: (orgManager ?? owner).id,
        target: org.name,
        detail: null,
        at: hoursAgo(24 * 9),
      })
      audit({
        organizationId: org.id,
        centerId: null,
        module: "organizations",
        action: "security_changed",
        actorPersonId: owner.personId,
        actorBindingId: owner.id,
        target: org.name,
        detail: "İki adımlı doğrulama yöneticiler için zorunlu.",
        at: hoursAgo(24 * 25),
      })
    }
    for (const visit of source.supportSessions) {
      if (visit.organizationId !== org.id) continue
      audit({
        organizationId: org.id,
        centerId: null,
        module: "organizations",
        action: "support_session",
        actorPersonId: visit.operatorId,
        actorBindingId: null,
        target: org.name,
        detail: visit.reason,
        at: visit.startedAt,
      })
    }
  }

  auditEntries.sort((a, b) => b.at.localeCompare(a.at))
  return { exceptions, auditEntries }
}

function sessionLabel(
  session: Session,
  center: Center,
  disciplineName: (id: string) => string
) {
  const when = new Intl.DateTimeFormat("tr", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: center.timeZone,
  }).format(new Date(session.startsAt))
  return `${disciplineName(session.disciplineId)} · ${when}`
}
