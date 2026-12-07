import { describe, it, expect } from 'vitest'
import { safeNextPath } from './safeRedirect'

describe('safeNextPath', () => {
  it.each(['/', '/history', '/meetings/abc', '/meetings/new?date=2026.12.07'])(
    '앱 안의 경로 %s는 그대로 돌려준다',
    (path) => {
      expect(safeNextPath(path)).toBe(path)
    },
  )

  it.each([
    ['null', null],
    ['빈 문자열', ''],
    ['프로토콜 상대 주소', '//evil.com'],
    ['슬래시 뒤 백슬래시', '/\\evil.com'],
    ['백슬래시로 시작', '\\evil.com'],
    ['절대 주소', 'https://evil.com'],
    ['javascript 스킴', 'javascript:alert(1)'],
    ['탭이 끼어 //가 되는 값', '/\t/evil.com'],
    ['개행이 끼어 //가 되는 값', '/\n/evil.com'],
    ['슬래시 없는 도메인', 'evil.com'],
  ])('%s는 기본 경로로 바꾼다', (_name, value) => {
    expect(safeNextPath(value)).toBe('/')
  })

  it('기본 경로를 바꿀 수 있다', () => {
    expect(safeNextPath('//evil.com', '/history')).toBe('/history')
  })
})
