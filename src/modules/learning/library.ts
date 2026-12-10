import { and, asc, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrolments, organisations } from "@/db/schema";

export function listStudentCourses(studentId: string)
{
    return db.select({
        id: courses.id,
        title: courses.title,
        creator: organisations.name,
        status: enrolments.status,
    })
        .from(enrolments)
        .innerJoin(courses, eq(courses.id, enrolments.courseId))
        .innerJoin(organisations, eq(organisations.id, courses.organisationId))
        .where(and(
            eq(enrolments.studentUserId, studentId),
            inArray(enrolments.status, ["ACTIVE", "COMPLETED"]),
            or(isNull(enrolments.expiresAt), gt(enrolments.expiresAt, new Date())),
        ))
        .orderBy(asc(courses.title));
}
