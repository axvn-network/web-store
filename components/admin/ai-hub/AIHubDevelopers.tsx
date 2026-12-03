'use client';

import React, { useState } from 'react';
import {
  Activity,
  Terminal,
  BookOpen,
  Key,
  Plus,
  CheckCircle2,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  Play,
  Share2,
  Cpu,
  ShieldCheck,
} from 'lucide-react';
import {
  AIHubTabId,
  EXTERNAL_PROVIDER_PRESETS,
  MCP_TOOLS_CATALOG,
} from './aiHubConstants';

interface Props {
  activeTab: AIHubTabId;
  hubData: any;
  onRefresh: () => void;
}

export default function AIHubDevelopers({ activeTab, hubData, onRefresh }: Props) {
  const providers: any[] = hubData?.providers || [];
  const activeProv = hubData?.activeProvider;
  const models: any[] = hubData?.live?.models || [];
  const balance = hubData?.live?.balance;
  const usageLogs: any[] = hubData?.usageLogs || [];

  // Connect & Keys states
  const [selectedClient, setSelectedClient] = useState('Claude Code');
  const [osMode, setOsMode] = useState<'windows' | 'unix'>('windows');
  const [compactLimit, setCompactLimit] = useState<number>(hubData?.autoCompactTokens || 200000);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Add/Edit External Provider Form
  const [showAddModal, setShowAddModal] = useState(false);
  const [provPreset, setProvPreset] = useState<'revidapi' | 'openai' | 'openrouter' | 'anthropic' | 'gemini' | 'custom'>('custom');
  const [provName, setProvName] = useState('');
  const [provBaseUrl, setProvBaseUrl] = useState('');
  const [provMcpUrl, setProvMcpUrl] = useState('');
  const [provApiKey, setProvApiKey] = useState('');
  const [provNotes, setProvNotes] = useState('');
  const [savingProv, setSavingProv] = useState(false);
  const [testingProvId, setTestingProvId] = useState<string | null>(null);
  const [provMsg, setProvMsg] = useState<string | null>(null);

  // Endpoint & MCP Tester
  const [testMethod, setTestMethod] = useState('GET');
  const [testPath, setTestPath] = useState('/models');
  const [testBody, setTestBody] = useState('{\n  "model": "gpt-6.2-mini",\n  "messages": [{"role": "user", "content": "Xin chào"}]\n}');
  const [testOutput, setTestOutput] = useState<any>(null);
  const [testLoading, setTestLoading] = useState(false);

  // MCP Tool Runner
  const [selectedMcpTool, setSelectedMcpTool] = useState(MCP_TOOLS_CATALOG[12]); // so_du
  const [mcpArgsText, setMcpArgsText] = useState('{}');
  const [mcpOutput, setMcpOutput] = useState<any>(null);
  const [mcpLoading, setMcpLoading] = useState(false);

  // Logs filter
  const [logDays, setLogDays] = useState<number>(30);

  // Model filter
  const [modelSearch, setModelSearch] = useState('');
  const [modelKindFilter, setModelKindFilter] = useState<'all' | 'chat' | 'image'>('all');

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const applyPreset = (type: typeof provPreset) => {
    setProvPreset(type);
    const p = EXTERNAL_PROVIDER_PRESETS.find((x) => x.type === type);
    if (p) {
      setProvName(p.name);
      setProvBaseUrl(p.baseUrl);
      setProvMcpUrl(p.mcpUrl || '');
      setProvNotes(p.desc);
    }
  };

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProv(true);
    setProvMsg(null);
    try {
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_provider',
          payload: {
            name: provName,
            providerType: provPreset,
            baseUrl: provBaseUrl,
            mcpUrl: provMcpUrl,
            apiKey: provApiKey,
            notes: provNotes,
            setActive: true,
          },
        }),
      });
      const json = await res.json();
      setProvMsg(json.message || json.error);
      if (json.success) {
        setShowAddModal(false);
        setProvApiKey('');
        onRefresh();
      }
    } finally {
      setSavingProv(false);
    }
  };

  const handleSwitchProvider = async (providerId: string) => {
    await fetch('/api/admin/ai-hub', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'switch_provider', payload: { providerId } }),
    });
    onRefresh();
  };

  const handleTestProvider = async (providerId: string) => {
    setTestingProvId(providerId);
    setProvMsg(null);
    try {
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_provider', payload: { providerId } }),
      });
      const json = await res.json();
      setProvMsg(json.message);
    } finally {
      setTestingProvId(null);
    }
  };

  const handleRunEndpoint = async () => {
    setTestLoading(true);
    try {
      let parsedBody: any = undefined;
      if (testMethod !== 'GET' && testBody.trim()) {
        parsedBody = JSON.parse(testBody);
      }
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test_endpoint',
          payload: { method: testMethod, path: testPath, body: parsedBody },
        }),
      });
      setTestOutput(await res.json());
      onRefresh();
    } catch (err: any) {
      setTestOutput({ success: false, error: err.message });
    } finally {
      setTestLoading(false);
    }
  };

  const handleRunMcp = async () => {
    setMcpLoading(true);
    try {
      let args = {};
      try {
        args = JSON.parse(mcpArgsText || '{}');
      } catch {}
      const res = await fetch('/api/admin/ai-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mcp_tool',
          payload: {
            mcpUrl: activeProv?.mcpUrl || 'https://mcp.revidapi.com/mcp',
            toolName: selectedMcpTool.name,
            arguments: args,
          },
        }),
      });
      setMcpOutput(await res.json());
      onRefresh();
    } catch (err: any) {
      setMcpOutput({ success: false, error: err.message });
    } finally {
      setMcpLoading(false);
    }
  };

  if (activeTab === 'marketplace') {
    return (
      <div className="space-y-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">API Marketplace &amp; Live Endpoint Tester</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Khám phá và test trực tiếp endpoint của nguồn API đang kích hoạt ({activeProv?.name || 'RevidAPI'}).
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'GET /models', m: 'GET', p: '/models' },
                { label: 'GET /balance', m: 'GET', p: '/balance' },
                { label: 'POST /chat/completions', m: 'POST', p: '/chat/completions' },
                { label: 'POST /images/generations', m: 'POST', p: '/images/generations' },
              ].map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => {
                    setTestMethod(q.m);
                    setTestPath(q.p);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-emerald-300"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
            <select
              value={testMethod}
              onChange={(e) => setTestMethod(e.target.value)}
              className="md:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
            </select>
            <input
              type="text"
              value={testPath}
              onChange={(e) => setTestPath(e.target.value)}
              className="md:col-span-8 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
            />
            <button
              type="button"
              onClick={handleRunEndpoint}
              disabled={testLoading}
              className="md:col-span-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-lg flex items-center justify-center gap-1.5 py-2"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{testLoading ? 'Đang gọi...' : 'Chạy Thử'}</span>
            </button>
          </div>

          {testMethod !== 'GET' && (
            <textarea
              rows={4}
              value={testBody}
              onChange={(e) => setTestBody(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-slate-200"
            />
          )}

          {testOutput && (
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-emerald-300 overflow-x-auto max-h-72">
              {JSON.stringify(testOutput, null, 2)}
            </pre>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'logs') {
    const cutoff = Date.now() - logDays * 24 * 60 * 60 * 1000;
    const filteredLogs = usageLogs.filter((l) => new Date(l.createdAt).getTime() >= cutoff);
    const totalCredits = filteredLogs.reduce((s, l) => s + Number(l.creditsUsed || 0), 0);
    const totalTokens = filteredLogs.reduce((s, l) => s + Number(l.totalTokens || 0), 0);
    const avgLatency = filteredLogs.length
      ? Math.round(filteredLogs.reduce((s, l) => s + Number(l.latencyMs || 0), 0) / filteredLogs.length)
      : 0;

    return (
      <div className="space-y-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              <span>Nhật Ký Sử Dụng Token &amp; Credit AI Thực Tế</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ghi nhận từng request Chat, Image, Video, TTS và MCP vào PostgreSQL AuditLog.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg text-xs">
            {[
              { d: 1, label: 'Hôm nay' },
              { d: 3, label: '3 ngày' },
              { d: 7, label: '7 ngày' },
              { d: 30, label: '30 ngày' },
            ].map((item) => (
              <button
                key={item.d}
                type="button"
                onClick={() => setLogDays(item.d)}
                className={`px-3 py-1.5 rounded-md font-semibold ${
                  logDays === item.d ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Tổng Lượt Gọi (Requests)</span>
            <p className="text-2xl font-black text-white mt-1">{filteredLogs.length}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Tổng Token Đã Dùng</span>
            <p className="text-2xl font-black text-blue-400 mt-1">{totalTokens.toLocaleString('vi-VN')}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Credit Ước Tính Đã Tiêu</span>
            <p className="text-2xl font-black text-amber-400 mt-1">{totalCredits.toFixed(2)} cr</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Độ Trễ Trung Bình</span>
            <p className="text-2xl font-black text-emerald-400 mt-1">{avgLatency} ms</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-800/80 text-slate-400">
              <tr>
                <th className="p-3">Thời Gian</th>
                <th className="p-3">Tác Vụ / Model</th>
                <th className="p-3">Nguồn API</th>
                <th className="p-3 text-right">Tokens / Cr</th>
                <th className="p-3 text-right">Độ Trễ</th>
                <th className="p-3 text-center">Trạng Thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    Chưa có lượt gọi AI nào được ghi nhận trong khoảng thời gian này. Hãy dùng Chat AI, Tạo ảnh hoặc Test API để ghi log thực tế.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-800/40">
                    <td className="p-3 text-slate-400">
                      {new Date(l.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-white">{l.model}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-xs">{l.summary || l.action}</div>
                    </td>
                    <td className="p-3 text-slate-300">{l.providerName}</td>
                    <td className="p-3 text-right font-mono text-amber-300">
                      {l.totalTokens > 0 ? `${l.totalTokens} tok` : `${l.creditsUsed} cr`}
                    </td>
                    <td className="p-3 text-right font-mono text-slate-300">{l.latencyMs}ms</td>
                    <td className="p-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          l.status === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (activeTab === 'models') {
    const filteredModels = models.filter((m) => {
      if (modelKindFilter !== 'all' && m.kind !== modelKindFilter) return false;
      if (modelSearch && !`${m.id} ${m.label || ''} ${m.display_name || ''}`.toLowerCase().includes(modelSearch.toLowerCase())) {
        return false;
      }
      return true;
    });

    return (
      <div className="space-y-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-400" />
              <span>Danh Sách AI Model Trực Tiếp ({models.length} Model Khả Dụng)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Dữ liệu lấy trực tiếp từ endpoint `/v1/models` của {activeProv?.name || 'API Gateway'} (độ trễ đo: {hubData?.live?.latencyMs || 0}ms).
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="text"
              value={modelSearch}
              onChange={(e) => setModelSearch(e.target.value)}
              placeholder="Tìm claude, gpt, kling, flux..."
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
            />
            {(['all', 'chat', 'image'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setModelKindFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase ${
                  modelKindFilter === k ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {k === 'all' ? `Tất cả (${models.length})` : k}
              </button>
            ))}
            <button
              type="button"
              onClick={onRefresh}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              title="Đo lại & làm mới"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredModels.map((m) => (
            <div key={m.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-white truncate">{m.id}</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    m.available !== false ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                  }`}
                >
                  {m.available !== false ? 'Sẵn sàng' : 'Tạm đóng'}
                </span>
              </div>
              <p className="text-xs text-slate-400">{m.display_name || m.label || m.owned_by}</p>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-300">
                <span className="uppercase font-bold text-blue-300">{m.kind || 'model'}</span>
                {m.credits ? (
                  <span className="text-amber-300 font-bold">{m.credits} cr (~{m.price_vnd}đ)</span>
                ) : m.credits_in_per_m ? (
                  <span className="text-amber-300 font-mono">
                    In {m.credits_in_per_m} / Out {m.credits_out_per_m} cr/1M
                  </span>
                ) : (
                  <span className="text-slate-500">Theo bảng giá NCC</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'connect') {
    const baseClean = (activeProv?.baseUrl || 'https://revidapi.com/v1').replace(/\/v1$/, '');
    const keyDisplay = hubData?.activeApiKeyPreview || 'sk_***';
    const cliSnippet =
      osMode === 'windows'
        ? `$env:ANTHROPIC_BASE_URL="${baseClean}"\n$env:OPENAI_BASE_URL="${baseClean}/v1"\n$env:OPENAI_API_KEY="${keyDisplay}"\n$env:ANTHROPIC_API_KEY="${keyDisplay}"`
        : `export ANTHROPIC_BASE_URL="${baseClean}"\nexport OPENAI_BASE_URL="${baseClean}/v1"\nexport OPENAI_API_KEY="${keyDisplay}"\nexport ANTHROPIC_API_KEY="${keyDisplay}"`;

    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-400" />
            <span>Hướng Dẫn Kết Nối App AI &amp; CLI (Cắm Là Chạy)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Chọn ứng dụng IDE/AI và hệ điều hành để chép cấu hình Base URL &amp; API Key của nguồn AI đang bật.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['Claude Code', 'Claude Desktop', 'Cursor', 'VS Code', 'Antigravity', 'Codex', 'OpenCode', 'n8n'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedClient(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                selectedClient === c ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOsMode('windows')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                osMode === 'windows' ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Windows (PowerShell)
            </button>
            <button
              type="button"
              onClick={() => setOsMode('unix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                osMode === 'unix' ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              macOS / Linux
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400">Auto-Compact:</span>
            {[150000, 200000, 300000].map((lim) => (
              <button
                key={lim}
                type="button"
                onClick={() => setCompactLimit(lim)}
                className={`px-2.5 py-1 rounded ${
                  compactLimit === lim ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {(lim / 1000).toFixed(0)}k token
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Cấu hình cho <strong className="text-white">{selectedClient}</strong> ({osMode})</span>
            <button
              type="button"
              onClick={() => copyText('cli', cliSnippet)}
              className="text-emerald-400 font-bold flex items-center gap-1 hover:underline"
            >
              {copiedKey === 'cli' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'cli' ? 'Đã chép' : 'Chép lệnh'}</span>
            </button>
          </div>
          <pre className="text-xs font-mono text-emerald-300 overflow-x-auto">{cliSnippet}</pre>
        </div>
      </div>
    );
  }

  if (activeTab === 'docs') {
    return (
      <div className="space-y-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-400" />
            <span>Tài Liệu API &amp; MCP Server (13 Tools Tích Hợp)</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">REST Base URL</span>
              <span className="font-mono text-emerald-400 font-bold">{activeProv?.baseUrl || 'https://revidapi.com/v1'}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">MCP Streamable HTTP Endpoint</span>
              <span className="font-mono text-blue-400 font-bold">{activeProv?.mcpUrl || 'https://mcp.revidapi.com/mcp'}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-1.5 max-h-80 overflow-y-auto pr-1">
              {MCP_TOOLS_CATALOG.map((tool) => (
                <button
                  key={tool.name}
                  type="button"
                  onClick={() => {
                    setSelectedMcpTool(tool);
                    setMcpArgsText(JSON.stringify(tool.sampleArgs, null, 2));
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border transition text-xs ${
                    selectedMcpTool.name === tool.name
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="font-mono font-bold text-emerald-400">{tool.name}</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">{tool.desc}</p>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  Chạy Thử MCP Tool: <code className="text-emerald-400">{selectedMcpTool.name}</code>
                </span>
                <button
                  type="button"
                  onClick={handleRunMcp}
                  disabled={mcpLoading}
                  className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-lg flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{mcpLoading ? 'Đang gọi MCP...' : 'Gọi MCP Tool'}</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={mcpArgsText}
                onChange={(e) => setMcpArgsText(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs font-mono text-white"
              />
              {mcpOutput && (
                <pre className="text-[11px] text-emerald-300 bg-slate-900 p-3 rounded-lg overflow-x-auto max-h-48">
                  {JSON.stringify(mcpOutput, null, 2)}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'affiliate') {
    const shareLink = 'https://betashop-store.netlify.app/dang-ky?ref=NAMVU_VIP1';
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Share2 className="w-5 h-5 text-emerald-400" />
            <span>Chương Trình Affiliate &amp; Đại Lý Giới Thiệu</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Nhận hoa hồng 10% – 15% cho mỗi đơn Cloud VPS, Proxy hoặc gói nạp Credit AI từ người được giới thiệu.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-400 block">Link Giới Thiệu Độc Quyền Của Bạn</span>
            <span className="font-mono text-xs text-emerald-400 font-bold">{shareLink}</span>
          </div>
          <button
            type="button"
            onClick={() => copyText('aff', shareLink)}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5"
          >
            {copiedKey === 'aff' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'aff' ? 'Đã chép link' : 'Chép Link Giới Thiệu'}</span>
          </button>
        </div>
      </div>
    );
  }

  // activeTab === 'keys' (API Key, Balance & External Multi-Provider Manager)
  return (
    <div className="space-y-5">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Key className="w-5 h-5 text-emerald-400" />
              <span>Quản Lý Nguồn API &amp; Credit AI (Hỗ Trợ Nguồn Bên Thứ 3)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Dễ dàng thay đổi hoặc thêm mới API Key / Base URL từ RevidAPI, OpenAI, OpenRouter, Gemini hoặc bất kỳ nhà cung cấp credit AI bên ngoài nào.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              applyPreset('custom');
              setShowAddModal(true);
            }}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Nguồn API / Credit Khác</span>
          </button>
        </div>

        {provMsg && (
          <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-700 text-xs text-emerald-300 font-semibold">
            {provMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {providers.map((p) => (
            <div
              key={p.id}
              className={`p-4 rounded-xl border space-y-3 ${
                p.isActive ? 'bg-emerald-950/20 border-emerald-500/50' : 'bg-slate-950 border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">{p.name}</span>
                    {p.isActive && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                        ĐANG DÙNG
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">{p.baseUrl}</p>
                </div>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {p.providerType}
                </span>
              </div>

              <div className="text-xs text-slate-400 flex items-center justify-between bg-slate-900 p-2.5 rounded-lg">
                <span>API Key (Mã hóa AES):</span>
                <code className="text-emerald-300 font-mono">{p.maskedApiKey}</code>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  {!p.isActive && (
                    <button
                      type="button"
                      onClick={() => handleSwitchProvider(p.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                    >
                      Kích Hoạt Dùng Nguồn Này
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTestProvider(p.id)}
                    disabled={testingProvId === p.id}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{testingProvId === p.id ? 'Đang kiểm tra...' : 'Kiểm Tra Kết Nối'}</span>
                  </button>
                </div>
                {providers.length > 1 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/admin/ai-hub', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'delete_provider', payload: { providerId: p.id } }),
                      });
                      onRefresh();
                    }}
                    className="p-1.5 text-slate-500 hover:text-red-400"
                    title="Xóa nguồn API"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Pricing Tiers Overview (from Active Provider or Standard Credit Reference) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-800">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-400">Số Dư Thực Tế Đang Kết Nối</span>
            <p className="text-2xl font-black text-emerald-400">
              {balance?.credits !== undefined ? `${balance.credits} credits` : 'BYOK External Key'}
            </p>
            <p className="text-[11px] text-slate-400">
              {balance?.value_vnd ? `Quy đổi: ~${Number(balance.value_vnd).toLocaleString('vi-VN')} ₫ (${balance.goi?.toUpperCase()})` : 'Tính cước trực tiếp theo tài khoản API bạn kết nối'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-400">Gói Tham Chiếu Starter</span>
            <p className="text-2xl font-black text-white">1.500 credits · 99.000 ₫</p>
            <p className="text-[11px] text-slate-400">66đ/credit · 2 ảnh song song · GPT / Claude / Gemini / Grok</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-400">Gói Tham Chiếu Pro</span>
            <p className="text-2xl font-black text-amber-400">5.000 credits · 279.000 ₫</p>
            <p className="text-[11px] text-slate-400">55.8đ/credit · 4 ảnh song song · Credit không hết hạn</p>
          </div>
        </div>
      </div>

      {/* Modal Add External Provider */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleSaveProvider}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white text-sm">Kết Nối Nguồn API &amp; Credit AI Bên Thứ 3</h4>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white text-sm">
                ✕
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">Chọn Mẫu Nhà Cung Cấp</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {EXTERNAL_PROVIDER_PRESETS.map((pr) => (
                  <button
                    key={pr.type}
                    type="button"
                    onClick={() => applyPreset(pr.type)}
                    className={`p-2 rounded-lg text-[11px] font-bold border text-left transition ${
                      provPreset === pr.type
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {pr.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Tên Hiển Thị</label>
                <input
                  required
                  value={provName}
                  onChange={(e) => setProvName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                  placeholder="Ví dụ: Tài khoản OpenRouter Pro"
                />
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Base URL (chuẩn /v1)</label>
                <input
                  required
                  value={provBaseUrl}
                  onChange={(e) => setProvBaseUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 font-mono text-white"
                  placeholder="https://api.openai.com/v1"
                />
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">API Key</label>
                <input
                  required
                  type="password"
                  value={provApiKey}
                  onChange={(e) => setProvApiKey(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 font-mono text-white"
                  placeholder="sk-..."
                />
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">MCP Server URL (Tùy chọn)</label>
                <input
                  value={provMcpUrl}
                  onChange={(e) => setProvMcpUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 font-mono text-white"
                  placeholder="https://mcp.revidapi.com/mcp"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingProv}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-black flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{savingProv ? 'Đang lưu...' : 'Lưu & Kích Hoạt'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
