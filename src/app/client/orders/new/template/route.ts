import { requireClient } from "@/lib/guard";
import { xlsxResponse } from "@/lib/excel";

export async function GET() {
  await requireClient();

  const rows = [
    {
      보내는분: "(비우면 기본 발송인)",
      품명: "햇반 200g 10개",
      수량: 1,
      받는분성명또는기업명: "홍길동",
      받는분주소: "서울시 강남구 테헤란로 1",
      우편번호: "06134",
      받는분전화번호: "010-1234-1234",
      배송메시지: "부재시 경비실",
      사이즈: "소형",
      출력형태: "위탁출력",
    },
  ];

  // 열 너비를 내용에 맞게 지정 — 기본 폭 그대로면 주소/전화번호 등이 잘려 보여 가독성이 떨어짐
  const colWidths = [18, 20, 8, 20, 30, 10, 16, 20, 10, 12];

  return xlsxResponse(rows, "주문등록양식", "주문등록_엑셀양식.xlsx", colWidths);
}
