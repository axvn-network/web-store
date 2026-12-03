'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Sparkles,
  Activity,
  MessageSquare,
  LayoutGrid,
  Cpu,
  Terminal,
  BookOpen,
  Image as ImageIcon,
  Video,
  Film,
  Volume2,
  Bot,
  Key,
  Share2,
  RefreshCw,
  Send,
  Loader2,
  Settings2,
} from 'lucide-react';
import { AIHubTabId, AI_READY_APPS } from '@/components/admin/ai-hub/aiHubConstants';
import AIHubMediaStudio from '@/components/admin/ai-hub/AIHubMediaStudio';
import AIHubDevelopers from '@/components/admin/ai-hub/AIHubDevelopers';

const NAV_SECTIONS: {
  group: string;
  items: { id: AIHubTabId; label: string; icon: React.ElementType; badge?: string }[];
}[] = [
  {
    group: 'API MARKETPLACE',
    items: [
      { id: 'marketplace', label: 'API Marketplace', icon: Sparkles },
      { id: 'logs', label: 'Nhật ký sử dụng', icon: Activity },
    ],
  },
  {
    group: 'API LLMS',
    items: [
      { id: 'chat', label: 'Chat AI', icon: MessageSquare },
      { id: 'apps', label: 'Ứng dụng AI', icon: LayoutGrid, badge: '11+' },
      { id: 'models', label: 'AI Model', icon: Cpu },
      { id: 'connect', label: 'Hướng dẫn kết nối', icon: Terminal },
      { id: 'docs', label: 'Tài liệu & MCP', icon: BookOpen, badge: '13 tools' },
    ],
  },
  {
    group: 'STUDIO SÁNG TẠO',
    items: [
      { id: 'image', label: 'Tạo ảnh AI', icon: ImageIcon },
      { id: 'video', label: 'Tạo video AI', icon: Video },
      { id: 'templates', label: 'Mẫu video', icon: Film },
      { id: 'tts', label: 'Text to Speech', icon: Volume2 },
      { id: 'skills', label: 'Trợ lý & Skill', icon: Bot },
    ],
  },
  {
    group: 'TÀI KHOẢN & NGUỒN AI',
    items: [
      { id: 'keys', label: 'API Key & Nguồn Credit', icon: Key, badge: 'BYOK' },
      { id: 'affiliate', label: 'Chương trình Affiliate', icon: Share2 },
    ],
  },
];

function AIHubContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as AIHubTabId) || 'chat';
  const [activeTab, setActiveTab] = useState<AIHubTabId>(initialTab);
  const [hubData, setHubData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Chat AI state
  const [chatModel, setChatModel] = useState('gpt-6.2-mini');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; content: string; meta?: string }[]>([
    {
      role: 'assistant',
      content:
        'Xin chào! Đây là trạm điều khiển AI Hub & Studio kết nối đa nguồn API (RevidAPI hoặc nguồn Credit AI bên ngoài do bạn cấu hình). Hãy chọn model và đặt câu hỏi bất kỳ.',
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // Ready App runner state
  const [selectedApp, setSelectedApp] = useState(AI_READY_APPS[0]);
  const [appPrompt, setAppPrompt] = useState(AI_READY_APPS[0].defaultPrompt);
  const [appOutput, setAppOutput] = useState('');
  const [appLoading, setAppLoading] = useState(false);

  const loadOverview = () => {
    setLoading(true);
    fetch('/api/admin/ai-hub')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setHubData(res.data);
          const chatModels = (res.data.live?.models || []).filter((m: any) => m.kind === 'chat' && m.available !== false);
          if (chatModels.length > 0 && !chatModels.some((m: any) => m.id === chatModel)) {
            setChatModel(chatModels[0].id);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    const qTab = searchParams.get('tab') as AIHubTabId;
    if (qTab) setActiveTab(qTab);
  }, [searchParams]);

  const chatModels = (hubData?.live?.models || []).filter((m: any) => !m.kind || m.kind === 'chat');
  const balance = hubData?.live?.balance;
  const activeProv = hubData?.activeProvider;

  const sendChat = async (promptOverride?: string) => {
    const text = (promptOverride ?? chatInput).trim();
    if (!text || chatLoading) return;
    const nextHistory = [...chatMessages, { role: 'user' as const, content: text }];
    setChatMessages(nextHistory);
    if (!promptOverride) setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          payload: {
            model: chatModel,
            messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          },
        }),
      });
      const json = await res.json();
      setChatMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content: json.data?.reply || json.error || 'Không có phản hồi từ API',
          meta: `${chatModel} · ${json.data?.latencyMs || 0}ms${json.data?.usage?.total_tokens ? ` · ${json.data.usage.total_tokens} tok` : ''}`,
        },
      ]);
      loadOverview();
    } catch (err: any) {
      setChatMessages([...nextHistory, { role: 'assistant', content: `Lỗi: ${err.message}` }]);
    } finally {
      setChatLoading(false);
    }
  };

  const runReadyApp = async () => {
    if (!appPrompt.trim()) return;
    setAppLoading(true);
    setAppOutput('');
    try {
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          payload: {
            model: chatModel,
            messages: [
              { role: 'system', content: `Bạn đang thực hiện ứng dụng "${selectedApp.title}". Trả lời tiếng Việt rõ ràng, chuyên nghiệp, có cấu trúc.` },
              { role: 'user', content: appPrompt },
            ],
          },
        }),
      });
      const json = await res.json();
      setAppOutput(json.data?.reply || json.error || '');
      loadOverview();
    } finally {
      setAppLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Status & External AI Provider Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <span>AI Hub, API Marketplace &amp; Studio Sáng Tạo</span>
            </h2>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {activeProv?.name || 'External AI Provider'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Tích hợp Chat LLM, Tạo Ảnh/Video/TTS, Ứng dụng AI &amp; MCP Server — linh hoạt đổi sang bất kỳ API/Credit AI bên thứ 3 nào.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Số dư Credit thực tế</span>
              <strong className="text-emerald-400 font-black text-sm">
                {balance?.credits !== undefined
                  ? `${Number(balance.credits).toFixed(2)} credits (~${Number(balance.value_vnd || 0).toLocaleString('vi-VN')} ₫)`
                  : hubData?.live?.healthOk
                  ? 'API Connected (BYOK)'
                  : 'Kiểm tra kết nối'}
              </strong>
            </div>
            {balance?.goi && (
              <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 font-bold uppercase text-[10px]">
                Gói {balance.goi}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('keys')}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition"
          >
            <Settings2 className="w-4 h-4" />
            <span>Đổi Nguồn API Khác</span>
          </button>

          <button
            type="button"
            onClick={loadOverview}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            title="Làm mới số dư & model"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left Sub-Nav (like RevidAPI) + Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-4">
          {NAV_SECTIONS.map((sec) => (
            <div key={sec.group} className="space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                {sec.group}
              </div>
              {sec.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      active
                        ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                          active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <section className="lg:col-span-9 min-w-0">
          {activeTab === 'chat' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-white">Chat AI Đa Model ({chatModels.length} LLM khả dụng)</h3>
                  <p className="text-xs text-slate-400">Trừ credit theo token thực tế từ nguồn API đang kích hoạt.</p>
                </div>
                <select
                  value={chatModel}
                  onChange={(e) => setChatModel(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white"
                >
                  {(chatModels.length > 0
                    ? chatModels
                    : [
                        { id: 'gpt-6.2-mini', display_name: 'GPT 6.2 Mini' },
                        { id: 'claude-sonnet-5', display_name: 'Claude Sonnet 5' },
                        { id: 'gemini-3.6-flash', display_name: 'Gemini 3.6 Flash' },
                      ]
                  ).map((m: any) => (
                    <option key={m.id} value={m.id}>
                      {m.display_name || m.label || m.id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Viết bài SEO bán Proxy 4G sạch',
                  'Kịch bản video TikTok 30s giới thiệu Cloud VPS',
                  'Phân tích chiến lược giá đại lý VIP',
                  'Viết đoạn code Node.js gọi Webhook VietQR',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendChat(q)}
                    className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 transition"
                  >
                    ✨ {q}
                  </button>
                ))}
              </div>

              <div className="space-y-3 max-h-[420px] overflow-y-auto p-3 rounded-xl bg-slate-950 border border-slate-800">
                {chatMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-emerald-950/40 border border-emerald-800/50 text-emerald-100 ml-8'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                      <span className="font-bold uppercase">{m.role === 'user' ? 'Bạn' : 'AI Assistant'}</span>
                      {m.meta && <span className="font-mono">{m.meta}</span>}
                    </div>
                    <div className="whitespace-pre-wrap">{m.content}</div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex items-center gap-2 text-xs text-emerald-400 p-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AI đang phản hồi từ {activeProv?.name}...</span>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendChat();
                }}
                className="flex gap-2"
              >
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Hỏi bất cứ điều gì..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={chatLoading}
                  className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  <span>Gửi</span>
                </button>
              </form>
            </div>
          )}

          {activeTab === 'apps' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {AI_READY_APPS.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setSelectedApp(app);
                      setAppPrompt(app.defaultPrompt);
                      setAppOutput('');
                    }}
                    className={`text-left p-4 rounded-xl border transition ${
                      selectedApp.id === app.id
                        ? 'bg-emerald-950/30 border-emerald-500/50 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase text-emerald-400">{app.group}</span>
                    <h4 className="font-bold text-xs text-white mt-1">{app.title}</h4>
                    <p className="text-[11px] text-slate-400 mt-1">{app.desc}</p>
                  </button>
                ))}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">Chạy Ứng Dụng: {selectedApp.title}</h4>
                  <button
                    type="button"
                    onClick={runReadyApp}
                    disabled={appLoading}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-lg flex items-center gap-1.5"
                  >
                    {appLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>{appLoading ? 'Đang xử lý...' : 'Thực Thi Ngay'}</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={appPrompt}
                  onChange={(e) => setAppPrompt(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white"
                />
                {appOutput && (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap">
                    {appOutput}
                  </div>
                )}
              </div>
            </div>
          )}

          {(['image', 'video', 'templates', 'tts', 'skills'] as AIHubTabId[]).includes(activeTab) && (
            <AIHubMediaStudio
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              models={hubData?.live?.models || []}
              onAfterRun={loadOverview}
            />
          )}

          {(['marketplace', 'logs', 'models', 'connect', 'docs', 'keys', 'affiliate'] as AIHubTabId[]).includes(activeTab) && (
            <AIHubDevelopers
              activeTab={activeTab}
              hubData={hubData}
              onRefresh={loadOverview}
            />
          )}
        </section>
      </div>
    </div>
  );
}

export default function AdminAIHubPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Đang khởi tạo AI Hub &amp; Studio...</div>}>
      <AIHubContent />
    </Suspense>
  );
}
