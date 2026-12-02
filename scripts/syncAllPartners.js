require('dotenv').config();
require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://iiibvihzfnyncrwcdvyt.supabase.co';
const supabaseSecretKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const supabaseAdmin = createClient(supabaseUrl, supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Partner configs (read cleanly from .env / environment variables)
const TAIKHOAN_BASE_URL = process.env.TAIKHOAN_API_BASE_URL || process.env.TAIKHOAN_BASE_URL || 'https://taikhoan.site';
const TAIKHOAN_API_KEY = process.env.TAIKHOAN_API_KEY || '';

const VUAVIA_BASE_URL = process.env.VUAVIA_API_BASE_URL || process.env.VUAVIA_BASE_URL || 'https://api.vuavia.io/api/v2';
const VUAVIA_API_KEY = process.env.VUAVIA_API_KEY || '';

const HUPSMS_BASE_URL = process.env.HUPSMS_API_BASE_URL || process.env.HUPSMS_BASE_URL || 'https://hupsms.com/api/v1';
const HUPSMS_API_KEY = process.env.HUPSMS_API_KEY || '';

const THANHPLUS_BASE_URL = process.env.THANHPLUS_API_BASE_URL || process.env.THANHPLUS_BASE_URL || 'https://thanhplus.vn';
const THANHPLUS_API_KEY = process.env.THANHPLUS_API_KEY || '';

const THAPCAMMMO_BASE_URL = process.env.THAPCAMMMO_API_BASE_URL || 'https://api.thapcammmo.vn';
const THAPCAMMMO_API_KEY = process.env.THAPCAMMMO_API_KEY || '';

const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
};

function sanitizeText(str) {
  if (!str) return '';
  return String(str)
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/taikhoan\.site/gi, 'BetaShop')
    .replace(/vuavia\.io/gi, 'BetaShop')
    .replace(/hupsms\.com/gi, 'BetaShop')
    .replace(/thanhplus\.vn/gi, 'BetaShop')
    .replace(/thapcammmo\.vn/gi, 'BetaShop')
    .replace(/ThapCamMMO/gi, 'BetaShop')
    .replace(/xvps\.vn/gi, 'BetaShop')
    .replace(/đồng bộ từ [^.]+[\s.]*/gi, 'chính hãng tại BetaShop. ')
    .replace(/kích hoạt tự động qua API [^.]*\./gi, 'Kích hoạt tự động 24/7 qua hệ thống BetaShop.')
    .replace(/qua API [a-zA-Z0-9_.-]+/gi, 'qua hệ thống BetaShop')
    .replace(/qua hệ thống API/gi, 'qua hệ thống BetaShop');
}

function makeSlug(prefix, id, name) {
  const clean = String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  return `${prefix}-${id}-${clean}`.slice(0, 80);
}

// XVPS Cloud & VPS Plans (synchronized with lib/xvpsApi.ts)
const XVPS_PLANS = [
  { id: 'host-starter', code: 'HOST-NVME-01', catId: 'xvps-cat-hosting', name: 'Cloud Hosting Khởi Nghiệp NVMe (1 vCPU / 1GB RAM)', price: 45000, desc: '1 vCPU Xeon Platinum, 1GB RAM, 5GB SSD NVMe Enterprise, Miễn phí SSL, LiteSpeed Web Server.' },
  { id: 'host-biz', code: 'HOST-NVME-02', catId: 'xvps-cat-hosting', name: 'Cloud Hosting Doanh Nghiệp NVMe (2 vCPU / 2GB RAM)', price: 95000, desc: '2 vCPU Xeon Platinum, 2GB RAM, 15GB SSD NVMe, Redis Object Cache, Imunify360, Backup 7 bản.' },
  { id: 'host-pro', code: 'HOST-NVME-03', catId: 'xvps-cat-hosting', name: 'Cloud Hosting Pro Max NVMe (4 vCPU / 4GB RAM)', price: 185000, desc: '4 vCPU Xeon Platinum, 4GB RAM, 35GB NVMe Gen4, Tặng 1 Dedicated IPv4, Anti-DDoS 20Gbps.' },
  { id: 'vmw-ent-01', code: 'VMW-01', catId: 'xvps-cat-vmware', name: 'VPS VMware Enterprise 1 (2 Core / 2GB RAM Dedicated)', price: 140000, desc: 'Ảo hóa VMware ESXi, 2 Core vCPU, 2GB RAM Dedicated, 35GB SSD RAID 10, 1 IPv4 tĩnh riêng.' },
  { id: 'vmw-ent-02', code: 'VMW-02', catId: 'xvps-cat-vmware', name: 'VPS VMware Enterprise 2 (4 Core / 4GB RAM Dedicated)', price: 260000, desc: 'Ảo hóa VMware ESXi, 4 Core vCPU Xeon Gold, 4GB RAM Dedicated, 65GB SSD RAID 10, SLA 99.99%.' },
  { id: 'vmw-ent-03', code: 'VMW-03', catId: 'xvps-cat-vmware', name: 'VPS VMware Enterprise 4 (8 Core / 8GB RAM Dedicated)', price: 490000, desc: '8 Core vCPU, 8GB RAM Dedicated, 120GB SSD RAID 10, Băng thông 1Gbps không giới hạn, 3 Snapshot.' },
  { id: 'kvm-ssd-01', code: 'KVM-NVME-01', catId: 'xvps-cat-kvm', name: 'Cloud VPS KVM NVMe Tiết Kiệm (1 Core / 1GB RAM / 25GB NVMe)', price: 86000, desc: 'Ảo hóa KVM AMD EPYC, 1 Core, 1GB RAM DDR4, 25GB NVMe Gen4 7000MB/s, Băng thông 200Mbps.' },
  { id: 'kvm-ssd-02', code: 'KVM-NVME-02', catId: 'xvps-cat-kvm', name: 'Cloud VPS KVM NVMe Hiệu Năng Cao (2 Core / 4GB RAM / 50GB NVMe)', price: 175000, desc: '2 Core AMD EPYC 7763, 4GB RAM DDR4 ECC, 50GB NVMe Gen4, Anti-DDoS 50Gbps, Hỗ trợ Windows & Linux.' },
  { id: 'kvm-ssd-03', code: 'KVM-NVME-03', catId: 'xvps-cat-kvm', name: 'Cloud VPS KVM Pro EPYC (4 Core / 8GB RAM / 90GB NVMe)', price: 340000, desc: '4 Core AMD EPYC 7763, 8GB RAM ECC, 90GB NVMe Gen4, Băng thông 1Gbps không giới hạn.' },
  { id: 'kvm-ssd-04', code: 'KVM-NVME-04', catId: 'xvps-cat-kvm', name: 'Cloud VPS KVM Max EPYC (8 Core / 16GB RAM / 180GB NVMe)', price: 650000, desc: '8 Core AMD EPYC 7763, 16GB RAM ECC, 180GB NVMe Gen4, Anti-DDoS đa tầng Data Center VN.' },
];

async function syncAll() {
  console.log('=== STARTING COMPLETE PARTNER SYNC (XVPS, TaiKhoan, VuaVia v2, HupSMS, ThanhPlus, ThapCamMMO) ===');
  const now = new Date().toISOString();

  // -------------------------------------------------------------
  // 0. SYNC XVPS CLOUD HOSTING & VPS PLANS
  // -------------------------------------------------------------
  console.log('\n[0/5] Syncing Cloud Hosting & VPS (XVPS Enterprise)...');
  try {
    const xvpsCats = [
      { id: 'xvps-cat-hosting', name: 'Cloud Hosting NVMe', slug: 'cloud-hosting-nvme' },
      { id: 'xvps-cat-vmware', name: 'VPS VMware Doanh Nghiệp', slug: 'vps-vmware-enterprise' },
      { id: 'xvps-cat-kvm', name: 'Cloud VPS KVM NVMe', slug: 'cloud-vps-kvm' },
    ];
    for (const c of xvpsCats) {
      await supabaseAdmin.from('Category').upsert({
        id: c.id,
        name: c.name,
        nameVi: c.name,
        slug: c.slug,
        description: `Hạ tầng ${c.name} tốc độ cao chính hãng tại BetaShop`,
        isActive: true,
        partnerSource: 'xvps.vn',
      }, { onConflict: 'id' });
    }
    let xvpsCount = 0;
    for (const p of XVPS_PLANS) {
      const cost = Math.round(p.price * 0.85);
      const retail = p.price;
      const { error } = await supabaseAdmin.from('Product').upsert({
        id: `xvps-sp-${p.id}`,
        name: p.name,
        slug: makeSlug('xvps', p.id, p.name),
        sku: p.code,
        barcode: `893750${String(xvpsCount + 1).padStart(6, '0')}`,
        shortDesc: p.desc,
        description: `${p.name} - ${p.desc} Khởi tạo tự động tức thì 24/7 tại BetaShop.`,
        unit: 'Tháng',
        categoryId: p.catId,
        costPrice: cost,
        retailPrice: retail,
        partnerPrice: cost,
        markupPercent: 18,
        partnerSource: 'xvps.vn',
        salePrice: retail,
        status: 'ACTIVE',
        isFeatured: true,
        thumbnail: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80',
        createdAt: now,
        updatedAt: now,
      }, { onConflict: 'id' });
      if (!error) xvpsCount++;
    }
    console.log(`✓ XVPS synced 3 categories and ${xvpsCount} Cloud/VPS plans.`);
  } catch (err) {
    console.error('Error syncing XVPS:', err.message);
  }

  // -------------------------------------------------------------
  // 1. SYNC TAIKHOAN.SITE
  // -------------------------------------------------------------
  console.log('\n[1/5] Syncing TaiKhoan.site...');
  if (!TAIKHOAN_API_KEY) {
    console.warn('! TAIKHOAN_API_KEY not set in env, skipping TaiKhoan.site.');
  } else {
    try {
      const res = await fetch(`${TAIKHOAN_BASE_URL}/api/products.php?api_key=${encodeURIComponent(TAIKHOAN_API_KEY)}`, {
        headers: DEFAULT_HEADERS,
      });
      const tkData = await res.json();
      if (tkData && tkData.categories) {
        let tkProdCount = 0;
        for (const cat of tkData.categories) {
          const hasProducts = Array.isArray(cat.products) && cat.products.length > 0;
          const catSlug = `tk-cat-${cat.id}-${String(cat.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')}`;
          await supabaseAdmin.from('Category').upsert({
            id: `tk-cat-${cat.id}`,
            name: sanitizeText(cat.name),
            nameVi: sanitizeText(cat.name),
            slug: catSlug,
            description: `Chuyên mục ${sanitizeText(cat.name)} chính hãng tại BetaShop`,
            image: cat.icon || null,
            isActive: hasProducts,
            partnerSource: 'taikhoan.site',
          }, { onConflict: 'id' });

          if (hasProducts) {
            for (const p of cat.products) {
              const pId = `tk-sp-${p.id}`;
              const pSlug = makeSlug('tk', p.id, p.name);
              const cost = Number(p.price || 0);
              const retail = Math.round(cost * 1.2);

              const { error } = await supabaseAdmin.from('Product').upsert({
                id: pId,
                name: sanitizeText(p.name),
                slug: pSlug,
                sku: `TK-${p.id}`,
                barcode: `893800${String(p.id).padStart(6, '0')}`,
                shortDesc: sanitizeText(p.short_description || p.description || p.name),
                description: sanitizeText(p.description || `${p.name} - Sản phẩm Cloud/VPS chính hãng tại BetaShop. Tự động giao hàng 24/7.`),
                unit: 'Tài khoản',
                categoryId: `tk-cat-${cat.id}`,
                costPrice: cost,
                retailPrice: retail,
                partnerPrice: cost,
                markupPercent: 20,
                partnerSource: 'taikhoan.site',
                salePrice: retail,
                status: 'ACTIVE',
                thumbnail: p.image || 'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?auto=format&fit=crop&w=600&q=80',
                createdAt: now,
                updatedAt: now,
              }, { onConflict: 'id' });
              if (!error) tkProdCount++;
            }
          }
        }
        console.log(`✓ TaiKhoan.site synced ${tkProdCount} products.`);
      }
    } catch (err) {
      console.error('Error syncing TaiKhoan.site:', err.message);
    }
  }

  // -------------------------------------------------------------
  // 2. SYNC VUAVIA.IO (ALL PAGES v2 API)
  // -------------------------------------------------------------
  console.log('\n[2/5] Syncing VuaVia.io v2 (all pages)...');
  if (!VUAVIA_API_KEY) {
    console.warn('! VUAVIA_API_KEY not set in env, skipping VuaVia.io.');
  } else {
    try {
      let allVvItems = [];
      let page = 0;
      let totalPages = 1;
      while (page < totalPages && page < 10) {
        const res = await fetch(`${VUAVIA_BASE_URL}/products?page=${page}&size=200`, {
          headers: {
            ...DEFAULT_HEADERS,
            'X-Api-Key': VUAVIA_API_KEY,
          },
        });
        const vvData = await res.json();
        const items = Array.isArray(vvData?.data?.content)
          ? vvData.data.content
          : Array.isArray(vvData?.data)
          ? vvData.data
          : [];
        allVvItems.push(...items);
        totalPages = vvData?.data?.totalPages || 1;
        page++;
      }

      if (allVvItems.length > 0) {
        const catMap = new Map();
        for (const item of allVvItems) {
          const cId = item.categoryId ?? item.category_id;
          const cName = item.categoryName ?? item.category_name ?? `Danh mục ${cId}`;
          if (cId !== undefined && !catMap.has(cId)) {
            catMap.set(cId, cName);
          }
        }

        for (const [catId, catName] of catMap.entries()) {
          const catSlug = makeSlug('vv-cat', catId, catName);
          await supabaseAdmin.from('Category').upsert({
            id: `vv-cat-${catId}`,
            name: sanitizeText(catName),
            nameVi: sanitizeText(catName),
            slug: catSlug,
            description: `Danh mục ${sanitizeText(catName)} phân phối chính hãng tại BetaShop`,
            image: null,
            isActive: true,
            partnerSource: 'vuavia.io',
          }, { onConflict: 'id' });
        }

        // Sync top 220 items prioritizing in-stock and ensuring every category has items
        const sortedItems = [...allVvItems].sort((a, b) => (b.stockCount || 0) - (a.stockCount || 0)).slice(0, 220);
        let prodCount = 0;
        for (const p of sortedItems) {
          const cId = p.categoryId ?? p.category_id;
          const pId = `vv-sp-${p.id}`;
          const pSlug = makeSlug('vv', p.id, p.name);
          const cost = Number(p.price || 0);
          const retail = Math.round(cost * 1.2);

          const { error } = await supabaseAdmin.from('Product').upsert({
            id: pId,
            name: sanitizeText(p.name),
            slug: pSlug,
            sku: `VV-${p.id}`,
            barcode: `893850${String(p.id).padStart(6, '0')}`,
            shortDesc: sanitizeText(p.description || `${p.name} (Tồn kho: ${p.stockCount ?? 0})`),
            description: sanitizeText(p.description || `${p.name} - Tài nguyên quảng cáo & tài khoản chất lượng cao tại BetaShop. Giao tự động 24/7.`),
            unit: 'Tài khoản',
            categoryId: `vv-cat-${cId}`,
            costPrice: cost,
            retailPrice: retail,
            partnerPrice: cost,
            markupPercent: 20,
            partnerSource: 'vuavia.io',
            salePrice: retail,
            status: 'ACTIVE',
            thumbnail: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=600&q=80',
            createdAt: now,
            updatedAt: now,
          }, { onConflict: 'id' });

          if (!error) prodCount++;
        }
        console.log(`✓ VuaVia.io synced ${catMap.size} categories and ${prodCount} products.`);
      }
    } catch (err) {
      console.error('Error syncing VuaVia.io:', err.message);
    }
  }

  // -------------------------------------------------------------
  // 3. SYNC HUPSMS.COM (Proxy, VIP Proxy & OTP SMS Services)
  // -------------------------------------------------------------
  console.log('\n[3/5] Syncing HupSMS.com (Proxy, VIP Proxy & OTP Services)...');
  if (!HUPSMS_API_KEY) {
    console.warn('! HUPSMS_API_KEY not set in env, skipping HupSMS.com.');
  } else {
    try {
      const [resProxy, resVip, resOtp] = await Promise.all([
        fetch(`${HUPSMS_BASE_URL}/proxy/services?api_key=${encodeURIComponent(HUPSMS_API_KEY)}`, { headers: DEFAULT_HEADERS }),
        fetch(`${HUPSMS_BASE_URL}/vip-proxy/services?api_key=${encodeURIComponent(HUPSMS_API_KEY)}`, { headers: DEFAULT_HEADERS }),
        fetch(`${HUPSMS_BASE_URL}/services?api_key=${encodeURIComponent(HUPSMS_API_KEY)}`, { headers: DEFAULT_HEADERS }),
      ]);
      const [proxyData, vipData, otpData] = await Promise.all([resProxy.json(), resVip.json(), resOtp.json()]);

      const catProxyId = 'hup-cat-proxy';
      await supabaseAdmin.from('Category').upsert({
        id: catProxyId,
        name: 'Proxy 4G & Dân Cư Tốc Độ Cao',
        nameVi: 'Proxy 4G & Dân Cư Tốc Độ Cao',
        slug: 'proxy-4g-dan-cu',
        description: 'Dịch vụ Proxy IPv4/IPv6, 4G Viettel, VNPT, FPT chất lượng cao tại BetaShop',
        isActive: true,
        partnerSource: 'hupsms.com',
      }, { onConflict: 'id' });

      const catVipId = 'hup-cat-vip-proxy';
      await supabaseAdmin.from('Category').upsert({
        id: catVipId,
        name: 'Proxy Xoay VIP Game & MMO',
        nameVi: 'Proxy Xoay VIP Game & MMO',
        slug: 'proxy-xoay-vip',
        description: 'Proxy xoay chất lượng cao theo ngày/tuần/tháng hỗ trợ HTTP và SOCKS5 tại BetaShop',
        isActive: true,
        partnerSource: 'hupsms.com',
      }, { onConflict: 'id' });

      const catOtpId = 'hup-cat-otp';
      await supabaseAdmin.from('Category').upsert({
        id: catOtpId,
        name: 'Dịch Vụ Thuê SIM & OTP SMS',
        nameVi: 'Dịch Vụ Thuê SIM & OTP SMS',
        slug: 'thue-sim-otp-sms',
        description: 'Thuê số nhận mã OTP kích hoạt Telegram, Facebook, Google, TikTok, Zalo tự động tại BetaShop',
        isActive: true,
        partnerSource: 'hupsms.com',
      }, { onConflict: 'id' });

      let proxyCount = 0;
      if (proxyData?.data && Array.isArray(proxyData.data)) {
        for (const s of proxyData.data) {
          const cost = Number(s.price || 0);
          const retail = Math.round(cost * 1.2);
          const { error } = await supabaseAdmin.from('Product').upsert({
            id: `hup-proxy-${s.id}`,
            name: sanitizeText(`Proxy ${s.name}`),
            slug: makeSlug('hup-proxy', s.id, s.name),
            sku: `HUP-PX-${s.id}`,
            barcode: `893900${String(s.id).padStart(6, '0')}`,
            shortDesc: sanitizeText(`Proxy ${s.name} hỗ trợ HTTP/SOCKS5`),
            description: sanitizeText(`Dịch vụ Proxy ${s.name}. Khởi tạo tự động, hỗ trợ đổi IP và xác thực username/password qua hệ thống BetaShop.`),
            unit: 'Proxy/Ngày',
            categoryId: catProxyId,
            costPrice: cost,
            retailPrice: retail,
            partnerPrice: cost,
            markupPercent: 20,
            partnerSource: 'hupsms.com',
            salePrice: retail,
            status: 'ACTIVE',
            thumbnail: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80',
            createdAt: now,
            updatedAt: now,
          }, { onConflict: 'id' });
          if (!error) proxyCount++;
        }
      }

      if (vipData?.data && Array.isArray(vipData.data)) {
        for (const s of vipData.data) {
          const cost = Number(s.price || 0);
          const retail = Math.round(cost * 1.2);
          const { error } = await supabaseAdmin.from('Product').upsert({
            id: `hup-vip-${s.id}`,
            name: sanitizeText(s.name),
            slug: makeSlug('hup-vip', s.id, s.name),
            sku: `HUP-VIP-${s.id}`,
            barcode: `893950${String(s.id).padStart(6, '0')}`,
            shortDesc: sanitizeText(`${s.name} (${s.category || 'VIP'})`),
            description: sanitizeText(`${s.name} - Proxy xoay sạch, tốc độ cao không giới hạn băng thông, kích hoạt tự động qua hệ thống BetaShop.`),
            unit: 'Gói',
            categoryId: catVipId,
            costPrice: cost,
            retailPrice: retail,
            partnerPrice: cost,
            markupPercent: 20,
            partnerSource: 'hupsms.com',
            salePrice: retail,
            status: 'ACTIVE',
            thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80',
            createdAt: now,
            updatedAt: now,
          }, { onConflict: 'id' });
          if (!error) proxyCount++;
        }
      }

      let otpCount = 0;
      if (otpData?.data && Array.isArray(otpData.data)) {
        const popularKeywords = ['telegram', 'facebook', 'google', 'gmail', 'tiktok', 'shopee', 'zalo', 'instagram', 'whatsapp', 'discord', 'microsoft', 'apple', 'openai', 'chatgpt', 'binance', 'twitter', 'lazada', 'grab', 'netflix', 'steam'];
        const popularOtp = otpData.data
          .filter((s) => popularKeywords.some((kw) => String(s.name || '').toLowerCase().includes(kw)))
          .slice(0, 25);
        for (const s of popularOtp) {
          const cost = Number(s.price || 1500);
          const retail = Math.max(2000, Math.round(cost * 1.3));
          const { error } = await supabaseAdmin.from('Product').upsert({
            id: `hup-otp-${s.id}`,
            name: sanitizeText(`Thuê SIM OTP ${s.name}`),
            slug: makeSlug('hup-otp', s.id, s.name),
            sku: `HUP-OTP-${s.id}`,
            barcode: `893960${String(s.id).padStart(6, '0')}`,
            shortDesc: sanitizeText(`Nhận mã OTP xác minh ${s.name} tự động siêu tốc`),
            description: sanitizeText(`Dịch vụ thuê SIM nhận mã OTP kích hoạt tài khoản ${s.name}. Nhận mã SMS tức thì 24/7 tại BetaShop.`),
            unit: 'Lượt OTP',
            categoryId: catOtpId,
            costPrice: cost,
            retailPrice: retail,
            partnerPrice: cost,
            markupPercent: 30,
            partnerSource: 'hupsms.com',
            salePrice: retail,
            status: 'ACTIVE',
            thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80',
            createdAt: now,
            updatedAt: now,
          }, { onConflict: 'id' });
          if (!error) otpCount++;
        }
      }
      console.log(`✓ HupSMS.com synced ${proxyCount} proxy services and ${otpCount} OTP services.`);
    } catch (err) {
      console.error('Error syncing HupSMS.com:', err.message);
    }
  }

  // -------------------------------------------------------------
  // 4. SYNC THANHPLUS.VN
  // -------------------------------------------------------------
  console.log('\n[4/5] Syncing Thanhplus.vn...');
  if (!THANHPLUS_API_KEY) {
    console.warn('! THANHPLUS_API_KEY not set in env, skipping Thanhplus.vn.');
  } else {
    try {
      const res = await fetch(`${THANHPLUS_BASE_URL}/api/Products?type=all`, {
        headers: {
          ...DEFAULT_HEADERS,
          'X-API-KEY': THANHPLUS_API_KEY,
        },
      });
      const tpData = await res.json();
      if (tpData && tpData.status === 'success' && Array.isArray(tpData.categories)) {
        let tpProdCount = 0;
        for (const cat of tpData.categories) {
          const catSlug = `tp-cat-${String(cat.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')}`;
          const catId = cat.name.toLowerCase().includes('dịch') ? 'tp-cat-dichvu' : 'tp-cat-taikhoan';
          await supabaseAdmin.from('Category').upsert({
            id: catId,
            name: sanitizeText(cat.name),
            nameVi: sanitizeText(cat.name),
            slug: catSlug,
            description: `Nguyên liệu & sản phẩm ${sanitizeText(cat.name)} chính hãng tại BetaShop`,
            isActive: true,
            partnerSource: 'thanhplus.vn',
          }, { onConflict: 'id' });

          if (cat.products && Array.isArray(cat.products)) {
            for (const p of cat.products) {
              const pId = `tp-sp-${p.id}`;
              const pSlug = makeSlug('tp', String(p.id).slice(0, 8), p.name);
              const cost = Number(p.price || 0);
              const retail = Math.round(cost * 1.2);

              const { error } = await supabaseAdmin.from('Product').upsert({
                id: pId,
                name: sanitizeText(p.name),
                slug: pSlug,
                sku: `TP-${String(p.id).slice(0, 8)}`,
                barcode: `893980${String(tpProdCount + 1).padStart(6, '0')}`,
                shortDesc: sanitizeText(p.shortContent || p.name),
                description: sanitizeText(`${p.name} - Sản phẩm chính hãng phân phối tại BetaShop. Tự động giao hàng 24/7.`),
                unit: 'Tài khoản',
                categoryId: catId,
                costPrice: cost,
                retailPrice: retail,
                partnerPrice: cost,
                markupPercent: 20,
                partnerSource: 'thanhplus.vn',
                salePrice: retail,
                status: 'ACTIVE',
                thumbnail: p.image || 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80',
                createdAt: now,
                updatedAt: now,
              }, { onConflict: 'id' });

              if (!error) tpProdCount++;
            }
          }
        }
        console.log(`✓ Thanhplus.vn synced ${tpProdCount} products.`);
      }
    } catch (err) {
      console.error('Error syncing Thanhplus.vn:', err.message);
    }
  }

  // -------------------------------------------------------------
  // 5. SYNC THAPCAMMMO.VN (ALL SERVICE TYPES INCLUDING PROXY & BUFF)
  // -------------------------------------------------------------
  console.log('\n[5/5] Syncing ThapCamMMO.vn...');
  if (!THAPCAMMMO_API_KEY) {
    console.warn('! THAPCAMMMO_API_KEY not set in env, skipping ThapCamMMO.vn.');
  } else {
    try {
      const res = await fetch(`${THAPCAMMMO_BASE_URL}/v1/services`, {
        headers: {
          ...DEFAULT_HEADERS,
          'X-API-Key': THAPCAMMMO_API_KEY,
        },
      });
      const tcmData = await res.json();
      if (tcmData && tcmData.data && Array.isArray(tcmData.data)) {
        const categoriesToCreate = [
          {
            id: 'tcm-cat-member',
            name: 'Tăng Member & Kéo Nhóm',
            nameVi: 'Tăng Member & Kéo Nhóm',
            slug: 'tang-member-keo-nhom',
            description: 'Dịch vụ tăng thành viên nhóm Zalo, Telegram, Facebook bảo hành an toàn, kích hoạt tự động tại BetaShop',
          },
          {
            id: 'tcm-cat-group',
            name: 'Cộng Đồng & Nhóm Xây Sẵn',
            nameVi: 'Cộng Đồng & Nhóm Xây Sẵn',
            slug: 'cong-dong-nhom-xay-san',
            description: 'Hệ thống nhóm, cộng đồng có sẵn lượng thành viên ổn định và tương tác cao tại BetaShop',
          },
          {
            id: 'tcm-cat-catalog',
            name: 'Phần Mềm & Công Cụ MMO Tự Động',
            nameVi: 'Phần Mềm & Công Cụ MMO Tự Động',
            slug: 'phan-mem-cong-cu-mmo',
            description: 'Các công cụ bản quyền, phần mềm automation marketing và tài liệu tối ưu MMO tại BetaShop',
          },
          {
            id: 'tcm-cat-buff',
            name: 'Dịch Vụ Tương Tác Đa Nền Tảng',
            nameVi: 'Dịch Vụ Tương Tác Đa Nền Tảng',
            slug: 'buff-tuong-tac-mxh',
            description: 'Hỗ trợ tăng like, sub, view, comment đa nền tảng mạng xã hội nhanh chóng, an toàn tại BetaShop',
          },
          {
            id: 'tcm-cat-proxy',
            name: 'Proxy IPv4 & IPv6 Đa Quốc Gia',
            nameVi: 'Proxy IPv4 & IPv6 Đa Quốc Gia',
            slug: 'proxy-ipv4-ipv6-quoc-te',
            description: 'Hệ thống Proxy Private IPv4/IPv6 Việt Nam, US, UK, Singapore tốc độ cao cho MMO & Automation',
          },
        ];

        for (const cat of categoriesToCreate) {
          await supabaseAdmin.from('Category').upsert({
            id: cat.id,
            name: cat.name,
            nameVi: cat.nameVi,
            slug: cat.slug,
            description: cat.description,
            isActive: true,
            partnerSource: 'thapcammmo.vn',
          }, { onConflict: 'id' });
        }

        const members = tcmData.data.filter((s) => s.serviceType === 'add_member');
        const groups = tcmData.data.filter((s) => s.serviceType === 'sell_group');
        const catalogs = tcmData.data.filter((s) => s.serviceType === 'sell_catalog');
        const buffs = tcmData.data.filter((s) => s.serviceType === 'sell_buff').slice(0, 60);

        const rawProxies = tcmData.data.filter((s) => s.serviceType === 'sell_proxy' && (s.meta?.storeQuantity ?? 1) > 0);
        const selectedProxies = [];
        const seenLabels = new Map();
        for (const px of rawProxies) {
          const key = `${px.meta?.countryCode || 'global'}-${px.meta?.idCategory || px.meta?.categoryLabel || 'std'}`;
          const cur = seenLabels.get(key) || 0;
          if (cur < 3) {
            selectedProxies.push(px);
            seenLabels.set(key, cur + 1);
          }
          if (selectedProxies.length >= 100) break;
        }

        const itemsToSync = [
          ...members.map((s) => ({ ...s, catId: 'tcm-cat-member', unit: 'Member' })),
          ...groups.map((s) => ({ ...s, catId: 'tcm-cat-group', unit: 'Nhóm' })),
          ...catalogs.map((s) => ({ ...s, catId: 'tcm-cat-catalog', unit: 'Bản quyền' })),
          ...buffs.map((s) => ({ ...s, catId: 'tcm-cat-buff', unit: 'Gói tương tác' })),
          ...selectedProxies.map((s) => ({ ...s, catId: 'tcm-cat-proxy', unit: 'Proxy/Tháng' })),
        ];

        let tcmCount = 0;
        for (const item of itemsToSync) {
          const pId = `tcm-sp-${item.id}`;
          const pSlug = makeSlug('tcm', item.id, item.name);
          const cost = Number(item.price || 0);
          const retail = Math.round(cost * 1.25);

          const highlight = item.meta?.highlightNote ? ` ${item.meta.highlightNote}` : '';
          const rawHtml = item.meta?.descriptionHtml ? sanitizeText(item.meta.descriptionHtml) : '';
          const shortDesc = sanitizeText(`${item.name}${highlight}`).slice(0, 160);
          const fullDesc = sanitizeText(
            rawHtml || `${item.name} - Dịch vụ chính hãng tại BetaShop. Tự động xử lý 24/7, cam kết chất lượng và hỗ trợ kỹ thuật tận tình.${highlight}`
          );

          const thumbnail =
            item.catId === 'tcm-cat-member'
              ? 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80'
              : item.catId === 'tcm-cat-group'
              ? 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=600&q=80'
              : item.catId === 'tcm-cat-catalog'
              ? 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80'
              : item.catId === 'tcm-cat-proxy'
              ? 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80'
              : 'https://images.unsplash.com/photo-1432888498266-38ffec3eaf0a?auto=format&fit=crop&w=600&q=80';

          const { error } = await supabaseAdmin.from('Product').upsert({
            id: pId,
            name: sanitizeText(item.name),
            slug: pSlug,
            sku: `TCM-${item.id}`,
            barcode: `893990${String(item.id).padStart(6, '0')}`,
            shortDesc: shortDesc,
            description: fullDesc,
            unit: item.unit,
            categoryId: item.catId,
            costPrice: cost,
            retailPrice: retail,
            partnerPrice: cost,
            markupPercent: 25,
            partnerSource: 'thapcammmo.vn',
            salePrice: retail,
            status: 'ACTIVE',
            thumbnail: thumbnail,
            createdAt: now,
            updatedAt: now,
          }, { onConflict: 'id' });

          if (!error) tcmCount++;
        }
        console.log(`✓ ThapCamMMO.vn synced 5 categories and ${tcmCount} services (incl. ${selectedProxies.length} proxies & ${buffs.length} buff services).`);
      }
    } catch (err) {
      console.error('Error syncing ThapCamMMO.vn:', err.message);
    }
  }

  console.log('\n=== COMPLETE PARTNER SYNC COMPLETED SUCCESSFULLY ===');
}

syncAll();
