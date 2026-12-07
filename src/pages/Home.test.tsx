import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import Home from './Home'

type MeetingsState = {
  meetings: Array<{ id: string; name: string; date: string; status: 'active'; memberCount: number; totalAmount: number }>
  loading: boolean
  error: boolean
}

let state: MeetingsState
let hasAny: boolean | null

vi.mock('@toss/tds-mobile', () => {
  const Asset = { Icon: () => null, frameShape: { CleanW100: 'CleanW100' } }
  const Top = Object.assign(() => <header />, { TitleParagraph: () => null })
  return { Asset, Top }
})
vi.mock('../hooks/useMeetings', () => ({
  useMeetings: () => ({ ...state, retry: vi.fn(), hasPrevious: false, hasNext: false }),
  useHasAnyMeeting: () => hasAny,
  useMeetingListView: (_uid: string, _kind: string, view: unknown) => [view, vi.fn()],
}))
vi.mock('../components/MeetingPhotoThumbnail', () => ({ default: () => null }))
vi.mock('../store/userStore', () => ({
  useUserStore: () => ({ uid: 'user-1' }),
}))

function Location() {
  const { pathname, search } = useLocation()
  return <output data-testid="location">{pathname}{search}</output>
}

let container: HTMLDivElement
let root: Root

function renderHome() {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="*" element={<Location />} />
        </Routes>
      </MemoryRouter>,
    )
  })
}

function createButton() {
  return [...container.querySelectorAll('button')].find((button) => button.textContent === '새 정산방 만들기')
}

beforeEach(() => {
  state = { meetings: [], loading: false, error: false }
  hasAny = false
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => { root.unmount() })
  container.remove()
})

describe('Home 새 정산방 만들기 안내', () => {
  it('내 모임이 하나도 없으면 달력 대신 만들기 안내만 보여준다', () => {
    renderHome()
    expect(createButton()).toBeDefined()
    expect(container.textContent).not.toContain('월')
  })

  it('버튼을 누르면 오늘 날짜로 새 정산방 화면에 이동한다', () => {
    renderHome()
    act(() => { createButton()!.click() })
    const today = new Date()
    const expected = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`
    expect(container.querySelector('[data-testid="location"]')?.textContent).toBe(`/meetings/new?date=${expected}`)
  })

  it('모임 유무를 아직 모르면 안내 대신 달력을 보여준다', () => {
    hasAny = null
    renderHome()
    expect(createButton()).toBeUndefined()
    expect(container.textContent).toContain('월')
  })

  it('다른 달이 비어 있기만 한 기존 사용자에게는 안내를 보여주지 않는다', () => {
    hasAny = true
    renderHome()
    expect(createButton()).toBeUndefined()
  })
})
