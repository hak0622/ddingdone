import { describe, it, expect, vi, beforeEach } from 'vitest'

const click = vi.fn()
const log = vi.fn()
vi.mock('@apps-in-toss/web-framework', () => ({
  Analytics: { click: (...args: unknown[]) => click(...args), log: (...args: unknown[]) => log(...args) },
}))

import { logClick, logInviteOpen } from './analytics'

beforeEach(() => {
  click.mockReset()
  log.mockReset()
  localStorage.clear()
})

describe('logClick', () => {
  it('이벤트 이름과 파라미터를 그대로 보낸다', () => {
    click.mockResolvedValue(undefined)
    logClick('room_add_photo', { meeting_id: 'room-1', has_photo: false })
    expect(click).toHaveBeenCalledWith({ log_name: 'room_add_photo', meeting_id: 'room-1', has_photo: false })
  })

  it('파라미터가 log_name을 덮어쓰지 못한다', () => {
    click.mockResolvedValue(undefined)
    logClick('room_invite', { log_name: 'other' })
    expect(click).toHaveBeenCalledWith({ log_name: 'room_invite' })
  })

  it('전송하지 않는 환경(undefined 반환)에서도 문제없다', () => {
    click.mockReturnValue(undefined)
    expect(() => logClick('room_invite')).not.toThrow()
  })

  it('예외나 실패한 전송이 호출한 쪽으로 번지지 않는다', async () => {
    click.mockImplementationOnce(() => { throw new Error('unsupported') })
    expect(() => logClick('room_invite')).not.toThrow()

    const failed = Promise.reject(new Error('network'))
    click.mockReturnValueOnce(failed)
    expect(() => logClick('room_invite')).not.toThrow()
    await failed.catch(() => {})
  })
})

describe('logInviteOpen', () => {
  const opened = (meetingId: string, isNewUser: boolean) => ({
    log_name: 'invite_link_open',
    log_type: 'event',
    params: { meeting_id: meetingId, is_new_user: isNewUser },
  })

  it('같은 기기에서 같은 모임 링크는 처음 한 번만 기록한다', () => {
    log.mockResolvedValue(undefined)
    logInviteOpen('room-1', true)
    logInviteOpen('room-1', false)
    expect(log).toHaveBeenCalledTimes(1)
    expect(log).toHaveBeenCalledWith(opened('room-1', true))
  })

  it('다른 모임 링크는 따로 기록한다', () => {
    log.mockResolvedValue(undefined)
    logInviteOpen('room-1', false)
    logInviteOpen('room-2', false)
    expect(log).toHaveBeenCalledTimes(2)
    expect(log).toHaveBeenLastCalledWith(opened('room-2', false))
  })

  it.each([null, '', '../x', 'a'.repeat(65)])('모임 ID 형식이 아니면(%j) 기록하지 않는다', (meetingId) => {
    logInviteOpen(meetingId, true)
    expect(log).not.toHaveBeenCalled()
    expect(localStorage.length).toBe(0)
  })

  it('전송 오류가 앱 시작으로 번지지 않는다', async () => {
    log.mockImplementationOnce(() => { throw new Error('unsupported') })
    expect(() => logInviteOpen('room-1', true)).not.toThrow()

    const failed = Promise.reject(new Error('network'))
    log.mockReturnValueOnce(failed)
    expect(() => logInviteOpen('room-2', true)).not.toThrow()
    await failed.catch(() => {})
  })
})
