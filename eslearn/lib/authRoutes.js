const PROTECTED_PREFIXES = ["/textbook/", "/notes/"];
const PROTECTED_EXACT = new Set(["/vocabulary", "/phonics/practice"]);

export function isProtectedPath(pathname) {
  return (
    PROTECTED_EXACT.has(pathname) ||
    PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  );
}
