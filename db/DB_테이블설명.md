# DB 스크립트 · 테이블 설명

PostgreSQL 기준입니다. 원본 정의는 `01_소스코드/prisma/schema.prisma`이고, `schema.sql`은 그 파일에서
`prisma migrate diff --from-empty --to-schema-datamodel`로 뽑은 DDL입니다(스키마를 바꾸면 다시 뽑으세요).

## 파일

| 파일 | 내용 | 실행 순서 |
|---|---|---|
| `schema.sql` | 테이블 17개, ENUM 10개, 인덱스·외래키 전체 | 1 |
| `seed_reference.sql` | 기준데이터만: 택배사 4곳(CJ만 사용), 운송장 대역 예시 1건 | 2 |
| (소스코드) `prisma/seed.ts` | 샘플 고객사(AA물류)·판가·집화지·발송인·테스트 계정까지 | `npx prisma db seed` |

```bash
psql -U postgres -d taekbaemoa_dev -f schema.sql
psql -U postgres -d taekbaemoa_dev -f seed_reference.sql
```

두 스크립트는 빈 DB에서 실행을 확인했고, `seed_reference.sql`은 여러 번 실행해도 중복되지 않습니다.
운영 데이터(실제 고객·주문)는 들어있지 않습니다.

- 날짜는 모두 `TIMESTAMP(3)`(타임존 없음)이고 앱이 UTC로 저장합니다.
- `id`는 Prisma가 앱에서 cuid를 만들어 넣기 때문에 DB 기본값이 없습니다. SQL로 직접 넣을 땐 id를 지정하세요.
- `updatedAt`도 DB 기본값이 없고 Prisma가 채웁니다.

## 테이블 한눈에

| 테이블 | 역할 |
|---|---|
| `User` | 로그인 계정. `role`(OPERATOR/CLIENT/DRIVER/SUPER_ADMIN), `status`(PENDING/ACTIVE/REJECTED/INACTIVE). 수거기사는 `vehicleNo` 사용 |
| `ClientCompany` | 고객사. `code`(영문 2자리)가 주문번호 앞자리 |
| `PickupLocation` | 고객사 집화지(여러 곳 가능) |
| `Sender` | 발송인(보내는 분). 집화지에 연결, `defaultPrintType` 보유 |
| `DriverClientAssignment` | 수거기사 ↔ 고객사 배정(다대다) |
| `ClientViewLog` | 운영자의 "고객 화면 보기" 열람 기록 |
| **`CourierProvider`** | 택배사 목록. `code`='CJ'. **`apiConfig`(TEXT)는 연동 설정용으로 비워둔 칸** |
| **`CourierInvoiceRange`** | 택배사에서 받은 운송장 번호 대역. `currentNo`(마지막 발급 번호), `issuedCount` |
| **`Order`** | 주문 1건(=받는 분 1곳). 진행상태·사이즈·출력상태·집화/배송 시각 |
| **`OrderLabel`** | 박스 1개 = 1행. 수량이 3이면 3행, 각각 다른 운송장/바코드 번호 |
| `SizePriceTable` | 고객사별·사이즈별 계약 판가 |
| `ClientBilling` | 센터스토어 → 고객사 월 정산(확정 스냅샷 `detailJson`) |
| `ManualSettlementItem` | 수기정산 항목(조정금액) |
| **`CourierBilling`** | 택배사 → 센터스토어 정산. **테이블만 있고 아직 쓰지 않음** — CJ 청구 대사용 |
| `FeedbackReport` | 화면 내 피드백 |
| `NavItemOverride`, `FeatureFlag` | 화면설정(메뉴·버튼 켜고 끄기) |

## CJ 연동에서 주로 다룰 컬럼

### `Order`

| 컬럼 | 의미 | 비고 |
|---|---|---|
| `orderNo` | 주문번호 8자리(고객코드2+일자2+순번4), 유니크 | CJ 전송 시 고객 주문번호로 쓰기 좋음 |
| `senderNameSnapshot`, `senderId` | 보내는 분 | 주소·전화는 `Sender`에서 |
| `recipientName`, `recipientAddr`, `recipientZipcode`, `recipientPhone` | 받는 분 | 주소는 한 칸(상세주소 포함) |
| `deliveryMessage` | 배송메시지 | |
| `productName`, `quantity` | 품명, 박스 수 | 박스별 운송장은 `OrderLabel` |
| `requestedSize` / `confirmedSize` | 신청/확정 사이즈 | `SizeCode`: XS·S·M·L1·L2·IRREGULAR(극소·소·중·대1·대2·이형) |
| `printType` | DIRECT(직접출력: 운송장 즉시 발급) / ENTRUST(위탁출력: 바코드 먼저) | |
| `printStatus` | UNPRINTED / PRINTED | |
| `invoiceNo`, `barcodeNo` | 1번 박스의 번호(호환용 사본) | 실제 기준은 `OrderLabel` |
| `courierId` | 택배사 | |
| `progress` | REGISTERED → COLLECTING(집화지시) → COLLECTED(집화완료) → IN_TRANSIT → DELIVERED, 또는 ISSUE / RETURNED | |
| `collectedAt`, `inTransitAt`, `deliveredAt`, `returnedAt` | 단계별 시각 | **지금 IN_TRANSIT/DELIVERED는 운영자가 손으로 바꿈** |

### `OrderLabel`

`(orderId, boxIndex)` 유니크. `invoiceNo`(운송장), `barcodeNo`(위탁출력 바코드 `BC-…`), `courierId`, `printedAt`.
재출력해도 번호는 새로 발급하지 않고 이 행을 다시 씁니다.

### `CourierInvoiceRange`

`contractCode`, `registerMode`(DIRECT 직접등록 / API_AUTO 자동수신 — 화면상 선택지만 있고 API_AUTO 로직은 없음),
`rangeType`(NORMAL / GUARANTEED 도착보장), `startNo`~`endNo`(최대 13자리 문자열), `currentNo`, `issuedCount`.
