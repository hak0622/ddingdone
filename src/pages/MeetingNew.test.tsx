import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import MeetingNew from './MeetingNew'
import { logClick } from '../lib/analytics'
import { shareInviteLink } from '../lib/bridge'

vi.mock('@toss/tds-mobile', () => {
  const Top = Object.assign(() => <header />, { TitleParagraph: () => null })
  const TextField = (props: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) => (
    <input aria-label={props.label} value={props.value} onChange={props.onChange} />
  )
  const FixedBottomCTA = (props: { children: React.ReactNode; onClick: () => void }) => (
    <button onClick={props.onClick}>{props.children}</button>
  )
  return { Top, TextField, FixedBottomCTA }
})
vi.mock('../components/DatePicker', () => ({ default: () => null }))
vi.mock('../lib/participantRooms', () => ({
  participantRoomRequest: vi.fn(async () => ({ roomId: 'room-1' })),
}))
vi.mock('../lib/bridge', () => ({ shareInviteLink: vi.fn(async () => {}) }))
vi.mock('../lib/analytics', () => ({ logClick: vi.fn() }))
vi.mock('../store/userStore', () => ({
  useUserStore: () => ({ nickname: '민수' }),
}))

function Location() {
  const { pathname } = useLocation()
  return <output data-testid="location">{pathname}</output>
}

let container: HTMLDivElement
let root: Root

function button(text: string) {
  return [...container.querySelectorAll('button')].find((el) => el.textContent === text)!
}

async function createRoom() {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={['/meetings/new?date=2026.12.09']}>
        <Routes>
          <Route path="/meetings/new" element={<MeetingNew />} />
          <Route path="*" element={<Location />} />
        </Routes>
      </MemoryRouter>,
    )
  })
  const input = container.querySelector('input[aria-label="방 이름"]') as HTMLInputElement
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => {
    setValue.call(input, '제주 여행')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => { button('정산방 만들기').click() })
}

function currentLocation() {
  return container.querySelector('[data-testid="location"]')?.textContent
}

beforeEach(() => {
  vi.mocked(logClick).mockClear()
  vi.mocked(shareInviteLink).mockClear()
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => { root.unmount() })
  container.remove()
})

describe('방 생성 완료 화면의 클릭 기록', () => {
  it('지금 초대하기를 누르면 기록하고 공유한 뒤 방으로 이동한다', async () => {
    await createRoom()
    await act(async () => { button('지금 초대하기').click() })
    expect(logClick).toHaveBeenCalledWith('room_created_invite_now', { meeting_id: 'room-1' })
    expect(shareInviteLink).toHaveBeenCalledWith('room-1')
    expect(currentLocation()).toBe('/meetings/room-1')
  })

  it('나중에 할게요를 누르면 기록하고 공유 없이 방으로 이동한다', async () => {
    await createRoom()
    await act(async () => { button('나중에 할게요').click() })
    expect(logClick).toHaveBeenCalledWith('room_created_invite_later', { meeting_id: 'room-1' })
    expect(shareInviteLink).not.toHaveBeenCalled()
    expect(currentLocation()).toBe('/meetings/room-1')
  })
})
