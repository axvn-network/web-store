/**
 * Scientific Product Taxonomy Classifier for BetaShop Digital Platform
 * Maps every product deterministically to:
 * - Parent Category (Danh mục cha - 5 nhóm chuẩn)
 * - SubCategory (Hạng mục con)
 * - Platform (Nền tảng: Meta/Facebook, TikTok, Telegram, AWS, DigitalOcean, Proxy 4G, Microsoft...)
 * - ModelType (Kiểu mẫu: VPS, Proxy Xoay, Proxy Tĩnh, Via/BM, Clone, SIM OTP, Buff Tương Tác, Key/Source...)
 * - DeliveryType (Phương thức bàn giao)
 * - Clean Brand
 */

function normalizeStr(s) {
  return String(s || '').toLowerCase();
}

function classifyProduct(input) {
  const title = input.title || input.name || '';
  const u = normalizeStr(title);
  const catSlug = normalizeStr(input.categorySlug);
  const catName = input.category || input.categoryName || '';
  const parentSlug = normalizeStr(input.parentCategorySlug) || 'cloud-vps';
  const parentName = input.parentCategoryName || 'Cloud Server & VPS Quốc Tế';
  const source = normalizeStr(input.partnerSource || 'local');

  let platform = 'Đa nền tảng (Multi-Platform)';
  let platformSlug = 'multi-platform';
  let modelType = 'Dịch vụ số tự động';
  let modelTypeSlug = 'digital-service';
  let brand = input.brand || 'BetaShop Digital';

  // 1. CLOUD VPS & HOSTING
  if (parentSlug === 'cloud-vps') {
    if (u.includes('digitalocean') || u.includes('digital ocean') || catSlug.includes('digitalocean')) {
      platform = 'DigitalOcean';
      platformSlug = 'digitalocean';
      brand = 'DigitalOcean';
      modelType = 'Cloud Droplet / VPS Quốc Tế';
      modelTypeSlug = 'cloud-vps';
    } else if (u.includes('aws') || u.includes('amazon') || u.includes('lightsail') || u.includes('ec2') || catSlug.includes('aws')) {
      platform = 'AWS Cloud';
      platformSlug = 'aws-cloud';
      brand = 'AWS Cloud';
      modelType = 'Cloud Server Doanh Nghiệp';
      modelTypeSlug = 'cloud-vps';
    } else if (u.includes('vultr') || catSlug.includes('vultr')) {
      platform = 'Vultr';
      platformSlug = 'vultr';
      brand = 'Vultr';
      modelType = 'VPS High Frequency NVMe';
      modelTypeSlug = 'cloud-vps';
    } else if (u.includes('linode') || u.includes('akamai') || catSlug.includes('linode')) {
      platform = 'Linode / Akamai';
      platformSlug = 'linode';
      brand = 'Linode';
      modelType = 'Cloud Compute NVMe';
      modelTypeSlug = 'cloud-vps';
    } else if (u.includes('kamatera') || catSlug.includes('kamatera')) {
      platform = 'Kamatera';
      platformSlug = 'kamatera';
      brand = 'Kamatera';
      modelType = 'Cloud Server Doanh Nghiệp';
      modelTypeSlug = 'cloud-vps';
    } else if (u.includes('hosting') || catSlug.includes('hosting')) {
      platform = 'Cloud Hosting NVMe';
      platformSlug = 'cloud-hosting';
      brand = 'Cloud KVM';
      modelType = 'Cloud Hosting NVMe';
      modelTypeSlug = 'cloud-hosting';
    } else if (u.includes('vmware') || catSlug.includes('vmware')) {
      platform = 'VMware Enterprise';
      platformSlug = 'vmware';
      brand = 'VMware Cloud';
      modelType = 'VPS VMware Doanh Nghiệp';
      modelTypeSlug = 'cloud-vps';
    } else {
      platform = 'KVM / NVMe Cloud';
      platformSlug = 'kvm-nvme';
      brand = 'Cloud KVM';
      modelType = u.includes('dùng thử') || u.includes('dev') || catSlug.includes('dev')
        ? 'VPS Dev / Dùng Thử'
        : 'Máy chủ ảo (Cloud VPS)';
      modelTypeSlug = 'cloud-vps';
    }
  }
  // 2. PROXY & MẠNG TỐC ĐỘ CAO
  else if (parentSlug === 'proxy-ip') {
    if (u.includes('4g') || u.includes('5g') || u.includes('viettel') || u.includes('vnpt') || u.includes('mobifone') || u.includes('fpt')) {
      platform = 'Proxy 4G/5G ISP VN';
      platformSlug = 'proxy-4g-isp';
      brand = 'Proxy 4G VN';
    } else if (u.includes('dân cư') || u.includes('dan cu') || u.includes('residential')) {
      platform = 'Proxy Dân Cư (Residential)';
      platformSlug = 'proxy-residential';
      brand = 'Residential Proxy';
    } else if (u.includes('ipv6')) {
      platform = 'Proxy IPv6 Đa Quốc Gia';
      platformSlug = 'proxy-ipv6';
      brand = 'Proxy Network';
    } else {
      platform = 'Proxy IPv4 / Datacenter';
      platformSlug = 'proxy-ipv4';
      brand = 'Proxy Network';
    }

    if (u.includes('xoay') || u.includes('rotating') || u.includes('phút') || catSlug.includes('xoay')) {
      modelType = 'Proxy Xoay (Rotating IP)';
      modelTypeSlug = 'proxy-rotating';
    } else {
      modelType = 'Proxy Tĩnh (Static / Private)';
      modelTypeSlug = 'proxy-static';
    }
  }
  // 3. NGUYÊN LIỆU & TÀI KHOẢN QUẢNG CÁO
  else if (parentSlug === 'tai-khoan-quang-cao') {
    if (u.includes('tiktok') || catSlug.includes('tiktok')) {
      platform = 'TikTok';
      platformSlug = 'tiktok';
      brand = 'TikTok Ads';
      modelType = u.includes('ads') || u.includes('bc') ? 'Tài khoản TikTok Ads / BC' : 'Tài khoản TikTok & Kênh Viral';
      modelTypeSlug = 'tiktok-account';
    } else if (u.includes('instagram') || u.includes('ig ') || catSlug.includes('instagram')) {
      platform = 'Instagram';
      platformSlug = 'instagram';
      brand = 'Instagram';
      modelType = u.includes('clone') || u.includes('2fa') ? 'Clone Instagram 2FA' : 'Tài khoản Instagram Cổ';
      modelTypeSlug = 'instagram-account';
    } else if (u.includes('twitter') || u.includes(' x ') || catSlug.includes('twitter')) {
      platform = 'X (Twitter)';
      platformSlug = 'twitter-x';
      brand = 'X (Twitter)';
      modelType = 'Tài khoản X (Twitter) Cổ';
      modelTypeSlug = 'social-account';
    } else {
      platform = 'Meta / Facebook';
      platformSlug = 'meta-facebook';
      brand = 'Meta Ads';
      if (u.includes('bm') || u.includes('business manager') || catSlug.includes('business-manager')) {
        modelType = 'Business Manager (BM)';
        modelTypeSlug = 'bm-ads';
      } else if (u.includes('page') || u.includes('fanpage') || u.includes('live') || catSlug.includes('fanpage') || catSlug.includes('live')) {
        modelType = 'Fanpage & Kênh Livestream';
        modelTypeSlug = 'fanpage-live';
      } else if (u.includes('clone') || catSlug.includes('clone')) {
        modelType = 'Tài khoản Clone Nuôi Sẵn';
        modelTypeSlug = 'clone-seeding';
      } else {
        modelType = 'Tài khoản Via & XMDT Kháng';
        modelTypeSlug = 'via-xmdt';
      }
    }
  }
  // 4. DỊCH VỤ TĂNG TƯƠNG TÁC & MMO
  else if (parentSlug === 'dich-vu-mmo') {
    if (u.includes('otp') || u.includes('sim') || catSlug.includes('otp')) {
      platform = u.includes('telegram') ? 'Telegram' : u.includes('tiktok') ? 'TikTok' : u.includes('facebook') ? 'Meta / Facebook' : u.includes('google') || u.includes('gmail') ? 'Google / Gmail' : 'SIM OTP Đa Nền Tảng';
      platformSlug = u.includes('telegram') ? 'telegram' : u.includes('tiktok') ? 'tiktok' : 'sim-otp';
      brand = 'OTP Gateway';
      modelType = 'Thuê SIM & Nhận Mã OTP SMS';
      modelTypeSlug = 'sim-otp';
    } else if (u.includes('zalo')) {
      platform = 'Zalo';
      platformSlug = 'zalo';
      brand = 'Zalo Community';
      modelType = 'Cộng đồng & Nhóm Zalo';
      modelTypeSlug = 'community-group';
    } else if (u.includes('telegram') || u.includes('kéo mem') || u.includes('member') || u.includes('vip ') || catSlug.includes('member') || catSlug.includes('group')) {
      platform = 'Telegram';
      platformSlug = 'telegram';
      brand = 'Telegram';
      modelType = u.includes('nhóm') || u.includes('group') ? 'Nhóm & Cộng đồng Telegram' : 'Tăng Member & Kéo Nhóm';
      modelTypeSlug = 'telegram-growth';
    } else if (u.includes('tiktok')) {
      platform = 'TikTok';
      platformSlug = 'tiktok';
      brand = 'TikTok Growth';
      modelType = 'Buff Tương Tác & View TikTok';
      modelTypeSlug = 'buff-engagement';
    } else if (u.includes('youtube')) {
      platform = 'YouTube';
      platformSlug = 'youtube';
      brand = 'YouTube Growth';
      modelType = 'Buff Sub, View & Watchtime YouTube';
      modelTypeSlug = 'buff-engagement';
    } else if (u.includes('instagram')) {
      platform = 'Instagram';
      platformSlug = 'instagram';
      brand = 'Instagram Growth';
      modelType = 'Buff Follow & Like Instagram';
      modelTypeSlug = 'buff-engagement';
    } else {
      platform = 'Đa nền tảng MXH';
      platformSlug = 'social-multi';
      brand = 'Social Growth';
      modelType = 'Dịch vụ Tăng Tương Tác MXH';
      modelTypeSlug = 'buff-engagement';
    }
  }
  // 5. TÀI KHOẢN & PHẦN MỀM BẢN QUYỀN
  else if (parentSlug === 'phan-mem-ban-quyen') {
    if (u.includes('microsoft') || u.includes('office') || u.includes('outlook') || u.includes('hotmail') || catSlug.includes('outlook') || catSlug.includes('office')) {
      platform = 'Microsoft / Office & Mail';
      platformSlug = 'microsoft';
      brand = 'Microsoft';
      const isMail = u.includes('mail');
      modelType = isMail ? 'Tài khoản Outlook & Hotmail' : 'Key & Slot Microsoft 365';
      modelTypeSlug = isMail ? 'email-account' : 'microsoft-365';
    } else if (u.includes('canva') || u.includes('adobe') || u.includes('capcut') || u.includes('quizlet') || u.includes('gpt') || u.includes('claude') || u.includes('ai')) {
      platform = 'SaaS, AI & Thiết Kế';
      platformSlug = 'ai-saas';
      brand = u.includes('canva') ? 'Canva Pro' : u.includes('quizlet') ? 'Quizlet Plus' : 'AI & SaaS Suite';
      modelType = 'Tài khoản & Nâng Cấp Bản Quyền';
      modelTypeSlug = 'license-account';
    } else if (u.includes('tiktok') || u.includes('fbtool') || u.includes('source') || u.includes('tool') || u.includes('auto') || catSlug.includes('phan-mem-cong-cu')) {
      const isTikTokTool = u.includes('tiktok');
      platform = isTikTokTool ? 'TikTok Automation' : 'MMO Automation Tools';
      platformSlug = isTikTokTool ? 'tiktok-tools' : 'mmo-tools';
      brand = 'MMO Tools & Source';
      modelType = 'Phần Mềm, Source Code & Tool Auto';
      modelTypeSlug = 'software-tool';
    } else if (u.includes('liên quân') || u.includes('game')) {
      platform = 'Game & Giải Trí Số';
      platformSlug = 'gaming-digital';
      brand = 'Digital Entertainment';
      modelType = 'Vật Phẩm & Gói Dịch Vụ Game';
      modelTypeSlug = 'digital-service';
    } else {
      platform = 'Phần Mềm & Tiện Ích Số';
      platformSlug = 'digital-utilities';
      brand = 'Digital Suite';
      modelType = 'Tài Khoản & Dịch Vụ Số';
      modelTypeSlug = 'license-account';
    }
  }

  let deliveryType = 'Giao Tự Động Qua API 24/7';
  if (source === 'local' || parentSlug === 'cloud-vps') {
    deliveryType = modelTypeSlug === 'cloud-vps' || modelTypeSlug === 'cloud-hosting'
      ? 'Khởi Tạo Hạ Tầng Cloud (30s)'
      : 'Kho Key / Tài Khoản Tức Thì';
  } else if (modelTypeSlug === 'buff-engagement' || modelTypeSlug === 'telegram-growth') {
    deliveryType = 'Chạy Đơn Tự Động Theo Link/ID';
  } else if (modelTypeSlug === 'sim-otp') {
    deliveryType = 'Nhận Mã OTP Realtime API';
  }

  return {
    parentCategorySlug: parentSlug,
    parentCategoryName: parentName,
    subCategory: catName,
    subCategorySlug: catSlug,
    platform,
    platformSlug,
    modelType,
    modelTypeSlug,
    deliveryType,
    brand,
  };
}

module.exports = { classifyProduct };
