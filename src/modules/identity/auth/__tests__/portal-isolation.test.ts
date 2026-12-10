import { afterAll, expect, test } from "bun:test";
import { createTestAuth } from "./test-auth";

const { student, creator, admin, withUserFixture, close } = createTestAuth();
afterAll(close);

test("one email can register on both portals and each session is portal scoped", async () => {
    await withUserFixture(async (body) => {
        const { response: { user: studentUser }, headers: signupHeaders } = await student.api.signUpEmail({ body, returnHeaders: true });
        const creatorUser = (await creator.api.signUpEmail({ body })).user;
        expect(studentUser.id).not.toBe(creatorUser.id);

        const cookie = signupHeaders.getSetCookie().map((value) => value.split(";", 1)[0]).join("; ");
        const headers = new Headers({ cookie });
        expect((await student.api.getSession({ headers }))?.user.id).toBe(studentUser.id);
        expect(await creator.api.getSession({ headers })).toBeNull();
        expect(await admin.api.getSession({ headers })).toBeNull();
        const { authCookies } = await student.$context;
        expect(authCookies.sessionToken.name).toMatch(/^(?:__Secure-)?student_auth\.session_token$/);
    });
});
