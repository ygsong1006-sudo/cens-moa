# CENS-택배모아 — 소스코드

여러 고객사(화주)의 소량 택배를 센터스토어가 모아 집화·출력·정산까지 대행하는 웹 시스템입니다.
한 코드베이스 안에 화면이 세 갈래로 나뉩니다.

| 경로 | 사용자 | 주요 화면 |
|---|---|---|
| `/client/*` | 고객사(화주) | 주문등록·출력, 주문현황, 정산예정금액·정산서, 고객정보 |
| `/operator/*` | 운영자(센터스토어) | 주문처리(집화지시·송장스캔·이슈), 주문현황, 정산관리, 기준정보(고객·기사·계정·운송장대역·피드백·화면설정) |
| `/driver/*` | 수거기사(모바일 웹) | 일자별 집화목록, 집화처리(카메라 스캔), 집화경로, 실적, 내정보 |

## 기술 스택

- Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4
- Prisma 6 + PostgreSQL
- 인증: 자체 구현(bcryptjs + jose JWT httpOnly 쿠키, 화면별 쿠키 분리: `moa_session_operator` / `_client` / `_driver`)
- 엑셀: `xlsx`(SheetJS), 바코드: `jsbarcode`(출력), `@zxing/browser`(카메라 스캔)
- 파일 업로드: Netlify Blobs(배포 환경) / `public/uploads`(로컬 개발) — `src/lib/upload.ts`

## 로컬 실행

```bash
npm install                 # postinstall에서 prisma generate가 자동 실행됨
cp .env.example .env        # DATABASE_URL 등 값 채우기
npx prisma db push          # 스키마를 개발용 Postgres에 반영 (또는 ../02_DB스크립트/schema.sql 실행)
npx prisma db seed          # 기준데이터 + 샘플 고객사 + 테스트 계정 생성
npm run dev                 # http://localhost:3000
```

- 마이그레이션 이력(`prisma/migrations`)은 넣지 않았습니다. 초기 개발 때 SQLite로 만든 이력이라 지금의
  PostgreSQL 스키마와 맞지 않습니다. 스키마 반영은 `prisma db push` 또는 `schema.sql`로 하세요.
- `npm run build`는 `next build --webpack`입니다. Turbopack 빌드는 Netlify 서버리스 함수에서
  `@prisma/client`를 못 찾는 문제가 있어 webpack으로 고정했습니다(`next.config.ts`의 `serverExternalPackages`도 같은 이유).
- `prisma/schema.prisma`의 `binaryTargets`에 리눅스 엔진이 들어 있는 것은 Windows에서 빌드해 리눅스(서버리스)에 배포하기 위해서입니다.

## 테스트 계정 (seed 기준)

| 화면 | 아이디 | 비밀번호 |
|---|---|---|
| 운영자 | `oadmin` | `.env`의 `SEED_TEST_PASSWORD` |
| 고객사(AA물류) | `cadmin` | 〃 |
| 수거기사 | `dadmin` | 〃 |
| 비상관리자(운영자/고객사/수거기사 화면) | `osuper` / `csuper` / `dsuper` | `.env`의 `SEED_EMERGENCY_PASSWORD` |

운영자·고객사는 `/login`, 수거기사는 `/driver/login`으로 로그인합니다.
비상관리자 계정은 화면에서 비밀번호·상태·등급을 바꿀 수 없게 막혀 있습니다(`src/lib/protectedAccounts.ts`).
운영 환경에서 쓰는 실제 비밀번호는 `../05_접속정보_비밀번호(대외비).md`에 있습니다(운영과 같게 하려면 그 값을 `.env`에 넣고 seed).

## 폴더 안내 (CJ대한통운 연동과 관련된 곳 위주)

| 위치 | 내용 |
|---|---|
| `prisma/schema.prisma` | 전체 데이터 모델. `CourierProvider`(택배사), `CourierInvoiceRange`(운송장 대역), `Order`, `OrderLabel`(박스별 운송장) |
| `src/lib/invoiceRange.ts` | 운송장 번호 발급 — 지금은 등록된 대역에서 순번을 꺼내 씀 |
| `src/app/client/orders/new/actions.ts` | 고객사 출력(`printOne`) — 위탁출력은 바코드, 직접출력은 운송장 번호 발급 |
| `src/app/operator/orders/actions.ts` | 운영자 출력·집화지시·송장스캔 집화완료·배송상태 수동 변경 |
| `src/app/driver/pickup/[locationId]/actions.ts` | 수거기사 집화완료 처리 |
| `src/components/InvoiceLabel.tsx` | 운송장 출력 양식(100×124mm, A4 2×2) |
| `src/lib/settlement.ts` | 정산 집계 |

CJ대한통운 연동 방법은 `../03_CJ대한통운_연동가이드.md`, 지금 운영 구조와 배포 방법은 `../04_운영구조_접근방법.md`를 보세요.
