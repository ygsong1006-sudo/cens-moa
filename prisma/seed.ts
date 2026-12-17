import { PrismaClient, SizeCode } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 택배사: 1차 CJ대한통운만 활성화. 한진/롯데/로젠은 운송장대역관리 화면에서 선택 가능하도록 코드만 선등록
  const cj = await prisma.courierProvider.upsert({
    where: { code: "CJ" },
    update: {},
    create: { code: "CJ", name: "CJ대한통운", active: true },
  });
  await prisma.courierProvider.upsert({
    where: { code: "HANJIN" },
    update: {},
    create: { code: "HANJIN", name: "한진택배", active: false },
  });
  await prisma.courierProvider.upsert({
    where: { code: "LOTTE" },
    update: {},
    create: { code: "LOTTE", name: "롯데택배", active: false },
  });
  await prisma.courierProvider.upsert({
    where: { code: "LOGEN" },
    update: {},
    create: { code: "LOGEN", name: "로젠택배", active: false },
  });

  // 고객사
  const client = await prisma.clientCompany.upsert({
    where: { id: "seed-client-1" },
    update: { pickupLat: 37.7561, pickupLng: 126.7328, businessNo: "123-45-67890", contactEmail: "kildong@aa-logi.example.com" },
    create: {
      id: "seed-client-1",
      code: "AA",
      name: "AA물류",
      businessNo: "123-45-67890",
      contactName: "홍길동",
      contactPhone: "010-1234-1234",
      contactEmail: "kildong@aa-logi.example.com",
      pickupAddress: "경기도 파주시 연다산길 134",
      pickupZipcode: "10850",
      pickupPhone: "031-1234-5678",
      pickupManager: "홍길동",
      pickupTimeNote: "매일 14:00 이전 접수분 당일 집화 (계약 기준)",
      pickupLat: 37.7561,
      pickupLng: 126.7328,
    },
  });

  // 판가 (실제 판가.xlsx A.택배판가 기준)
  const sizePrices: { sizeCode: SizeCode; basePrice: number }[] = [
    { sizeCode: "XS", basePrice: 2100 },
    { sizeCode: "S", basePrice: 2600 },
    { sizeCode: "M", basePrice: 3150 },
    { sizeCode: "L1", basePrice: 4700 },
    { sizeCode: "L2", basePrice: 5000 },
    { sizeCode: "IRREGULAR", basePrice: 12700 },
  ];
  for (const p of sizePrices) {
    await prisma.sizePriceTable.upsert({
      where: { clientId_sizeCode: { clientId: client.id, sizeCode: p.sizeCode } },
      update: { basePrice: p.basePrice },
      create: { clientId: client.id, sizeCode: p.sizeCode, basePrice: p.basePrice },
    });
  }

  // 집화지 (기본 집화지 1개)
  const defaultLocation = await prisma.pickupLocation.upsert({
    where: { id: "seed-location-1" },
    update: {},
    create: {
      id: "seed-location-1",
      clientId: client.id,
      name: "집화지1",
      address: "경기도 파주시 연다산길 134",
      zipcode: "10850",
      phone: "031-1234-5678",
      manager: "홍길동",
      timeNote: "매일 14:00 이전 접수분 당일 집화 (계약 기준)",
      lat: 37.7561,
      lng: 126.7328,
      isDefault: true,
    },
  });

  // 발송인 (기본 발송인 = 고객사 본인)
  await prisma.sender.upsert({
    where: { id: "seed-sender-default" },
    update: {},
    create: {
      id: "seed-sender-default",
      clientId: client.id,
      name: "AA물류",
      address: "경기도 파주시 연다산길 134",
      zipcode: "10850",
      phone: "031-1234-5678",
      isDefault: true,
      pickupLocationId: defaultLocation.id,
      defaultPrintType: "ENTRUST",
    },
  });
  await prisma.sender.upsert({
    where: { id: "seed-sender-2" },
    update: {},
    create: {
      id: "seed-sender-2",
      clientId: client.id,
      name: "AA물류 2공장",
      address: "경기도 김포시 양촌읍 1",
      zipcode: "10088",
      phone: "031-9876-5432",
      isDefault: false,
      pickupLocationId: defaultLocation.id,
      defaultPrintType: "DIRECT",
    },
  });

  // 계정: 운영사/고객사/수거기사 테스트 계정(oadmin/cadmin/dadmin) + 비상시 전용 슈퍼관리자 계정
  // (osuper/csuper/dsuper). 슈퍼관리자 계정은 어떤 관리 화면에서도 비밀번호/상태/등급을 바꿀 수 없도록
  // 막아뒀음(src/lib/protectedAccounts.ts).
  // 외부 전달본: 운영 환경 비밀번호는 제거했음 — 개발/테스트 DB에서 쓸 비밀번호를 .env의
  // SEED_TEST_PASSWORD / SEED_EMERGENCY_PASSWORD로 지정하고 실행할 것.
  const passwordHash = await bcrypt.hash(process.env.SEED_TEST_PASSWORD ?? "dev-test-1234!", 10);
  const emergencyPasswordHash = await bcrypt.hash(process.env.SEED_EMERGENCY_PASSWORD ?? "dev-emergency-1234!", 10);

  await prisma.user.upsert({
    where: { loginId: "oadmin" },
    update: {},
    create: { loginId: "oadmin", passwordHash, name: "센터스토어 운영자(테스트)", email: "oadmin@centerstore.example.com", role: "OPERATOR", status: "ACTIVE", privacyConsent: true },
  });
  await prisma.user.upsert({
    where: { loginId: "cadmin" },
    update: {},
    create: { loginId: "cadmin", passwordHash, name: "홍길동(테스트)", email: "cadmin@aa-logi.example.com", role: "CLIENT", clientId: client.id, status: "ACTIVE", privacyConsent: true },
  });
  const dadmin = await prisma.user.upsert({
    where: { loginId: "dadmin" },
    update: {},
    create: {
      loginId: "dadmin",
      passwordHash,
      name: "김기사(테스트)",
      phone: "010-7777-8888",
      role: "DRIVER",
      status: "ACTIVE",
      vehicleNo: "12가3456",
      address: "경기도 고양시 일산동구 중앙로 100",
      phoneVerified: true,
      privacyConsent: true,
    },
  });
  await prisma.driverClientAssignment.upsert({
    where: { driverId_clientId: { driverId: dadmin.id, clientId: client.id } },
    update: {},
    create: { driverId: dadmin.id, clientId: client.id },
  });

  // 슈퍼관리자는 화면에서 운영자/고객사를 선택하지 않고 아이디만으로 판별되므로, 앱별로 계정을
  // 분리해 발급함 — osuper(운영자 화면), csuper(고객사 화면, AA물류로 고정), dsuper(수거기사 앱)
  await prisma.user.upsert({
    where: { loginId: "osuper" },
    update: {},
    create: {
      loginId: "osuper",
      passwordHash: emergencyPasswordHash,
      name: "슈퍼관리자(운영자)",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });
  await prisma.user.upsert({
    where: { loginId: "csuper" },
    update: {},
    create: {
      loginId: "csuper",
      passwordHash: emergencyPasswordHash,
      name: "슈퍼관리자(고객사)",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      clientId: client.id,
    },
  });
  await prisma.user.upsert({
    where: { loginId: "dsuper" },
    update: {},
    create: {
      loginId: "dsuper",
      passwordHash: emergencyPasswordHash,
      name: "슈퍼관리자(수거기사)",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });

  // 운송장대역(택배사와 계약한 CJ대한통운 운송장번호 발급 범위) — 샘플 주문이 아니라 실제
  // 운송장번호 발급(issueNextInvoiceNo)에 쓰이는 기준정보이므로 항상 존재해야 함
  await prisma.courierInvoiceRange.upsert({
    where: { id: "seed-invoice-range-1" },
    update: {},
    create: {
      id: "seed-invoice-range-1",
      courierId: cj.id,
      contractCode: "CJ-2026-001",
      registerMode: "DIRECT",
      rangeType: "NORMAL",
      startNo: "600000000001",
      endNo: "600000099999",
      issuedCount: 0,
    },
  });

  console.log(
    "Seed complete. 로그인: oadmin/cadmin/dadmin (비밀번호 SEED_TEST_PASSWORD), osuper/csuper/dsuper (비밀번호 SEED_EMERGENCY_PASSWORD, 비상계정·변경불가)"
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
