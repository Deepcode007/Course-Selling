import { expect, test } from "bun:test";
import { getSafeCallbackUrl } from "../safe-redirect";

test.each([
    "/creators/demo?tab=courses#catalog",
    "/courses/typescript?preview=1#lesson-2",
    "/student/learning?view=completed",
    "/?q=web%20development#creators",
])("preserves the path, query and fragment of %s", (path) => {
    expect(getSafeCallbackUrl(path)).toBe(path);
});

test.each([
    "//example.com",
    "https://example.com/creators/demo",
    "javascript:alert(1)",
    String.raw`/\example.com`,
    "/%5cexample.com",
    "/%2fexample.com",
    "/creators/..//example.com",
    "/creators/demo%0a",
    "/creators/\tdemo",
    "/creators/%zz",
    "creators/demo",
])("rejects unsafe or malformed callback %j", (path) => {
    expect(getSafeCallbackUrl(path, "/student/learning")).toBe("/student/learning");
});

test("falls back to the root when a callback is missing", () => {
    expect(getSafeCallbackUrl(undefined)).toBe("/");
});
