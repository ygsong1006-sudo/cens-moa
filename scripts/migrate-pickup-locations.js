const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();

(async () => {
  const clients = await p.clientCompany.findMany();
  for (const c of clients) {
    const existing = await p.pickupLocation.findFirst({ where: { clientId: c.id } });
    if (existing) continue;

    const loc = await p.pickupLocation.create({
      data: {
        clientId: c.id,
        name: "집화지1",
        address: c.pickupAddress ?? "주소 미등록",
        zipcode: c.pickupZipcode,
        phone: c.pickupPhone,
        manager: c.pickupManager,
        timeNote: c.pickupTimeNote,
        lat: c.pickupLat,
        lng: c.pickupLng,
        isDefault: true,
      },
    });

    await p.sender.updateMany({
      where: { clientId: c.id, pickupLocationId: null },
      data: { pickupLocationId: loc.id },
    });

    console.log(`created default location for ${c.name} (${c.id})`);
  }
  console.log("done");
  await p.$disconnect();
})();
