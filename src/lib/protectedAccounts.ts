// 비상시에만 사용하는 슈퍼관리자 계정(osuper/csuper/dsuper) — 운영 중 실수로 비밀번호가
// 초기화되거나 비활성화/등급변경되면 정작 비상상황에 접속할 수 없게 되므로, 어떤 관리
// 화면에서도 이 아이디들의 비밀번호/상태/등급은 변경할 수 없도록 막아둠
export const EMERGENCY_LOGIN_IDS = ["osuper", "csuper", "dsuper"];

export function isEmergencyLoginId(loginId: string) {
  return EMERGENCY_LOGIN_IDS.includes(loginId);
}
