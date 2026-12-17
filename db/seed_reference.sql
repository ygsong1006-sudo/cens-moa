-- CENS-택배모아 기준데이터 (PostgreSQL)
-- schema.sql 실행 후에 실행하세요. 계정·고객사·주문은 들어있지 않습니다(그건 prisma/seed.ts).
-- 여러 번 실행해도 안전합니다(ON CONFLICT DO NOTHING).
-- 참고: Prisma의 @default(cuid())는 DB 기본값이 아니라 앱에서 채우는 값이라, 여기서는 id를 직접 넣습니다.

-- 택배사 — 1차는 CJ대한통운만 사용(active=true). 나머지는 운송장대역관리 화면 선택지용으로만 등록.
INSERT INTO "CourierProvider" ("id", "code", "name", "active", "apiConfig") VALUES
  ('courier-cj',     'CJ',     'CJ대한통운', true,  NULL),
  ('courier-hanjin', 'HANJIN', '한진택배',   false, NULL),
  ('courier-lotte',  'LOTTE',  '롯데택배',   false, NULL),
  ('courier-logen',  'LOGEN',  '로젠택배',   false, NULL)
ON CONFLICT ("code") DO NOTHING;

-- 운송장 대역 예시 — 실제 계약 대역이 아닙니다. CJ에서 받은 실제 대역으로 바꾸거나,
-- 운영자 화면 [기준정보 > 운송장대역관리]에서 등록하세요.
INSERT INTO "CourierInvoiceRange"
  ("id", "courierId", "contractCode", "registerMode", "rangeType", "startNo", "endNo", "currentNo", "issuedCount")
SELECT 'sample-cj-range-1', "id", 'CJ-SAMPLE-001', 'DIRECT', 'NORMAL', '600000000001', '600000099999', NULL, 0
FROM "CourierProvider" WHERE "code" = 'CJ'
ON CONFLICT ("id") DO NOTHING;
