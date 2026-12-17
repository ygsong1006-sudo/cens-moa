# CENS-택배모아 개발자 전달 패키지 — CJ대한통운 연동

전달일 2026-12-17 · 발주처: 센터스토어

택배모아는 여러 고객사의 소량 택배를 센터스토어가 모아 집화·운송장 출력·정산까지 처리하는 웹 시스템입니다.
이번 작업 목표는 **CJ대한통운 연동**(운송장 번호·주소 정제·접수·취소·배송 추적)입니다.

모든 문서는 **.md(원본)와 .html(브라우저로 보기) 두 가지**로 들어 있습니다. 내용은 같습니다.

## 들어있는 것

```text
00_README_먼저읽기 (.md / .html)        ← 지금 이 문서
01_소스코드/                             전체 소스 (Next.js 16 + Prisma + PostgreSQL)
   README (.md / .html)                  실행 방법, 테스트 계정, 연동 관련 파일 위치
   .env.example                          필요한 환경변수 목록
02_DB스크립트/
   schema.sql                            PostgreSQL 전체 스키마(테이블 17개)
   seed_reference.sql                    기준데이터(택배사, 운송장 대역 예시)
   DB_테이블설명 (.md / .html)            테이블·컬럼 설명, 연동에서 다룰 컬럼
03_CJ대한통운_연동가이드 (.md / .html)    연동 설계·연결 위치·손봐야 할 코드·CJ 확인 목록
04_운영구조_접근방법 (.md / .html)        지금 운영 구조도, 서버·DB 접근 방법, 배포 방법
05_접속정보_비밀번호(대외비) (.md / .html) 운영 계정·DB 접속 문자열·환경변수 실제 값
```

## 읽는 순서

1. [04_운영구조_접근방법](04_운영구조_접근방법.md) — 시스템이 어디서 어떻게 돌아가는지
2. [03_CJ대한통운_연동가이드](03_CJ대한통운_연동가이드.md) 1장 — CJ 계약·포털 접근 절차(발주처 준비 사항 포함)
3. [01_소스코드/README](01_소스코드/README.md) — 로컬 실행
4. [02_DB스크립트/DB_테이블설명](02_DB스크립트/DB_테이블설명.md) — 데이터 구조
5. [03_CJ대한통운_연동가이드](03_CJ대한통운_연동가이드.md) 2~8장 — 설계와 작업 범위
6. [05_접속정보_비밀번호(대외비)](05_접속정보_비밀번호(대외비).md) — 운영 화면·DB를 봐야 할 때만

## 빠른 시작 (개발 환경)

```bash
# 1) 개발용 PostgreSQL에 DB 만들고 스키마·기준데이터 넣기
createdb -U postgres taekbaemoa_dev
psql -U postgres -d taekbaemoa_dev -f 02_DB스크립트/schema.sql
psql -U postgres -d taekbaemoa_dev -f 02_DB스크립트/seed_reference.sql

# 2) 앱 실행
cd 01_소스코드
cp .env.example .env       # DATABASE_URL 등 채우기
npm install
npx prisma db seed         # 샘플 고객사·테스트 계정 (1)의 seed_reference와 겹쳐도 안전)
npm run dev                # http://localhost:3000
```

## 보안

- **05 문서는 대외비**입니다. 운영 DB 소유자 계정과 운영 계정 비밀번호가 들어 있으니 작업 PC에만 두고, 다른 곳에 옮기지 마세요.
- 소스코드에는 비밀값을 넣지 않았습니다. `.env`는 빠져 있고, `prisma/seed.ts`의 계정 비밀번호는
  환경변수(`SEED_TEST_PASSWORD`, `SEED_EMERGENCY_PASSWORD`)로 바꿨습니다. 실제 값은 05 문서에 있습니다.
- 작업은 개발 환경(자기 PC의 개발용 DB)에서 하고, 운영 DB는 조회만 하세요.

## 넣지 않은 것

- 실제 고객·주문 데이터 (운영 DB 안에만 있음)
- 초기 SQLite 시절 마이그레이션 이력(`prisma/migrations`) — 현재 PostgreSQL 스키마와 맞지 않아 제외.
  스키마 반영은 `prisma db push` 또는 `schema.sql`.
- `node_modules`, 빌드 결과물, 업로드 파일
- Netlify·Cloudflare·사무실 PC·도메인 관리 계정 (발주처가 직접 관리)

CJ 계약정보(고객ID 등)와 Open API 포털 접근 권한은 발주처가 CJ에서 받아 별도로 전달합니다.

## 문의

작업 범위·일정·CJ 담당자 연결은 발주처 담당자에게 문의해 주세요.
