require('dotenv').config();
require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function reorganizeCatalog() {
  console.log('=== BẮT ĐẦU TÁI CẤU TRÚC 5 DANH MỤC SỐ & LOẠI BỎ HÀNG GIA DỤNG ===\n');

  const parentCategories = [
    {
      id: 'cat-cloud-vps',
      name: 'Cloud Server & VPS Quốc Tế',
      nameVi: 'Máy chủ ảo Cloud VPS & Hosting tốc độ cao',
      slug: 'cloud-vps',
      description: 'Hạ tầng máy chủ ảo Cloud VPS, VMware, KVM NVMe từ DigitalOcean, AWS, Linode, Vultr, Kamatera & Cloud Hosting.',
      image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=400&q=80',
      sortOrder: 1,
      isActive: true,
    },
    {
      id: 'cat-proxy-network',
      name: 'Proxy & Mạng Tốc Độ Cao',
      nameVi: 'Proxy 4G/5G, Dân cư, IPv4/IPv6 & Xoay VIP',
      slug: 'proxy-ip',
      description: 'Proxy IPv4, IPv6 dân cư tĩnh và xoay tự động chất lượng cao, độ trễ thấp tối ưu cho MMO, Automation và nuôi tài khoản.',
      image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=400&q=80',
      sortOrder: 2,
      isActive: true,
    },
    {
      id: 'cat-marketing-resources',
      name: 'Nguyên Liệu & Tài Khoản Quảng Cáo',
      nameVi: 'Via, BM, Clone, Instagram, TikTok & Kênh truyền thông',
      slug: 'tai-khoan-quang-cao',
      description: 'Cung cấp tài khoản Via XMDT, BM kháng, Fanpage cổ, Clone cứng, TikTok & Instagram sẵn sàng chạy Ads.',
      image: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=400&q=80',
      sortOrder: 3,
      isActive: true,
    },
    {
      id: 'cat-mmo-services',
      name: 'Dịch Vụ Tăng Tương Tác & MMO',
      nameVi: 'Dịch vụ mạng xã hội, kéo nhóm Telegram, thuê SIM OTP & buff tương tác',
      slug: 'dich-vu-mmo',
      description: 'Hỗ trợ tăng thành viên nhóm Telegram, thuê SIM OTP SMS, tăng mắt live, follow, like, comment đa nền tảng.',
      image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=400&q=80',
      sortOrder: 4,
      isActive: true,
    },
    {
      id: 'cat-software-accounts',
      name: 'Tài Khoản & Phần Mềm Bản Quyền',
      nameVi: 'Key bản quyền phần mềm, công cụ MMO tự động & tài khoản số',
      slug: 'phan-mem-ban-quyen',
      description: 'Key bản quyền ứng dụng văn phòng, thiết kế đồ họa, giải trí đa phương tiện và bộ công cụ tự động hóa MMO.',
      image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=400&q=80',
      sortOrder: 5,
      isActive: true,
    },
  ];

  for (const parent of parentCategories) {
    await prisma.category.upsert({
      where: { id: parent.id },
      update: {
        name: parent.name,
        nameVi: parent.nameVi,
        slug: parent.slug,
        description: parent.description,
        image: parent.image,
        sortOrder: parent.sortOrder,
        isActive: true,
        parentId: null,
      },
      create: {
        id: parent.id,
        name: parent.name,
        nameVi: parent.nameVi,
        slug: parent.slug,
        description: parent.description,
        image: parent.image,
        sortOrder: parent.sortOrder,
        isActive: true,
      },
    });
    console.log(`✓ Parent Category: ${parent.name} (${parent.slug})`);
  }

  // LOẠI BỎ HOÀN TOÀN DANH MỤC 6 & SẢN PHẨM GIA DỤNG
  const homeCatIds = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const archivedHomeProds = await prisma.product.updateMany({
    where: {
      OR: [
        { categoryId: { in: homeCatIds } },
        { partnerSource: 'local' },
        { name: { contains: 'Nồi chiên' } },
        { name: { contains: 'Bếp từ' } },
        { name: { contains: 'Robot hút bụi' } },
        { name: { contains: 'Máy lọc không khí' } },
        { name: { contains: 'Nồi Cơm' } },
        { name: { contains: 'Lò vi sóng' } },
      ],
    },
    data: { status: 'ARCHIVED' },
  });
  console.log(`✓ Archived ${archivedHomeProds.count} home-appliance products.`);

  await prisma.category.updateMany({
    where: {
      OR: [
        { id: { in: homeCatIds } },
        { slug: 'tien-ich-gia-dung' },
      ],
    },
    data: { isActive: false },
  });
  console.log('✓ Deactivated category 6 (tien-ich-gia-dung) and its subcategories.');

  // Ẩn các danh mục rỗng 0 sản phẩm từ upstream
  await prisma.category.updateMany({
    where: { id: { in: ['tk-cat-1', 'tk-cat-11', 'tk-cat-2', 'tk-cat-23'] } },
    data: { isActive: false },
  });

  const subCategoryMappings = [
    // Cloud VPS Subcategories
    { id: 'xvps-cat-hosting', name: 'Cloud Hosting NVMe', slug: 'cloud-hosting-nvme', parentId: 'cat-cloud-vps', sortOrder: 1 },
    { id: 'xvps-cat-vmware', name: 'VPS VMware Doanh Nghiệp', slug: 'vps-vmware-enterprise', parentId: 'cat-cloud-vps', sortOrder: 2 },
    { id: 'xvps-cat-kvm', name: 'Cloud VPS KVM NVMe', slug: 'cloud-vps-kvm', parentId: 'cat-cloud-vps', sortOrder: 3 },
    { id: 'tk-cat-17', name: 'VPS Chính Hãng Quốc Tế', slug: 'vps-chinh-hang-quoc-te', parentId: 'cat-cloud-vps', sortOrder: 4 },
    { id: 'tk-cat-4', name: 'DigitalOcean Droplets', slug: 'digitalocean-droplets', parentId: 'cat-cloud-vps', sortOrder: 5 },
    { id: 'tk-cat-5', name: 'AWS Cloud Services', slug: 'aws-cloud-services', parentId: 'cat-cloud-vps', sortOrder: 6 },
    { id: 'tk-cat-6', name: 'VPS Dùng Thử & Dev', slug: 'vps-dung-thu-dev', parentId: 'cat-cloud-vps', sortOrder: 7 },
    { id: 'tk-cat-16', name: 'Linode Cloud Compute', slug: 'linode-cloud-compute', parentId: 'cat-cloud-vps', sortOrder: 8 },
    { id: 'tk-cat-8', name: 'Vultr High Frequency', slug: 'vultr-high-frequency', parentId: 'cat-cloud-vps', sortOrder: 9 },
    { id: 'tk-cat-18', name: 'Kamatera Enterprise', slug: 'kamatera-enterprise', parentId: 'cat-cloud-vps', sortOrder: 10 },

    // Proxy Subcategories
    { id: 'hup-cat-proxy', name: 'Proxy 4G & Dân Cư Tốc Độ Cao', slug: 'proxy-4g-dan-cu', parentId: 'cat-proxy-network', sortOrder: 1 },
    { id: 'hup-cat-vip-proxy', name: 'Proxy Xoay VIP Game & MMO', slug: 'proxy-xoay-vip', parentId: 'cat-proxy-network', sortOrder: 2 },
    { id: 'tcm-cat-proxy', name: 'Proxy IPv4 & IPv6 Đa Quốc Gia', slug: 'proxy-ipv4-ipv6-quoc-te', parentId: 'cat-proxy-network', sortOrder: 3 },

    // Marketing & Tài khoản Ads Subcategories
    { id: 'vv-cat-5', name: 'Tài Khoản Via & BM Kháng', slug: 'tai-khoan-via-khang', parentId: 'cat-marketing-resources', sortOrder: 1 },
    { id: 'vv-cat-6', name: 'Tài Khoản Clone Nuôi Sẵn', slug: 'tai-khoan-clone-nuoi', parentId: 'cat-marketing-resources', sortOrder: 2 },
    { id: 'vv-cat-7', name: 'Business Manager (BM)', slug: 'business-manager-bm', parentId: 'cat-marketing-resources', sortOrder: 3 },
    { id: 'vv-cat-23', name: 'Tài Khoản Quảng Cáo Cá Nhân', slug: 'tai-khoan-quang-cao-ca-nhan', parentId: 'cat-marketing-resources', sortOrder: 4 },
    { id: 'vv-cat-21', name: 'Tài Khoản Instagram Cổ', slug: 'tai-khoan-instagram-co', parentId: 'cat-marketing-resources', sortOrder: 5 },
    { id: 'vv-cat-22', name: 'Clone Instagram Đã Bật 2FA', slug: 'clone-instagram-2fa', parentId: 'cat-marketing-resources', sortOrder: 6 },
    { id: 'vv-cat-24', name: 'Kênh Livestream & Bán Hàng', slug: 'kenh-live-ban-hang', parentId: 'cat-marketing-resources', sortOrder: 7 },
    { id: 'vv-cat-19', name: 'Fanpage Cổ Lâu Năm', slug: 'fanpage-co-lau-nam', parentId: 'cat-marketing-resources', sortOrder: 8 },
    { id: 'vv-cat-13', name: 'Tài Khoản TikTok & Kênh Viral', slug: 'tai-khoan-tiktok', parentId: 'cat-marketing-resources', sortOrder: 9 },
    { id: 'vv-cat-3', name: 'TikTok Ads & Affiliate', slug: 'tiktok-ads-affiliate', parentId: 'cat-marketing-resources', sortOrder: 10 },
    { id: 'vv-cat-18', name: 'Tài Khoản X (Twitter) Cổ', slug: 'tai-khoan-twitter-x', parentId: 'cat-marketing-resources', sortOrder: 11 },

    // MMO Services Subcategories
    { id: 'tcm-cat-buff', name: 'Dịch Vụ Tương Tác Đa Nền Tảng', slug: 'buff-tuong-tac-mxh', parentId: 'cat-mmo-services', sortOrder: 1 },
    { id: 'tcm-cat-member', name: 'Tăng Member & Kéo Nhóm', slug: 'tang-member-keo-nhom', parentId: 'cat-mmo-services', sortOrder: 2 },
    { id: 'tcm-cat-group', name: 'Cộng Đồng & Nhóm Xây Sẵn', slug: 'cong-dong-nhom-xay-san', parentId: 'cat-mmo-services', sortOrder: 3 },
    { id: 'hup-cat-otp', name: 'Dịch Vụ Thuê SIM & OTP SMS', slug: 'thue-sim-otp-sms', parentId: 'cat-mmo-services', sortOrder: 4 },

    // Software & Tools Subcategories
    { id: 'tcm-cat-catalog', name: 'Phần Mềm & Công Cụ MMO Tự Động', slug: 'phan-mem-cong-cu-mmo', parentId: 'cat-software-accounts', sortOrder: 1 },
    { id: 'tp-cat-taikhoan', name: 'Tài Khoản Bản Quyền & Office', slug: 'tai-khoan-ban-quyen-office', parentId: 'cat-software-accounts', sortOrder: 2 },
    { id: 'tp-cat-dichvu', name: 'Dịch Vụ Số & Tiện Ích', slug: 'dich-vu-so-tien-ich', parentId: 'cat-software-accounts', sortOrder: 3 },
    { id: 'vv-cat-10', name: 'Tài Khoản Mail Outlook & Hotmail', slug: 'tai-khoan-outlook-hotmail', parentId: 'cat-software-accounts', sortOrder: 4 },
  ];

  for (const sub of subCategoryMappings) {
    try {
      await prisma.category.update({
        where: { id: sub.id },
        data: {
          name: sub.name,
          nameVi: sub.name,
          slug: sub.slug,
          parentId: sub.parentId,
          sortOrder: sub.sortOrder,
          isActive: true,
        },
      });
      console.log(`  ↳ Linked subcategory: [${sub.id}] ${sub.name} -> Parent: ${sub.parentId}`);
    } catch (e) {
      // Ignore if subcategory not in DB
    }
  }

  const featuredKeywords = [
    'DigitalOcean', 'AWS', 'KVM', 'VMware', 'Proxy', 'Via', 'BM', 'Telegram', 'Office', 'Canva', 'TikTok'
  ];
  for (const kw of featuredKeywords) {
    await prisma.product.updateMany({
      where: {
        name: { contains: kw },
        status: 'ACTIVE',
      },
      data: {
        isFeatured: true,
        rating: 5.0,
        badge: 'BÁN CHẠY',
      },
    });
  }

  const allParents = await prisma.category.findMany({
    where: { parentId: null, isActive: true },
    include: {
      children: {
        where: { isActive: true },
        include: {
          _count: {
            select: { products: { where: { status: 'ACTIVE' } } },
          },
        },
      },
      _count: {
        select: { products: { where: { status: 'ACTIVE' } } },
      },
    },
    orderBy: { sortOrder: 'asc' },
  });

  console.log('\n=== KẾT QUẢ PHÂN BỔ 5 DANH MỤC SỐ SAU TÁI CẤU TRÚC ===');
  for (const p of allParents) {
    const directCount = p._count.products;
    const subCount = p.children.reduce((acc, c) => acc + c._count.products, 0);
    console.log(`\n📂 [${p.id}] ${p.name} (${p.slug}): ${directCount + subCount} sp`);
    for (const c of p.children) {
      if (c._count.products > 0) {
        console.log(`   ↳ [${c.id}] ${c.name}: ${c._count.products} sp`);
      }
    }
  }
}

reorganizeCatalog().catch(console.error).finally(() => prisma.$disconnect());
