// 전화번호를 "000-0000-0000" 형식으로 통일 — 사용자가 숫자만 입력하든 이미 하이픈을 넣든
// 항상 같은 형식으로 저장되도록 함. 서울(02) 등 2자리 지역번호와 그 외 3자리 국번을 구분해
// 10자리/11자리 번호 모두 자연스럽게 처리한다.
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  if (digits.length === 11) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    if (digits.startsWith("02")) {
      return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 9 && digits.startsWith("02")) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
  }
  // 인식할 수 없는 길이는 원본 숫자만 정리해서 그대로 반환(잘못된 값을 임의로 자르지 않기 위함)
  return digits;
}
