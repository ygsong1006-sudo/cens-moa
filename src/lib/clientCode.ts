import { prisma } from "@/lib/prisma";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// 고객사 코드(2자리 영문 대문자, 주문번호 생성에 사용)를 회사명에서 뽑을 수 있는 만큼 뽑고
// 나머지는 무작위로 채워서 유니크할 때까지 재시도함. 회원가입은 코드를 직접 입력받지 않으므로
// (관리자가 '신규 고객사 등록'에서 직접 입력하는 것과 달리) 자동 발급이 필요함.
export async function generateClientCode(companyName: string): Promise<string> {
  const fromName = companyName
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 2);

  for (let attempt = 0; attempt < 50; attempt++) {
    let candidate = fromName;
    while (candidate.length < 2) {
      candidate += LETTERS[Math.floor(Math.random() * LETTERS.length)];
    }
    if (attempt > 0) {
      // 이름에서 뽑은 코드가 이미 있으면 두 번째 시도부터는 완전히 무작위로 전환
      candidate = LETTERS[Math.floor(Math.random() * LETTERS.length)] + LETTERS[Math.floor(Math.random() * LETTERS.length)];
    }
    const existing = await prisma.clientCompany.findUnique({ where: { code: candidate } });
    if (!existing) return candidate;
  }
  throw new Error("고객사 코드 자동 생성에 실패했습니다.");
}
