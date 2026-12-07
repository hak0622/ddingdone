import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import Onboarding from './Onboarding'

vi.mock('@toss/tds-mobile', () => {
  const Top = Object.assign(() => <header />, { TitleParagraph: () => null })
  const TextField = (props: { value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) => (
    <input aria-label="닉네임" value={props.value} onChange={props.onChange} />
  )
  const FixedBottomCTA = (props: { children: React.ReactNode; disabled?: boolean; onClick: () => void }) => (
    <button disabled={props.disabled} onClick={props.onClick}>{props.children}</button>
  )
  return { Top, TextField, FixedBottomCTA }
})
vi.mock('../lib/firebase', () => ({ signInAnonymously: vi.fn(async () => 'new-user') }))
vi.mock('../lib/accountCleanup', () => ({ finishDeferredAnonymousSignIn: vi.fn() }))
vi.mock('../store/userStore', () => ({
  useUserStore: () => ({ uid: 'user-1', setUser: vi.fn() }),
}))

function Location() {
  const { pathname, search } = useLocation()
  return <output data-testid="location">{pathname}{search}</output>
}

let container: HTMLDivElement
let root: Root

function renderOnboarding(next?: string) {
  const query = next === undefined ? '' : `?next=${encodeURIComponent(next)}`
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[`/onboarding${query}`]}>
        <Routes>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="*" element={<Location />} />
        </Routes>
      </MemoryRouter>,
    )
  })
}

async function submitNickname() {
  const input = container.querySelector('input')!
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => {
    setValue.call(input, '민수')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const button = container.querySelector('button')!
  await act(async () => { button.click() })
}

function currentLocation() {
  return container.querySelector('[data-testid="location"]')?.textContent
}

beforeEach(() => {
  localStorage.clear()
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => { root.unmount() })
  container.remove()
})

describe('Onboarding 완료 후 이동', () => {
  it('앱 안의 next 경로로 이어서 보낸다', async () => {
    renderOnboarding('/history')
    await submitNickname()
    expect(currentLocation()).toBe('/history')
  })

  it('쿼리가 붙은 앱 안의 경로도 그대로 따른다', async () => {
    renderOnboarding('/meetings/new?date=2026.12.07')
    await submitNickname()
    expect(currentLocation()).toBe('/meetings/new?date=2026.12.07')
  })

  it('next가 없으면 홈으로 보낸다', async () => {
    renderOnboarding()
    await submitNickname()
    expect(currentLocation()).toBe('/')
  })

  it.each(['//evil.com', '/\\evil.com', 'https://evil.com', '/\t/evil.com'])(
    '외부 주소로 해석되는 next(%j)는 따르지 않고 홈으로 보낸다',
    async (next) => {
      renderOnboarding(next)
      await submitNickname()
      expect(currentLocation()).toBe('/')
    },
  )
})
