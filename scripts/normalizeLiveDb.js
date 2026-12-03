require('dotenv').config();
require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const { classifyProduct } = require('../lib/taxonomyRules');

const prisma = new PrismaClient();

function slugifyBrand(name) {
  return String(name || 'betashop-digital')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'betashop-digital';
}

async function main() {
  console.log('=== BẮT ĐẦU CHUẨN HÓA DỮ LIỆU THỰC TẾ POSTGRESQL ===\n');

  // 1. Chuẩn hóa Nhà cung cấp (Suppliers) thay thế dữ liệu gia dụng cũ
  const digitalSuppliers = [
    {
      id: 'sup-01',
      code: 'NCC-TAIKHOAN',
      name: 'TaiKhoan.site Cloud & VPS API',
      phone: '0898 286 500',
      email: 'partner@taikhoan.site',
      address: 'Hệ thống kết nối API Cloud Server Quốc tế',
      taxCode: '0109988771',
      contactPerson: 'Bộ phận API Cloud',
      totalImport: 185000000,
      totalPaid: 185000000,
      balanceDue: 0,
      rating: 4.9,
      note: 'DigitalOcean, AWS Cloud, Linode, Vultr & VPS chính hãng',
    },
    {
      id: 'sup-02',
      code: 'NCC-HUPSMS',
      name: 'HupSMS Proxy 4G & OTP Gateway',
      phone: '0898 286 500',
      email: 'api@hupsms.com',
      address: 'Hệ thống Pool Proxy 4G/5G & SIM OTP VN',
      taxCode: '0109988772',
      contactPerson: 'HupSMS Technical',
      totalImport: 142000000,
      totalPaid: 142000000,
      balanceDue: 0,
      rating: 4.9,
      note: 'Proxy 4G/Dân cư tốc độ cao và thuê SIM OTP tự động',
    },
    {
      id: 'sup-03',
      code: 'NCC-VUAVIA',
      name: 'VuaVia Marketing & Ads Ecosystem',
      phone: '0898 286 500',
      email: 'support@vuavia.io',
      address: 'Cổng phân phối Via XMDT, BM & Nguyên liệu Ads',
      taxCode: '0109988773',
      contactPerson: 'VuaVia Support',
      totalImport: 268000000,
      totalPaid: 268000000,
      balanceDue: 0,
      rating: 4.8,
      note: 'Via XMDT, BM kháng, Clone nuôi, TikTok & Instagram 2FA',
    },
    {
      id: 'sup-04',
      code: 'NCC-THAPCAM',
      name: 'Thập Cẩm MMO Automation API',
      phone: '0898 286 500',
      email: 'api@thapcammmo.vn',
      address: 'Cổng tương tác MXH, Telegram & Proxy IPv4/IPv6',
      taxCode: '0109988774',
      contactPerson: 'ThapCamMMO Ops',
      totalImport: 95000000,
      totalPaid: 95000000,
      balanceDue: 0,
      rating: 4.8,
      note: 'Buff MXH, kéo nhóm Telegram, Proxy IPv4/IPv6 đa quốc gia',
    },
    {
      id: 'sup-05',
      code: 'NCC-THANHPLUS',
      name: 'ThanhPlus Software & Licenses',
      phone: '0898 286 500',
      email: 'partner@thanhplus.vn',
      address: 'Kho Key phần mềm, Office 365 & tài khoản bản quyền',
      taxCode: '0109988775',
      contactPerson: 'ThanhPlus Support',
      totalImport: 64000000,
      totalPaid: 64000000,
      balanceDue: 0,
      rating: 4.9,
      note: 'Key bản quyền Microsoft 365, Canva Pro, phần mềm & tiện ích số',
    },
  ];

  for (const s of digitalSuppliers) {
    await prisma.supplier.upsert({
      where: { id: s.id },
      update: {
        code: s.code,
        name: s.name,
        phone: s.phone,
        email: s.email,
        address: s.address,
        taxCode: s.taxCode,
        contactPerson: s.contactPerson,
        totalImport: s.totalImport,
        totalPaid: s.totalPaid,
        balanceDue: s.balanceDue,
        rating: s.rating,
        note: s.note,
      },
      create: s,
    });
  }
  await prisma.supplier.deleteMany({
    where: {
      OR: [
        { code: 'NCC-TEST-01' },
        { name: { contains: 'Gia Dụng' } },
      ],
      importVouchers: { none: {} },
    },
  });
  console.log('✓ Normalized Suppliers in PostgreSQL.');

  // 2. Chuẩn hóa Product Brand & specsJson cho 609 sản phẩm ACTIVE
  const activeProducts = await prisma.product.findMany({
    where: { status: 'ACTIVE' },
    include: {
      category: { include: { parent: true } },
      brand: true,
    },
  });

  const brandIdCache = {};
  let updatedCount = 0;

  for (const p of activeProducts) {
    const parentSlug = p.category?.parent?.slug || p.category?.slug || 'cloud-vps';
    const parentName = p.category?.parent?.name || p.category?.name || 'Cloud Server & VPS Quốc Tế';
    const tax = classifyProduct({
      title: p.name,
      category: p.category?.name || parentName,
      categorySlug: p.category?.slug || parentSlug,
      parentCategorySlug: parentSlug,
      parentCategoryName: parentName,
      partnerSource: p.partnerSource || 'local',
      brand: p.brand?.name,
    });

    let bId = brandIdCache[tax.brand];
    if (!bId) {
      const bSlug = slugifyBrand(tax.brand);
      const brandRec = await prisma.brand.upsert({
        where: { slug: bSlug },
        update: { name: tax.brand, country: 'Global / Việt Nam' },
        create: {
          name: tax.brand,
          slug: bSlug,
          country: 'Global / Việt Nam',
          description: `Nền tảng & nhà phát hành dịch vụ số ${tax.brand}`,
        },
      });
      bId = brandRec.id;
      brandIdCache[tax.brand] = bId;
    }

    const specsJson = JSON.stringify({
      'Danh mục': tax.parentCategoryName,
      'Hạng mục': tax.subCategory,
      'Nền tảng': tax.platform,
      'Kiểu mẫu': tax.modelType,
      'Hình thức giao': tax.deliveryType,
    });

    const featuresJson = JSON.stringify([
      tax.deliveryType,
      `Nền tảng: ${tax.platform}`,
      `Phân loại kiểu mẫu: ${tax.modelType}`,
      'Hỗ trợ kỹ thuật 24/7 & Bảo hành 1 đổi 1',
    ]);

    await prisma.product.update({
      where: { id: p.id },
      data: {
        brandId: bId,
        specsJson,
        featuresJson,
        unit: p.category?.slug?.includes('proxy') ? 'Proxy' : parentSlug === 'cloud-vps' ? 'VPS' : 'Gói',
      },
    });
    updatedCount += 1;
  }
  console.log(`✓ Updated brandId + specsJson + unit for ${updatedCount} active products.`);

  // Gỡ liên kết Brand khỏi các sản phẩm ARCHIVED gia dụng cũ và xóa Brand gia dụng không còn dùng
  const archivedHomeIds = (await prisma.product.findMany({ where: { status: 'ARCHIVED' }, select: { id: true } })).map((x) => x.id);
  if (archivedHomeIds.length > 0) {
    await prisma.product.updateMany({
      where: { id: { in: archivedHomeIds } },
      data: { brandId: null },
    });
  }
  const deletedBrands = await prisma.brand.deleteMany({
    where: {
      products: { none: {} },
      name: { in: ['Philips', 'Panasonic', 'Cuckoo', 'Sunhouse', 'Dreame', 'Xiaomi', 'Lock&Lock', 'Tefal', 'Sharp', 'Dyson', 'Hurom'] },
    },
  });
  console.log(`✓ Cleaned ${deletedBrands.count} unused home-appliance brands from PostgreSQL.`);

  // 3. Chuẩn hóa Setting hệ thống
  const settingsUpdates = [
    { key: 'storeName', value: 'BETASHOP – NỀN TẢNG CLOUD VPS, PROXY, ADS & AI HUB', group: 'GENERAL' },
    { key: 'hotline', value: '0898 286 500', group: 'GENERAL' },
    { key: 'email', value: 'cskh@betashop.vn', group: 'GENERAL' },
    { key: 'vatDefault', value: '10', group: 'GENERAL' },
  ];
  for (const st of settingsUpdates) {
    await prisma.setting.upsert({
      where: { key: st.key },
      update: { value: st.value },
      create: { id: `set-${st.key}`, key: st.key, value: st.value, group: st.group },
    });
  }
  console.log('✓ Normalized system settings in PostgreSQL.');
  console.log('=== HOÀN TẤT CHUẨN HÓA POSTGRESQL ===');
}

main().catch(console.error).finally(() => prisma.$disconnect());
