require('dotenv').config();
require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const { classifyProduct } = require('../lib/taxonomyRules');

const prisma = new PrismaClient();

const CATEGORY_IMAGES = {
  'cloud-vps': [
    'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80'
  ],
  'proxy-ip': [
    'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80'
  ],
  'tai-khoan-quang-cao': [
    'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1432888622747-4eb9a8efeb07?auto=format&fit=crop&w=600&q=80'
  ],
  'dich-vu-mmo': [
    'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80'
  ],
  'phan-mem-ban-quyen': [
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=600&q=80'
  ],
};

function pickImage(parentSlug, id, currentThumbnail) {
  if (currentThumbnail && currentThumbnail.startsWith('http')) {
    return currentThumbnail;
  }
  const pool = CATEGORY_IMAGES[parentSlug] || CATEGORY_IMAGES['cloud-vps'];
  const hash = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return pool[hash % pool.length];
}

function detectTechBrand(name, parentName, fallbackBrand) {
  if (fallbackBrand && !['Philips', 'Sunhouse', 'Dreame', 'Xiaomi', 'Elmich', 'Tefal', 'Cuckoo', 'Panasonic'].includes(fallbackBrand)) {
    return fallbackBrand;
  }
  const upper = (name || '').toUpperCase();
  if (upper.includes('DIGITALOCEAN') || upper.includes('DIGITAL OCEAN')) return 'DigitalOcean';
  if (upper.includes('AWS')) return 'AWS Cloud';
  if (upper.includes('VULTR')) return 'Vultr';
  if (upper.includes('LINODE')) return 'Linode';
  if (upper.includes('KAMATERA')) return 'Kamatera';
  if (upper.includes('VMWARE') || upper.includes('KVM') || upper.includes('HOSTING')) return 'Cloud KVM';
  if (upper.includes('PROXY') || upper.includes('4G') || upper.includes('5G')) return 'Proxy Network';
  if (upper.includes('VIA') || upper.includes('BM') || upper.includes('CLONE') || upper.includes('PAGE')) return 'Meta Ads';
  if (upper.includes('TIKTOK')) return 'TikTok Ads';
  if (upper.includes('INSTAGRAM')) return 'Instagram';
  if (upper.includes('TELEGRAM')) return 'Telegram';
  if (upper.includes('CANVA')) return 'Canva Pro';
  if (upper.includes('OFFICE') || upper.includes('MICROSOFT') || upper.includes('OUTLOOK')) return 'Microsoft';
  return parentName || 'BetaShop Digital';
}

async function syncData() {
  console.log('=== SYNCING ACTIVE DIGITAL CATEGORIES & PRODUCTS TO data/storeData.ts ===\n');

  const categories = await prisma.category.findMany({
    where: { isActive: true },
    include: {
      parent: true,
      children: {
        where: { isActive: true },
        include: {
          _count: { select: { products: { where: { status: 'ACTIVE' } } } },
        },
      },
      _count: { select: { products: { where: { status: 'ACTIVE' } } } },
    },
    orderBy: { sortOrder: 'asc' },
  });

  const parentCats = categories.filter((c) => !c.parentId && c.slug !== 'tien-ich-gia-dung');
  const storeCategories = parentCats
    .map((p, idx) => {
      const totalItems = p._count.products + p.children.reduce((acc, ch) => acc + ch._count.products, 0);
      return {
        id: p.id,
        title: p.name,
        slug: `/danh-muc/${p.slug}`,
        image: p.image || 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=400&q=80',
        itemCount: totalItems,
        sortOrder: p.sortOrder || idx + 1,
      };
    })
    .filter((c) => c.itemCount > 0);

  const dbProducts = await prisma.product.findMany({
    where: {
      status: 'ACTIVE',
      category: {
        isActive: true,
        slug: { not: 'tien-ich-gia-dung' },
      },
    },
    include: {
      category: {
        include: {
          parent: true,
        },
      },
      brand: true,
    },
    orderBy: [{ isFeatured: 'desc' }, { soldCount: 'desc' }, { createdAt: 'desc' }],
  });

  console.log(`Loaded ${dbProducts.length} active digital products from Database.`);

  const catSeenCounter = {};

  const storeProducts = dbProducts.map((p, idx) => {
    const parentSlug = p.category?.parent?.slug || p.category?.slug || 'cloud-vps';
    const parentName = p.category?.parent?.name || p.category?.name || 'Dịch Vụ Số';
    const catSlug = p.category?.slug || parentSlug;
    const catName = p.category?.name || parentName;
    const price = p.retailPrice || p.customPrice || 50000;
    const originalPrice = Math.round(price * 1.25);
    const discount = 20;
    const sold = p.soldCount && p.soldCount > 0 ? p.soldCount : 100 + ((idx * 7) % 450);
    const rating = p.rating || 5.0;
    const reviewCount = 20 + ((idx * 3) % 80);
    const image = pickImage(parentSlug, p.id, p.thumbnail);

    catSeenCounter[parentSlug] = (catSeenCounter[parentSlug] || 0) + 1;
    const posInCat = catSeenCounter[parentSlug];

    const isFeatured = p.isFeatured || posInCat <= 8;
    const isFlashSale = posInCat <= 4;
    const isTrending = posInCat <= 5;
    const rawBrand = detectTechBrand(p.name, parentName, p.brand?.name);
    const taxonomy = classifyProduct({
      title: p.name,
      category: catName,
      categorySlug: catSlug,
      parentCategorySlug: parentSlug,
      parentCategoryName: parentName,
      partnerSource: p.partnerSource || 'local',
      brand: rawBrand,
    });

    const specsObj = {
      'Danh mục': taxonomy.parentCategoryName,
      'Hạng mục': taxonomy.subCategory,
      'Nền tảng': taxonomy.platform,
      'Kiểu mẫu': taxonomy.modelType,
      'Hình thức giao': taxonomy.deliveryType,
    };

    return {
      id: p.id,
      title: p.name,
      name: p.name,
      slug: p.slug,
      image,
      images: [image],
      price,
      originalPrice,
      discount,
      sold,
      quantity: p.partnerStock ?? 999,
      stock: p.partnerStock ?? 999,
      warranty: p.warrantyMonths ? `Bảo hành ${p.warrantyMonths} tháng` : 'Bảo hành 1 đổi 1 24/7',
      category: taxonomy.subCategory,
      categorySlug: taxonomy.subCategorySlug,
      parentCategorySlug: taxonomy.parentCategorySlug,
      parentCategoryName: taxonomy.parentCategoryName,
      subCategory: taxonomy.subCategory,
      subCategorySlug: taxonomy.subCategorySlug,
      platform: taxonomy.platform,
      platformSlug: taxonomy.platformSlug,
      modelType: taxonomy.modelType,
      modelTypeSlug: taxonomy.modelTypeSlug,
      deliveryType: taxonomy.deliveryType,
      brand: taxonomy.brand,
      rating,
      reviewCount,
      isFlashSale,
      isTrending,
      isNew: p.isNew || posInCat <= 3,
      isFeatured,
      badge: p.badge || (isFlashSale ? 'FLASH SALE' : isTrending ? 'BÁN CHẠY' : null),
      description:
        p.description ||
        p.shortDesc ||
        `Sản phẩm ${p.name} (${taxonomy.modelType} - nền tảng ${taxonomy.platform}) chính hãng tại BetaShop, ${taxonomy.deliveryType.toLowerCase()}.`,
      features: [
        `${taxonomy.deliveryType}`,
        `Nền tảng tương thích: ${taxonomy.platform}`,
        `Phân loại kiểu mẫu: ${taxonomy.modelType}`,
        'Hỗ trợ kỹ thuật 24/7 & Bảo hành 1 đổi 1',
      ],
      specs: specsObj,
    };
  });

  // Aggregate taxonomy facets with exact counts
  const platformCountMap = {};
  const modelTypeCountMap = {};
  const taxonomyMap = {};

  for (const sc of storeCategories) {
    const pSlug = sc.slug.replace('/danh-muc/', '');
    taxonomyMap[pSlug] = {
      id: sc.id,
      title: sc.title,
      slug: pSlug,
      image: sc.image,
      totalCount: 0,
      subCategories: {},
      platforms: {},
      modelTypes: {},
    };
  }

  for (const item of storeProducts) {
    platformCountMap[item.platformSlug] = platformCountMap[item.platformSlug] || {
      name: item.platform,
      slug: item.platformSlug,
      count: 0,
    };
    platformCountMap[item.platformSlug].count += 1;

    modelTypeCountMap[item.modelTypeSlug] = modelTypeCountMap[item.modelTypeSlug] || {
      name: item.modelType,
      slug: item.modelTypeSlug,
      count: 0,
    };
    modelTypeCountMap[item.modelTypeSlug].count += 1;

    const grp = taxonomyMap[item.parentCategorySlug];
    if (grp) {
      grp.totalCount += 1;
      grp.subCategories[item.subCategorySlug] = grp.subCategories[item.subCategorySlug] || {
        name: item.subCategory,
        slug: item.subCategorySlug,
        count: 0,
      };
      grp.subCategories[item.subCategorySlug].count += 1;

      grp.platforms[item.platformSlug] = grp.platforms[item.platformSlug] || {
        name: item.platform,
        slug: item.platformSlug,
        count: 0,
      };
      grp.platforms[item.platformSlug].count += 1;

      grp.modelTypes[item.modelTypeSlug] = grp.modelTypes[item.modelTypeSlug] || {
        name: item.modelType,
        slug: item.modelTypeSlug,
        count: 0,
      };
      grp.modelTypes[item.modelTypeSlug].count += 1;
    }
  }

  const storePlatforms = Object.values(platformCountMap).sort((a, b) => b.count - a.count);
  const storeModelTypes = Object.values(modelTypeCountMap).sort((a, b) => b.count - a.count);
  const storeTaxonomy = Object.values(taxonomyMap).map((grp) => ({
    ...grp,
    subCategories: Object.values(grp.subCategories).sort((a, b) => b.count - a.count),
    platforms: Object.values(grp.platforms).sort((a, b) => b.count - a.count),
    modelTypes: Object.values(grp.modelTypes).sort((a, b) => b.count - a.count),
  }));

  const fileContent = `export interface Product {
  id: string | number;
  title: string;
  name?: string;
  slug: string;
  image: string;
  images?: string[];
  price: number;
  originalPrice?: number;
  discount?: number;
  sold: number;
  quantity?: number;
  stock?: number;
  warranty?: string;
  category: string;
  categorySlug: string;
  parentCategorySlug?: string;
  parentCategoryName?: string;
  subCategory?: string;
  subCategorySlug?: string;
  platform?: string;
  platformSlug?: string;
  modelType?: string;
  modelTypeSlug?: string;
  deliveryType?: string;
  brand: string;
  rating: number;
  reviewCount: number;
  isFlashSale?: boolean;
  isTrending?: boolean;
  isNew?: boolean;
  isFeatured?: boolean;
  badge?: string | null;
  description: string;
  features?: string[];
  specs?: Record<string, string>;
}

export interface TaxonomyFacet {
  name: string;
  slug: string;
  count: number;
}

export interface TaxonomyGroup {
  id: string | number;
  title: string;
  slug: string;
  image: string;
  totalCount: number;
  subCategories: TaxonomyFacet[];
  platforms: TaxonomyFacet[];
  modelTypes: TaxonomyFacet[];
}

export interface Category {
  id: string | number;
  title: string;
  slug: string;
  image: string;
  itemCount?: number;
  sortOrder?: number;
}

export interface SliderItem {
  id: number;
  title: string;
  subtitle?: string;
  image: string;
  slug: string;
  badge?: string;
}

export interface BannerItem {
  id: number;
  title: string;
  image: string;
  slug: string;
}

export interface BrandItem {
  id: number;
  name: string;
  imgSrc: string;
}

export interface NavItem {
  id: number;
  title: string;
  slug: string;
}

export const STORE_NAVBARS: NavItem[] = [
  { id: 1, title: 'Trang chủ', slug: '/' },
  { id: 2, title: 'Tất cả sản phẩm', slug: '/san-pham' },
  { id: 3, title: 'Cloud VPS', slug: '/san-pham?danh-muc=cloud-vps' },
  { id: 4, title: 'Proxy Tốc Độ Cao', slug: '/san-pham?danh-muc=proxy-ip' },
  { id: 5, title: 'Tài Khoản Ads', slug: '/san-pham?danh-muc=tai-khoan-quang-cao' },
  { id: 6, title: 'Dịch Vụ MMO', slug: '/san-pham?danh-muc=dich-vu-mmo' },
  { id: 7, title: 'Phần Mềm Bản Quyền', slug: '/san-pham?danh-muc=phan-mem-ban-quyen' },
  { id: 8, title: 'Cộng tác viên', slug: '/cong-tac-vien' },
];

export const STORE_CATEGORIES: Category[] = ${JSON.stringify(storeCategories, null, 2)};

export const STORE_PLATFORMS: TaxonomyFacet[] = ${JSON.stringify(storePlatforms, null, 2)};

export const STORE_MODEL_TYPES: TaxonomyFacet[] = ${JSON.stringify(storeModelTypes, null, 2)};

export const STORE_TAXONOMY: TaxonomyGroup[] = ${JSON.stringify(storeTaxonomy, null, 2)};

export const STORE_SLIDERS: SliderItem[] = [
  {
    id: 1,
    title: 'HỆ THỐNG CLOUD VPS & SERVER QUỐC TẾ TỐC ĐỘ CAO',
    subtitle: 'Khởi tạo tức thì DigitalOcean, AWS, KVM NVMe, VMware – Băng thông không giới hạn',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
    slug: '/san-pham?danh-muc=cloud-vps',
    badge: 'GIỜ VÀNG ƯU ĐÃI',
  },
  {
    id: 2,
    title: 'PROXY 4G, DÂN CƯ & IPV4/IPV6 SẠCH ĐA QUỐC GIA',
    subtitle: 'Độ trễ cực thấp – Xoay IP tự động – Tối ưu hoàn hảo cho MMO & Nuôi tài khoản',
    image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1200&q=80',
    slug: '/san-pham?danh-muc=proxy-ip',
    badge: 'HOT NHẤT',
  },
  {
    id: 3,
    title: 'NGUYÊN LIỆU ADS & TÀI KHOẢN KHÁNG SPAM',
    subtitle: 'Via XMDT, BM doanh nghiệp, Fanpage cổ, TikTok & Instagram bảo hành 1 đổi 1',
    image: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=1200&q=80',
    slug: '/san-pham?danh-muc=tai-khoan-quang-cao',
    badge: 'CHUYÊN NGHIỆP',
  },
];

export const STORE_PROMOTION_NEWS = [
  {
    id: 1,
    title: 'Hướng dẫn chọn cấu hình Cloud VPS NVMe & VMware tối ưu chi phí cho hệ thống',
    date: '03/12/2026',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=300&q=80',
    slug: '/san-pham?danh-muc=cloud-vps',
  },
  {
    id: 2,
    title: 'Bí quyết nuôi tài khoản Facebook, TikTok & Instagram an toàn với Proxy 4G',
    date: '02/12/2026',
    image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=300&q=80',
    slug: '/san-pham?danh-muc=proxy-ip',
  },
  {
    id: 3,
    title: 'Tối ưu hóa chiến dịch quảng cáo với dàn Via XMDT và BM kháng ngân sách lớn',
    date: '01/12/2026',
    image: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=300&q=80',
    slug: '/san-pham?danh-muc=tai-khoan-quang-cao',
  },
];

export const STORE_BRANDS: BrandItem[] = [
  { id: 1, name: 'DigitalOcean', imgSrc: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=160&q=80' },
  { id: 2, name: 'AWS Cloud', imgSrc: 'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?auto=format&fit=crop&w=160&q=80' },
  { id: 3, name: 'Cloud KVM', imgSrc: 'https://images.unsplash.com/photo-1597852074816-d933c4d2b988?auto=format&fit=crop&w=160&q=80' },
  { id: 4, name: 'Proxy Network', imgSrc: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=160&q=80' },
  { id: 5, name: 'Meta Ads', imgSrc: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=160&q=80' },
  { id: 6, name: 'TikTok Ads', imgSrc: 'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=160&q=80' },
  { id: 7, name: 'Telegram', imgSrc: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=160&q=80' },
  { id: 8, name: 'Microsoft', imgSrc: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=160&q=80' },
];

export const STORE_BANNERS: BannerItem[] = [
  {
    id: 1,
    title: 'Cloud VPS SSD NVMe & Quốc Tế Khởi Tạo Tự Động Trong 30 Giây',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80',
    slug: '/san-pham?danh-muc=cloud-vps',
  },
  {
    id: 2,
    title: 'Proxy 4G, Dân Cư & IPv4/IPv6 Tốc Độ Cao Sạch 100%',
    image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80',
    slug: '/san-pham?danh-muc=proxy-ip',
  },
  {
    id: 3,
    title: 'Dàn Via Cổ, BM Doanh Nghiệp & Phần Mềm MMO Tự Động',
    image: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=600&q=80',
    slug: '/san-pham?danh-muc=tai-khoan-quang-cao',
  },
];

export const STORE_FOOTER_CONTENT = [
  {
    title: 'VỀ BETASHOP',
    children: [
      { title: 'Giới thiệu nền tảng', slug: '/gioi-thieu' },
      { title: 'Hệ thống hạ tầng', slug: '/he-thong-cua-hang' },
      { title: 'Tuyển dụng', slug: '/tuyen-dung' },
      { title: 'Chính sách bảo mật', slug: '/chinh-sach-bao-mat' },
      { title: 'Điều khoản dịch vụ', slug: '/dieu-khoan' },
    ],
  },
  {
    title: 'HỖ TRỢ KHÁCH HÀNG',
    children: [
      { title: 'Hướng dẫn mua hàng & kích hoạt', slug: '/huong-dan-mua-hang' },
      { title: 'Chính sách bảo hành 1 đổi 1', slug: '/chinh-sach-bao-hanh' },
      { title: 'Chính sách hoàn tiền', slug: '/chinh-sach-hoan-tien' },
      { title: 'Tra cứu đơn hàng', slug: '/don-hang' },
      { title: 'Liên hệ & Góp ý', slug: '/lien-he' },
    ],
  },
  {
    title: 'CHỨNG NHẬN & THANH TOÁN',
    children: [
      { title: 'Thanh toán VietQR / Napas 247', slug: '/thanh-toan' },
      { title: 'Ví MoMo / ZaloPay', slug: '/thanh-toan' },
      { title: 'Chuyển khoản ngân hàng tự động', slug: '/thanh-toan' },
      { title: 'Đối tác chiến lược B2B', slug: '/hop-tac' },
    ],
  },
];

export const STORE_PRODUCTS: Product[] = ${JSON.stringify(storeProducts, null, 2)};
`;

  const outputPath = path.join(__dirname, '..', 'data', 'storeData.ts');
  fs.writeFileSync(outputPath, fileContent, 'utf-8');
  console.log(`\n✓ SUCCESS: Written ${storeProducts.length} products and ${storeCategories.length} categories to data/storeData.ts`);
}

syncData().catch(console.error).finally(() => prisma.$disconnect());
