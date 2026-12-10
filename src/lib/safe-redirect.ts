export function getSafeCallbackUrl(rawUrl: string | null | undefined, fallback = "/")
{
    if (!rawUrl?.startsWith("/") || rawUrl.trim() !== rawUrl) return fallback;

    try {
        const decoded = decodeURIComponent(rawUrl);
        if (decoded.startsWith("//") || /[\\\p{Cc}]/u.test(decoded)) return fallback;

        const origin = "https://callback.invalid";
        const url = new URL(rawUrl, origin);
        return url.origin === origin && !url.pathname.startsWith("//") ? rawUrl : fallback;
    } catch {
        return fallback;
    }
}
