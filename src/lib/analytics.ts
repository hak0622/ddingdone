import { Analytics } from '@apps-in-toss/web-framework'

/**
 * 화면 주소가 바뀌지 않아 토스 자동 기록에 남지 않는 버튼 클릭.
 * 콘솔 '분석 > 이벤트'에서 이 이름으로 모아 본다.
 */
export type ClickEvent =
  | 'room_created_invite_now'
  | 'room_created_invite_later'
  | 'room_invite'
  | 'room_add_expense'
  | 'room_add_photo'

type ClickParams = Record<string, string | number | boolean>

/**
 * 클릭을 기록한다. 기록 실패가 버튼 동작(공유·이동)을 막지 않도록 결과를 기다리지 않고 오류는 무시한다.
 * 닉네임 같은 개인정보는 넣지 않는다.
 */
export function logClick(name: ClickEvent, params: ClickParams = {}): void {
  try {
    void Analytics.click({ ...params, log_name: name })?.catch(() => {})
  } catch {
    // 토스 앱 밖이거나 지원하지 않는 버전
  }
}

const INVITE_OPENED_PREFIX = 'ddingdone_invite_opened_'

/**
 * 초대 링크(`?meeting=`)로 앱에 들어온 것을 기록한다.
 * 횟수가 아니라 들어온 사람 수를 세기 위해, 같은 기기에서 같은 모임 링크는 처음 한 번만 기록한다.
 */
export function logInviteOpen(meetingId: string | null, isNewUser: boolean): void {
  // 외부 링크로 들어온 값이라 모임 ID 형식일 때만 저장소 키로 쓴다.
  if (!meetingId || !/^[\w-]{1,64}$/u.test(meetingId)) return
  try {
    const key = INVITE_OPENED_PREFIX + meetingId
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, '1')
    void Analytics.log({
      log_name: 'invite_link_open',
      log_type: 'event',
      params: { meeting_id: meetingId, is_new_user: isNewUser },
    })?.catch(() => {})
  } catch {
    // 저장소를 쓸 수 없거나 토스 앱 밖이면 기록하지 않는다
  }
}
