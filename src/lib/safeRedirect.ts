/**
 * 쿼리스트링으로 받은 이동 목적지(`?next=`)가 같은 앱 안의 경로일 때만 돌려준다.
 * `//evil.com`, `/\evil.com`, `/\t/evil.com`처럼 브라우저가 다른 사이트 주소로 해석하는 값은 걸러낸다.
 */
export function safeNextPath(raw: string | null, fallback = '/'): string {
  if (!raw || raw[0] !== '/') return fallback
  if (raw[1] === '/' || raw[1] === '\\') return fallback
  // 백슬래시와 제어문자(탭·개행 포함)는 브라우저가 지우거나 `/`로 바꿔서 `//`가 될 수 있다.
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return fallback
  try {
    const base = window.location.origin
    if (new URL(raw, base).origin !== base) return fallback
  } catch {
    return fallback
  }
  return raw
}
