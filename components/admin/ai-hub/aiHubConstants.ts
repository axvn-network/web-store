export type AIHubTabId =
  | 'marketplace'
  | 'logs'
  | 'chat'
  | 'apps'
  | 'models'
  | 'connect'
  | 'docs'
  | 'image'
  | 'video'
  | 'templates'
  | 'tts'
  | 'skills'
  | 'keys'
  | 'affiliate';

export const EXTERNAL_PROVIDER_PRESETS = [
  {
    type: 'revidapi' as const,
    name: 'RevidAPI Gateway',
    baseUrl: 'https://revidapi.com/v1',
    mcpUrl: 'https://mcp.revidapi.com/mcp',
    desc: 'Hỗ trợ Chat LLM (Claude/GPT/Gemini/Grok/DeepSeek), Ảnh, Video, TTS & 13 MCP Tools',
  },
  {
    type: 'openrouter' as const,
    name: 'OpenRouter Multi-Model',
    baseUrl: 'https://openrouter.ai/api/v1',
    mcpUrl: '',
    desc: 'Cổng tổng hợp 200+ model AI quốc tế theo chuẩn OpenAI-compatible',
  },
  {
    type: 'openai' as const,
    name: 'OpenAI Official API',
    baseUrl: 'https://api.openai.com/v1',
    mcpUrl: '',
    desc: 'API chính thức từ OpenAI (GPT, GPT Image, TTS, Whisper)',
  },
  {
    type: 'gemini' as const,
    name: 'Google Gemini (OpenAI Compat)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    mcpUrl: '',
    desc: 'Gemini 2.5/3.x Flash & Pro sử dụng API Key từ Google AI Studio',
  },
  {
    type: 'anthropic' as const,
    name: 'Anthropic / Proxy Compatible',
    baseUrl: 'https://api.anthropic.com/v1',
    mcpUrl: '',
    desc: 'Cổng Claude API hoặc OpenAI-compatible proxy riêng',
  },
  {
    type: 'custom' as const,
    name: 'Nguồn API / Credit Bên Thứ 3 Tùy Chỉnh',
    baseUrl: 'https://your-ai-provider.com/v1',
    mcpUrl: '',
    desc: 'Nhập bất kỳ Base URL chuẩn /v1 và API Key từ nhà cung cấp credit AI khác',
  },
];

export const MCP_TOOLS_CATALOG = [
  { name: 'chat', desc: 'Hỏi một model AI bất kỳ (Claude, GPT, Gemini, DeepSeek...)', sampleArgs: { model: 'gpt-6.2-mini', prompt: 'Tóm tắt 3 lợi thế Cloud VPS NVMe' } },
  { name: 'tao_anh', desc: 'Tạo ảnh từ câu mô tả hoặc ảnh tham chiếu', sampleArgs: { model: 'kling-3.0-omni-image', prompt: 'Banner quảng cáo Cloud VPS công nghệ cao 3D', aspect_ratio: '16:9' } },
  { name: 'tao_video', desc: 'Tạo video từ chữ hoặc từ ảnh (Kling, Grok, Veo...)', sampleArgs: { model: 'kling-3.0-video', prompt: 'Giới thiệu trung tâm dữ liệu server tương lai', aspect_ratio: '16:9' } },
  { name: 'trang_thai_job', desc: 'Kiểm tra job ảnh/video đã hoàn thành chưa và lấy URL kết quả', sampleArgs: { job_id: 'job_example_123' } },
  { name: 'tai_video', desc: 'Tải video TikTok, Douyin, Instagram không logo', sampleArgs: { url: 'https://www.tiktok.com/@tiktok/video/7106594312292453675' } },
  { name: 'tim_mang_xa_hoi', desc: 'Tìm video theo từ khoá trên mạng xã hội', sampleArgs: { keyword: 'cloud vps mmo', platform: 'tiktok' } },
  { name: 'thong_tin_kenh', desc: 'Lấy thông tin kênh: lượt theo dõi, lượt thích, mô tả', sampleArgs: { username: 'tiktok', platform: 'tiktok' } },
  { name: 'bai_cua_kenh', desc: 'Danh sách bài đăng/video mới của một kênh', sampleArgs: { username: 'tiktok', platform: 'tiktok', limit: 5 } },
  { name: 'doc_trang_web', desc: 'Trích xuất nội dung chính sạch từ URL trang web', sampleArgs: { url: 'https://betashop-store.netlify.app/' } },
  { name: 'doc_van_ban', desc: 'Chuyển văn bản thành giọng nói TTS và trả về link file âm thanh', sampleArgs: { text: 'Chào mừng bạn đến với BetaShop', voice: 'chi-mai' } },
  { name: 'liet_ke_model', desc: 'Liệt kê danh sách model AI đang hoạt động', sampleArgs: {} },
  { name: 'bang_gia', desc: 'Xem bảng giá chi tiết từng model tính theo credit', sampleArgs: {} },
  { name: 'so_du', desc: 'Kiểm tra số credit còn lại và hạn mức tài khoản', sampleArgs: {} },
];

export const AI_READY_APPS = [
  {
    id: 'seo-product',
    group: 'Nội dung & Bán hàng',
    title: 'Viết Mô Tả Sản Phẩm MMO / VPS Chuẩn SEO',
    desc: 'Tạo bài mô tả chi tiết, bullet tính năng, FAQ và thẻ meta từ tên gói VPS/Proxy/Tài khoản.',
    defaultPrompt: 'Viết mô tả bán hàng chuẩn SEO tiếng Việt cho sản phẩm: Cloud VPS KVM NVMe 4 Core 8GB RAM tốc độ cao tại Singapore, giao tự động 24/7.',
  },
  {
    id: 'support-cskh',
    group: 'Chatbot CSKH',
    title: 'Trợ Lý Phản Hồi Khách Hàng & Bảo Hành 1 Đổi 1',
    desc: 'Soạn tin nhắn CSKH chuyên nghiệp xử lý đơn VietQR, hướng dẫn đăng nhập Via/Proxy hoặc đổi trả.',
    defaultPrompt: 'Khách hàng hỏi cách kết nối Proxy 4G xoay trên trình duyệt chống phát hiện và chính sách bảo hành 1 đổi 1 của BetaShop. Hãy soạn câu trả lời lịch sự, dễ hiểu.',
  },
  {
    id: 'tiktok-script',
    group: 'Video & MXH',
    title: 'Kịch Bản Video Ngắn TikTok / Reels 30s',
    desc: 'Tạo hook 3 giây đầu, phân cảnh quay, lời bình và CTA bán gói Proxy/VPS/Tài khoản Ads.',
    defaultPrompt: 'Viết kịch bản video TikTok 30 giây quảng cáo dịch vụ Proxy 4G sạch & Via XMDT kháng của BetaShop kèm CTA nhắn Zalo 0898 286 500.',
  },
  {
    id: 'data-analysis',
    group: 'Tài liệu & Dữ liệu',
    title: 'Phân Tích Số Liệu Doanh Thu & Biên Lợi Nhuận',
    desc: 'Tóm tắt chỉ số CSV/JSON, đề xuất mức markup % tối ưu theo nhóm sản phẩm và nhà cung cấp.',
    defaultPrompt: 'Phân tích chiến lược đặt biên lợi nhuận (markup %) hợp lý cho 5 nhóm: Cloud VPS (20%), Proxy 4G (25%), Via/BM Ads (30%), Buff MXH (35%), Phần mềm bản quyền (20%).',
  },
  {
    id: 'translate-bilingual',
    group: 'Nội dung',
    title: 'Biên Dịch Tài Liệu Kỹ Thuật Việt ↔ Anh',
    desc: 'Dịch tài liệu API, điều khoản sử dụng và mô tả sản phẩm sang tiếng Anh/tiếng Việt tự nhiên.',
    defaultPrompt: 'Dịch đoạn sau sang tiếng Anh chuyên ngành Cloud Infrastructure: Hệ thống BetaShop cung cấp máy chủ ảo KVM NVMe khởi tạo tức thì trong 30 giây, hỗ trợ thanh toán VietQR tự động 24/7.',
  },
  {
    id: 'doc-qa',
    group: 'Tài liệu & Dữ liệu',
    title: 'Hỏi Đáp & Tóm Tắt Hợp Đồng / Tài Liệu',
    desc: 'Dán nội dung tài liệu dài, hợp đồng đối tác B2B để AI tóm tắt điều khoản quan trọng.',
    defaultPrompt: 'Tóm tắt 5 lưu ý tuân thủ quan trọng khi vận hành ví điện tử / cổng thanh toán VietQR theo Nghị định 52/2024/NĐ-CP và quy trình KYC.',
  },
];

export const VIDEO_PROMPT_TEMPLATES = [
  {
    id: 'tpl-vps',
    category: 'Công nghệ & Cloud',
    title: 'Giới thiệu Data Center & Cloud VPS NVMe',
    model: 'kling-3.0-video',
    ratio: '16:9',
    prompt: 'Cinematic camera glide inside a futuristic high-tech server room with glowing orange and emerald LED racks, glass reflections, ultra sharp 4K commercial style',
  },
  {
    id: 'tpl-proxy',
    category: 'Mạng & Bảo mật',
    title: 'Kết nối Proxy 4G Tốc Độ Cao Đa Quốc Gia',
    model: 'kling-3.0-video',
    ratio: '9:16',
    prompt: 'Abstract 3D glowing fiber optic network globe connecting Vietnam, Singapore and USA nodes with fast light pulses, sleek dark slate background',
  },
  {
    id: 'tpl-ecommerce',
    category: 'Quảng cáo sản phẩm',
    title: 'Intro Sản Phẩm Số & Giao Tự Động 24/7',
    model: 'grok-imagine-video',
    ratio: '9:16',
    prompt: 'Modern minimalist studio desk setup with laptop showing clean analytics dashboard, neon warm orange accent lighting, smooth orbit shot',
  },
];

export const VOICE_OPTIONS = [
  { id: 'chi-mai', name: 'Chi Mai', lang: 'Tiếng Việt', region: 'Miền Bắc · Nữ', desc: 'Giọng nữ miền Bắc nhẹ nhàng, rõ ràng — hợp video review, thuyết minh.' },
  { id: 'minh-quang', name: 'Minh Quang', lang: 'Tiếng Việt', region: 'Miền Bắc · Nam', desc: 'Giọng nam trầm ấm, chuyên nghiệp — hợp giới thiệu sản phẩm công nghệ & Cloud.' },
  { id: 'thao-vy', name: 'Thảo Vy', lang: 'Tiếng Việt', region: 'Miền Nam · Nữ', desc: 'Giọng nữ miền Nam thân thiện, nhanh nhẹn — hợp video TikTok, bán hàng.' },
  { id: 'alloy', name: 'Alloy (English)', lang: 'Tiếng Anh', region: 'Global · Neutral', desc: 'Giọng tiếng Anh chuẩn quốc tế cho tài liệu API & sản phẩm global.' },
];

export const INSTALLED_SKILLS_AND_ASSISTANTS = {
  assistants: [
    { id: 'ast-coord', name: 'Bot Điều Phối Trung Tâm', role: 'Điều phối đơn hàng & failover NCC', status: 'Sẵn sàng' },
    { id: 'ast-video', name: 'Trợ Lý Sáng Tạo Video & Ảnh', role: 'Tạo ảnh banner, video promo & voiceover TTS', status: 'Sẵn sàng' },
    { id: 'ast-social', name: 'Trợ Lý MXH & Bán Hàng', role: 'Soạn bài SEO, kịch bản TikTok, CSKH VietQR', status: 'Sẵn sàng' },
    { id: 'ast-finance', name: 'Trợ Lý Kế Toán & Báo Giá', role: 'Tổng hợp thu chi, biên lợi nhuận & xuất báo giá B2B', status: 'Sẵn sàng' },
    { id: 'ast-code', name: 'Trợ Lý Code & MCP Dev', role: 'Tích hợp API REST, Webhook & MCP Server', status: 'Sẵn sàng' },
  ],
  skills: [
    { name: 'Superpowers', repo: 'obra/superpowers', category: 'Engineering Workflow', desc: 'Lên kế hoạch, TDD, debugging có hệ thống, subagent-driven development và xác minh trước khi hoàn tất.' },
    { name: 'Graphify', repo: 'Graphify-Labs/graphify', category: 'Codebase Knowledge Graph', desc: 'Phân tích AST thành knowledge graph có thể query thay vì grep thủ công.' },
    { name: 'Agent Browser', repo: 'vercel-labs/agent-browser', category: 'Browser Automation', desc: 'Tự động hóa trình duyệt Chrome/CDP nhanh cho QA, dogfooding, E2E và WebMCP.' },
    { name: 'UI/UX Pro Max & Brand', repo: 'betashop/.agents', category: 'Design & Storefront', desc: 'Hệ thống thiết kế giao diện đa nền tảng responsive và đồng bộ thương hiệu.' },
    { name: 'Supabase & Postgres Best Practices', repo: 'betashop/.agents', category: 'Database & Cloud', desc: 'Tối ưu truy vấn PostgreSQL, Prisma schema và bảo mật dữ liệu Supabase.' },
  ],
};
