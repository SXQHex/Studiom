import { queryOptions, useQuery } from "@tanstack/react-query"
import { disciplinesList, roomsList } from "@workspace/contracts/organization"
import { peopleList } from "@workspace/contracts/person"
import type { Session } from "@workspace/contracts/schedule"

import { callOperation } from "@/lib/api/client"

export function roomsQuery(centerId: string) {
  return queryOptions({
    queryKey: ["rooms", centerId],
    queryFn: () => callOperation(roomsList, { centerId }),
  })
}

export function disciplinesQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["disciplines", organizationId],
    queryFn: () => callOperation(disciplinesList, { organizationId }),
  })
}

/** Instructors and assistants of a center: the teachers a session can name. */
export function teachersQuery(organizationId: string, centerId: string) {
  return queryOptions({
    queryKey: ["people", "teachers", organizationId, centerId],
    queryFn: () =>
      callOperation(peopleList, {
        organizationId,
        centerId,
        scope: "instructor",
        pageSize: 100,
      }),
  })
}

/** "Elif Kara" as "Elif K.": the first name and the initial of the last. */
export function shortName(firstName: string, lastName: string) {
  const initial = lastName.trim().charAt(0)
  return initial === "" ? firstName : `${firstName} ${initial}.`
}

/** Names a session shows instead of its ids. */
export interface SessionNames {
  title: (session: Session) => string
  discipline: (disciplineId: string) => string
  room: (session: Pick<Session, "roomId">) => string
  teacher: (personId: string) => string
  /** The teacher as the day's program writes them: "Elif K." */
  teacherShort: (personId: string) => string
}

/**
 * The names of a center's rooms, disciplines and teachers. Until they load, a
 * session reads with empty names rather than holding the page back.
 */
export function useSessionNames(
  organizationId: string,
  centerId: string
): SessionNames {
  const rooms = useQuery(roomsQuery(centerId)).data?.items ?? []
  const disciplines =
    useQuery(disciplinesQuery(organizationId)).data?.items ?? []
  const teachers =
    useQuery(teachersQuery(organizationId, centerId)).data?.items ?? []
  const discipline = (id: string) =>
    disciplines.find((d) => d.id === id)?.name ?? ""
  return {
    title: (s) => s.title ?? discipline(s.disciplineId),
    discipline,
    room: (s) => rooms.find((r) => r.id === s.roomId)?.name ?? "",
    teacher: (id) => {
      const person = teachers.find((p) => p.id === id)
      return person ? `${person.firstName} ${person.lastName}` : ""
    },
    teacherShort: (id) => {
      const person = teachers.find((p) => p.id === id)
      return person ? shortName(person.firstName, person.lastName) : ""
    },
  }
}
