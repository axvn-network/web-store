'use client';

import React, { useState } from 'react';
import {
  Image as ImageIcon,
  Video,
  Volume2,
  Sparkles,
  Bot,
  Play,
  Loader2,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import {
  AIHubTabId,
  VIDEO_PROMPT_TEMPLATES,
  VOICE_OPTIONS,
  INSTALLED_SKILLS_AND_ASSISTANTS,
} from './aiHubConstants';

interface Props {
  activeTab: AIHubTabId;
  setActiveTab: (tab: AIHubTabId) => void;
  models: any[];
  onAfterRun: () => void;
}

export default function AIHubMediaStudio({ activeTab, setActiveTab, models, onAfterRun }: Props) {
  const imageModels = models.filter((m) => m.kind === 'image');

  // Image Studio State
  const [imgModel, setImgModel] = useState(imageModels[0]?.id || 'kling-3.0-omni-image');
  const [imgAspect, setImgAspect] = useState('16:9');
  const [imgResolution, setImgResolution] = useState('1k');
  const [imgPrompt, setImgPrompt] = useState('Banner thương mại điện tử hiện đại quảng bá dịch vụ Cloud VPS NVMe và Proxy 4G tốc độ cao, ánh sáng cam công nghệ');
  const [imgRefUrl, setImgRefUrl] = useState('');
  const [imgLoading, setImgLoading] = useState(false);
  const [imgResult, setImgResult] = useState<any>(null);

  // Video Studio State
  const [vidModel, setVidModel] = useState('kling-3.0-video');
  const [vidAspect, setVidAspect] = useState('16:9');
  const [vidPrompt, setVidPrompt] = useState(VIDEO_PROMPT_TEMPLATES[0].prompt);
  const [vidRefUrl, setVidRefUrl] = useState('');
  const [vidLoading, setVidLoading] = useState(false);
  const [vidResult, setVidResult] = useState<any>(null);

  // TTS State
  const [ttsLangFilter, setTtsLangFilter] = useState('Tất cả');
  const [ttsVoice, setTtsVoice] = useState(VOICE_OPTIONS[0].id);
  const [ttsSpeed, setTtsSpeed] = useState(1.0);
  const [ttsText, setTtsText] = useState('Chào mừng quý khách đến với BetaShop – Hệ thống cung cấp Cloud Server, Proxy 4G và Dịch vụ Số tự động 24/7.');
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsResult, setTtsResult] = useState<any>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgPrompt.trim()) return;
    setImgLoading(true);
    setImgResult(null);
    try {
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_image',
          payload: {
            model: imgModel,
            prompt: imgPrompt,
            aspectRatio: imgAspect,
            resolution: imgResolution,
            referenceImageUrl: imgRefUrl.trim() || undefined,
          },
        }),
      });
      const json = await res.json();
      setImgResult(json);
      onAfterRun();
    } catch (err: any) {
      setImgResult({ success: false, error: err.message });
    } finally {
      setImgLoading(false);
    }
  };

  const handleGenerateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vidPrompt.trim()) return;
    setVidLoading(true);
    setVidResult(null);
    try {
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_video',
          payload: {
            model: vidModel,
            prompt: vidPrompt,
            aspectRatio: vidAspect,
            referenceImageUrl: vidRefUrl.trim() || undefined,
          },
        }),
      });
      const json = await res.json();
      setVidResult(json);
      onAfterRun();
    } catch (err: any) {
      setVidResult({ success: false, error: err.message });
    } finally {
      setVidLoading(false);
    }
  };

  const handleGenerateTTS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttsText.trim()) return;
    setTtsLoading(true);
    setTtsResult(null);
    try {
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'text_to_speech',
          payload: { voice: ttsVoice, text: ttsText, speed: ttsSpeed },
        }),
      });
      const json = await res.json();
      setTtsResult(json);
      onAfterRun();
    } catch (err: any) {
      setTtsResult({ success: false, error: err.message });
    } finally {
      setTtsLoading(false);
    }
  };

  if (activeTab === 'image') {
    const selectedObj = imageModels.find((m) => m.id === imgModel);
    return (
      <div className="space-y-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-emerald-400" />
                <span>Tạo Ảnh AI (Text-to-Image &amp; Reference Image)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Kết quả trả về link tải trực tiếp hoặc JSON từ nhà cung cấp AI đang chọn ({imageModels.length} model khả dụng).
              </p>
            </div>
            {selectedObj && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Ước tính: {selectedObj.credits || 15} cr (~{selectedObj.price_vnd ? `${selectedObj.price_vnd}đ` : 'N/A'})
              </span>
            )}
          </div>

          <form onSubmit={handleGenerateImage} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Model Tạo Ảnh</label>
                <select
                  value={imgModel}
                  onChange={(e) => setImgModel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  {(imageModels.length > 0
                    ? imageModels
                    : [
                        { id: 'kling-3.0-omni-image', label: 'Kling Image 3.0 Omni', credits: 9 },
                        { id: 'gpt-image-2', label: 'GPT Image 2 · 1K', credits: 18 },
                        { id: 'grok-imagine-image', label: 'Grok Imagine · có ảnh mẫu', credits: 19 },
                        { id: 'flux-2-pro', label: 'Flux 2 Pro', credits: 23 },
                        { id: 'gemini-3.1-flash-image', label: 'Gemini 3.1 Flash Image', credits: 31 },
                      ]
                  ).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label || m.id} ({m.credits || '?'} cr)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Tỷ Lệ Khung Hình</label>
                <div className="flex flex-wrap gap-1.5">
                  {['1:1', '16:9', '9:16', '3:2', '4:3'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setImgAspect(r)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                        imgAspect === r ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Độ Phân Giải</label>
                <div className="flex gap-1.5">
                  {['1k', '2k'].map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => setImgResolution(res)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                        imgResolution === res ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {res}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">Link Ảnh Tham Chiếu (Tùy chọn)</label>
              <input
                type="url"
                value={imgRefUrl}
                onChange={(e) => setImgRefUrl(e.target.value)}
                placeholder="https://example.com/reference.jpg"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Mô tả ảnh muốn tạo ({imgPrompt.length} ký tự)
              </label>
              <textarea
                rows={3}
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                placeholder="Nhập câu mô tả chi tiết..."
              />
            </div>

            <button
              type="submit"
              disabled={imgLoading}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl flex items-center gap-2 transition"
            >
              {imgLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{imgLoading ? 'Đang gửi yêu cầu tạo ảnh...' : 'Tạo Ảnh Ngay'}</span>
            </button>
          </form>

          {imgResult && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className={imgResult.success ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                  {imgResult.success ? `Thành công (${imgResult.data?.latencyMs || 0}ms)` : `Thất bại: ${imgResult.error}`}
                </span>
              </div>
              {imgResult.data?.result?.data?.[0]?.url && (
                <div className="space-y-2">
                  <img src={imgResult.data.result.data[0].url} alt="AI Generated" className="max-h-72 rounded-xl border border-slate-700" />
                  <a
                    href={imgResult.data.result.data[0].url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                  >
                    Mở ảnh gốc <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
              <pre className="text-[11px] text-slate-300 overflow-x-auto max-h-48">
                {JSON.stringify(imgResult.data?.result || imgResult, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'video' || activeTab === 'templates') {
    return (
      <div className="space-y-5">
        {activeTab === 'templates' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-bold text-white">Kho Mẫu Video Quảng Cáo &amp; Viral</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {VIDEO_PROMPT_TEMPLATES.map((tpl) => (
                <div key={tpl.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                      {tpl.category} · {tpl.ratio}
                    </span>
                    <h4 className="text-sm font-bold text-white mt-2">{tpl.title}</h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-3">{tpl.prompt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVidModel(tpl.model);
                      setVidAspect(tpl.ratio);
                      setVidPrompt(tpl.prompt);
                      setActiveTab('video');
                    }}
                    className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition"
                  >
                    Dùng Mẫu Này →
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Video className="w-5 h-5 text-blue-400" />
              <span>Tạo Video AI (Text/Image to Video &amp; Motion Control)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Gửi job tạo video bất đồng bộ (Kling 3.0 / Kling 4.0 / Grok / Seedance / Wan). Credit được tạm giữ và hoàn tự động nếu job lỗi.
            </p>
          </div>

          <form onSubmit={handleGenerateVideo} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Model Video</label>
                <select
                  value={vidModel}
                  onChange={(e) => setVidModel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="kling-3.0-video">Kling 3.0 Video</option>
                  <option value="kling-4.0-video">Kling 4.0 Video</option>
                  <option value="kling-4.0-flash">Kling 4.0 Flash</option>
                  <option value="grok-imagine-video">Grok Imagine Video</option>
                  <option value="wan-3.0">Wan 3.0</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Khung hình</label>
                <div className="flex gap-2">
                  {['16:9', '9:16', '1:1'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setVidAspect(r)}
                      className={`px-3 py-2 rounded-lg text-xs font-bold ${
                        vidAspect === r ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <input
              type="url"
              value={vidRefUrl}
              onChange={(e) => setVidRefUrl(e.target.value)}
              placeholder="URL ảnh bắt đầu (tùy chọn cho Image-to-Video)"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            />

            <textarea
              rows={3}
              value={vidPrompt}
              onChange={(e) => setVidPrompt(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              placeholder="Mô tả chuyển động cảnh quay..."
            />

            <button
              type="submit"
              disabled={vidLoading}
              className="px-5 py-2.5 bg-blue-500 hover:bg-blue-400 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition"
            >
              {vidLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>{vidLoading ? 'Đang gửi Video Job...' : 'Khởi Tạo Video AI'}</span>
            </button>
          </form>

          {vidResult && (
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 overflow-x-auto max-h-56">
              {JSON.stringify(vidResult, null, 2)}
            </pre>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'tts') {
    const estCredits = Math.max(1, Math.ceil((ttsText.length / 1000) * 15));
    const filteredVoices = VOICE_OPTIONS.filter((v) => ttsLangFilter === 'Tất cả' || v.lang === ttsLangFilter);

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-emerald-400" />
                <span>Text to Speech AI</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Giọng đọc AI tự nhiên — 15 credit / 1.000 ký tự, chỉ trừ khi tạo thành công.
              </p>
            </div>
            <span className="text-xs font-bold text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              {ttsText.length} ký tự · ~{estCredits} credit
            </span>
          </div>

          <form onSubmit={handleGenerateTTS} className="space-y-4">
            <textarea
              rows={5}
              value={ttsText}
              onChange={(e) => setTtsText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white"
              placeholder="Dán nội dung văn bản hoặc kịch bản..."
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Tốc độ:</span>
                {[0.8, 1.0, 1.15, 1.3].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setTtsSpeed(sp)}
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      ttsSpeed === sp ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={ttsLoading}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-2 transition"
              >
                {ttsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Volume2 className="w-4 h-4" />}
                <span>{ttsLoading ? 'Đang chuyển giọng nói...' : 'Chuyển Thành Giọng Nói'}</span>
              </button>
            </div>
          </form>

          {ttsResult && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              {ttsResult.data?.audioBase64 && (
                <audio controls src={ttsResult.data.audioBase64} className="w-full" />
              )}
              <pre className="text-[11px] text-slate-300 overflow-x-auto max-h-40">
                {JSON.stringify(ttsResult.data?.audioBase64 ? { success: true, latencyMs: ttsResult.data.latencyMs } : ttsResult, null, 2)}
              </pre>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">Thư Viện Giọng Đọc</h4>
            <div className="flex gap-1 text-[11px]">
              {['Tất cả', 'Tiếng Việt', 'Tiếng Anh'].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setTtsLangFilter(l)}
                  className={`px-2 py-1 rounded ${
                    ttsLangFilter === l ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {filteredVoices.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setTtsVoice(v.id)}
                className={`w-full text-left p-3 rounded-xl border transition ${
                  ttsVoice === v.id
                    ? 'bg-emerald-950/40 border-emerald-500/50 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs">{v.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">{v.region}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{v.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // activeTab === 'skills'
  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bot className="w-5 h-5 text-emerald-400" />
              <span>Đội Trợ Lý AI Vận Hành Hệ Thống</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Các trợ lý chuyên trách kết nối cùng ví Credit / API nguồn ngoài hoặc MCP Server.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {INSTALLED_SKILLS_AND_ASSISTANTS.assistants.map((ast) => (
            <div key={ast.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-white">{ast.name}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  {ast.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{ast.role}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-base font-bold text-white">Kho Skill &amp; Plugin Đã Cài Sẵn Trên Hệ Thống</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Đã cài đặt và đồng bộ trực tiếp vào `.agents/skills` (Superpowers, Graphify, Agent Browser, UI/UX Pro Max...).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {INSTALLED_SKILLS_AND_ASSISTANTS.skills.map((sk) => (
            <div key={sk.name} className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-white">{sk.name}</span>
                <span className="text-[10px] font-mono text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded">
                  {sk.category}
                </span>
              </div>
              <p className="text-xs text-slate-400">{sk.desc}</p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] text-slate-500">
                <span className="font-mono">{sk.repo}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(sk.name, sk.repo)}
                  className="text-emerald-400 hover:underline flex items-center gap-1"
                >
                  {copiedId === sk.name ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === sk.name ? 'Đã chép' : 'Chép tên'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
