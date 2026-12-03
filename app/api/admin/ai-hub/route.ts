import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { encrypt, decrypt, mask } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

const CONFIG_KEY = 'ai_hub_providers_v1';

export interface ExternalAIProvider {
  id: string;
  name: string;
  providerType: 'revidapi' | 'openai' | 'openrouter' | 'anthropic' | 'gemini' | 'custom';
  baseUrl: string;
  mcpUrl?: string;
  apiKeyEncrypted: string;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

interface AIHubStore {
  activeProviderId: string;
  autoCompactTokens: number;
  providers: ExternalAIProvider[];
}

function getDefaultStore(): AIHubStore {
  const defaultRevidKey = process.env.REVIDAPI_KEY || 'sk_GkORgF9aoETftWPC2iR3Hx6fnhFQhNuE';
  return {
    activeProviderId: 'prov-revidapi',
    autoCompactTokens: 200000,
    providers: [
      {
        id: 'prov-revidapi',
        name: 'RevidAPI Gateway (Default)',
        providerType: 'revidapi',
        baseUrl: 'https://revidapi.com/v1',
        mcpUrl: 'https://mcp.revidapi.com/mcp',
        apiKeyEncrypted: encrypt(defaultRevidKey),
        isActive: true,
        notes: 'API Gateway hỗ trợ Chat LLMs, Tạo Ảnh, Tạo Video, TTS, Social Crawl & 13 MCP Tools.',
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

async function readAIHubStore(): Promise<AIHubStore> {
  try {
    const rule = await prisma.automationRule.findUnique({ where: { key: CONFIG_KEY } });
    if (rule?.value) {
      const parsed = JSON.parse(rule.value) as AIHubStore;
      if (parsed && Array.isArray(parsed.providers) && parsed.providers.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('[ai-hub] Fallback default store:', (e as Error).message);
  }
  const def = getDefaultStore();
  try {
    await prisma.automationRule.upsert({
      where: { key: CONFIG_KEY },
      update: { value: JSON.stringify(def) },
      create: {
        key: CONFIG_KEY,
        name: 'Cấu hình Nguồn API & Credit AI Đa Nhà Cung Cấp',
        value: JSON.stringify(def),
        category: 'AI_GATEWAY',
        isEnabled: true,
      },
    });
  } catch {}
  return def;
}

async function saveAIHubStore(store: AIHubStore): Promise<void> {
  await prisma.automationRule.upsert({
    where: { key: CONFIG_KEY },
    update: { value: JSON.stringify(store) },
    create: {
      key: CONFIG_KEY,
      name: 'Cấu hình Nguồn API & Credit AI Đa Nhà Cung Cấp',
      value: JSON.stringify(store),
      category: 'AI_GATEWAY',
      isEnabled: true,
    },
  });
}

function resolveApiKey(encrypted: string): string {
  try {
    return decrypt(encrypted);
  } catch {
    return encrypted;
  }
}

function normalizeV1BaseUrl(rawUrl: string): string {
  const clean = rawUrl.trim().replace(/\/+$/, '');
  return clean.endsWith('/v1') ? clean : `${clean}/v1`;
}

async function logAIUsage(payload: {
  action: string;
  providerName: string;
  model: string;
  latencyMs: number;
  creditsUsed?: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  status: 'SUCCESS' | 'ERROR';
  summary?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userName: 'Admin AI Hub',
        action: payload.action,
        entity: 'AI_USAGE',
        entityId: payload.model,
        diff: JSON.stringify(payload),
      },
    });
  } catch {}
}

async function fetchProviderLiveOverview(provider: ExternalAIProvider) {
  const apiKey = resolveApiKey(provider.apiKeyEncrypted);
  const v1 = normalizeV1BaseUrl(provider.baseUrl);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'X-API-Key': apiKey,
  };

  let balance: any = null;
  let models: any[] = [];
  let healthOk = false;
  let latencyMs = 0;

  const t0 = Date.now();
  try {
    const [balRes, modRes] = await Promise.all([
      provider.providerType === 'revidapi' || provider.baseUrl.includes('revidapi.com')
        ? fetch(`${v1}/balance`, { headers, signal: AbortSignal.timeout(8000) }).catch(() => null)
        : provider.providerType === 'openrouter'
        ? fetch('https://openrouter.ai/api/v1/credits', { headers, signal: AbortSignal.timeout(8000) }).catch(() => null)
        : Promise.resolve(null),
      fetch(`${v1}/models`, { headers, signal: AbortSignal.timeout(9000) }).catch(() => null),
    ]);
    latencyMs = Date.now() - t0;

    if (balRes && balRes.ok) {
      balance = await balRes.json();
    }
    if (modRes && modRes.ok) {
      const mj = await modRes.json();
      models = Array.isArray(mj.data) ? mj.data : Array.isArray(mj.models) ? mj.models : [];
      healthOk = true;
    }
  } catch {
    latencyMs = Date.now() - t0;
  }

  return { balance, models, healthOk, latencyMs };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeLive = searchParams.get('live') !== 'false';
    const revealActiveKey = searchParams.get('reveal') === 'true';

    const store = await readAIHubStore();
    const active =
      store.providers.find((p) => p.id === store.activeProviderId) || store.providers[0];

    const sanitizedProviders = store.providers.map((p) => {
      const rawKey = resolveApiKey(p.apiKeyEncrypted);
      return {
        id: p.id,
        name: p.name,
        providerType: p.providerType,
        baseUrl: p.baseUrl,
        mcpUrl: p.mcpUrl || '',
        maskedApiKey: mask(rawKey, 6),
        isActive: p.id === active.id,
        notes: p.notes || '',
        createdAt: p.createdAt,
      };
    });

    let liveOverview = { balance: null as any, models: [] as any[], healthOk: false, latencyMs: 0 };
    if (includeLive && active) {
      liveOverview = await fetchProviderLiveOverview(active);
    }

    const usageRows = await prisma.auditLog.findMany({
      where: { entity: 'AI_USAGE' },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const usageLogs = usageRows.map((row) => {
      let parsed: any = {};
      try {
        parsed = row.diff ? JSON.parse(row.diff) : {};
      } catch {}
      return {
        id: row.id,
        action: row.action,
        model: row.entityId || parsed.model || 'unknown',
        providerName: parsed.providerName || active?.name || 'External AI',
        latencyMs: parsed.latencyMs || 0,
        creditsUsed: parsed.creditsUsed || 0,
        promptTokens: parsed.promptTokens || 0,
        completionTokens: parsed.completionTokens || 0,
        totalTokens: parsed.totalTokens || 0,
        status: parsed.status || 'SUCCESS',
        summary: parsed.summary || '',
        createdAt: row.createdAt,
      };
    });

    const activeRawKey = active ? resolveApiKey(active.apiKeyEncrypted) : '';

    return NextResponse.json({
      success: true,
      data: {
        activeProviderId: active?.id,
        activeProvider: sanitizedProviders.find((p) => p.id === active?.id),
        activeApiKeyPreview: revealActiveKey ? activeRawKey : mask(activeRawKey, 8),
        autoCompactTokens: store.autoCompactTokens || 200000,
        providers: sanitizedProviders,
        live: liveOverview,
        usageLogs,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, payload = {} } = body;
    const store = await readAIHubStore();
    const active =
      store.providers.find((p) => p.id === store.activeProviderId) || store.providers[0];

    switch (action) {
      case 'save_provider': {
        const { id, name, providerType, baseUrl, mcpUrl, apiKey, notes, setActive } = payload;
        if (!name || !baseUrl) {
          return NextResponse.json({ success: false, error: 'Thiếu Tên nhà cung cấp hoặc Base URL' }, { status: 400 });
        }
        const existingIdx = id ? store.providers.findIndex((p) => p.id === id) : -1;
        if (existingIdx > -1) {
          store.providers[existingIdx] = {
            ...store.providers[existingIdx],
            name: String(name).trim(),
            providerType: providerType || store.providers[existingIdx].providerType,
            baseUrl: String(baseUrl).trim(),
            mcpUrl: mcpUrl !== undefined ? String(mcpUrl).trim() : store.providers[existingIdx].mcpUrl,
            notes: notes !== undefined ? String(notes).trim() : store.providers[existingIdx].notes,
            apiKeyEncrypted:
              apiKey && !String(apiKey).includes('****')
                ? encrypt(String(apiKey).trim())
                : store.providers[existingIdx].apiKeyEncrypted,
          };
          if (setActive) store.activeProviderId = store.providers[existingIdx].id;
        } else {
          if (!apiKey) {
            return NextResponse.json({ success: false, error: 'Vui lòng nhập API Key cho nguồn AI mới' }, { status: 400 });
          }
          const newId = `prov-${Date.now().toString(36)}`;
          store.providers.push({
            id: newId,
            name: String(name).trim(),
            providerType: providerType || 'custom',
            baseUrl: String(baseUrl).trim(),
            mcpUrl: mcpUrl ? String(mcpUrl).trim() : '',
            apiKeyEncrypted: encrypt(String(apiKey).trim()),
            isActive: Boolean(setActive),
            notes: notes ? String(notes).trim() : '',
            createdAt: new Date().toISOString(),
          });
          if (setActive !== false) {
            store.activeProviderId = newId;
          }
        }
        await saveAIHubStore(store);
        return NextResponse.json({ success: true, message: 'Đã lưu cấu hình nguồn AI & Credit!' });
      }

      case 'switch_provider': {
        const found = store.providers.find((p) => p.id === payload.providerId);
        if (!found) {
          return NextResponse.json({ success: false, error: 'Không tìm thấy nguồn AI' }, { status: 404 });
        }
        store.activeProviderId = found.id;
        await saveAIHubStore(store);
        return NextResponse.json({ success: true, message: `Đã chuyển sang ${found.name}` });
      }

      case 'delete_provider': {
        if (store.providers.length <= 1) {
          return NextResponse.json({ success: false, error: 'Cần giữ tối thiểu 1 nguồn API AI' }, { status: 400 });
        }
        store.providers = store.providers.filter((p) => p.id !== payload.providerId);
        if (store.activeProviderId === payload.providerId) {
          store.activeProviderId = store.providers[0].id;
        }
        await saveAIHubStore(store);
        return NextResponse.json({ success: true });
      }

      case 'update_compact_limit': {
        store.autoCompactTokens = Number(payload.autoCompactTokens) || 200000;
        await saveAIHubStore(store);
        return NextResponse.json({ success: true });
      }

      case 'test_provider': {
        const target = store.providers.find((p) => p.id === (payload.providerId || active.id)) || active;
        const live = await fetchProviderLiveOverview(target);
        return NextResponse.json({
          success: live.healthOk || Boolean(live.balance),
          data: live,
          message: live.healthOk
            ? `Kết nối thành công (${live.latencyMs}ms · ${live.models.length} model)`
            : 'Không lấy được danh sách model — kiểm tra lại Base URL hoặc API Key',
        });
      }

      case 'chat': {
        const v1 = normalizeV1BaseUrl(active.baseUrl);
        const apiKey = resolveApiKey(active.apiKeyEncrypted);
        const model = payload.model || 'gpt-6.2-mini';
        const messages = payload.messages || [{ role: 'user', content: payload.prompt || 'Xin chào' }];
        const t0 = Date.now();
        const resp = await fetch(`${v1}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'X-API-Key': apiKey,
          },
          body: JSON.stringify({ model, messages, max_tokens: payload.maxTokens || 1500 }),
          signal: AbortSignal.timeout(30000),
        });
        const latencyMs = Date.now() - t0;
        const json = await resp.json().catch(() => ({}));
        const reply = json?.choices?.[0]?.message?.content || json?.error?.message || JSON.stringify(json);
        const usage = json?.usage || {};

        await logAIUsage({
          action: 'CHAT_COMPLETION',
          providerName: active.name,
          model,
          latencyMs,
          promptTokens: usage.prompt_tokens || 0,
          completionTokens: usage.completion_tokens || 0,
          totalTokens: usage.total_tokens || 0,
          creditsUsed: json?.credits_used || Number(((usage.total_tokens || 200) / 1000).toFixed(2)),
          status: resp.ok ? 'SUCCESS' : 'ERROR',
          summary: String(messages[messages.length - 1]?.content || '').slice(0, 80),
        });

        return NextResponse.json({
          success: resp.ok,
          status: resp.status,
          data: { reply, usage, latencyMs, raw: json },
          error: resp.ok ? undefined : reply,
        });
      }

      case 'generate_image': {
        const v1 = normalizeV1BaseUrl(active.baseUrl);
        const apiKey = resolveApiKey(active.apiKeyEncrypted);
        const model = payload.model || 'kling-3.0-omni-image';
        const t0 = Date.now();
        const reqBody: Record<string, any> = {
          model,
          prompt: payload.prompt || '',
        };
        if (payload.aspectRatio) reqBody.aspect_ratio = payload.aspectRatio;
        if (payload.resolution) reqBody.resolution = payload.resolution;
        if (payload.referenceImageUrl) reqBody.image_url = payload.referenceImageUrl;

        const resp = await fetch(`${v1}/images/generations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'X-API-Key': apiKey,
          },
          body: JSON.stringify(reqBody),
          signal: AbortSignal.timeout(45000),
        });
        const latencyMs = Date.now() - t0;
        const json = await resp.json().catch(() => ({}));

        await logAIUsage({
          action: 'IMAGE_GENERATION',
          providerName: active.name,
          model,
          latencyMs,
          creditsUsed: json?.credits_used || 15,
          status: resp.ok ? 'SUCCESS' : 'ERROR',
          summary: String(payload.prompt || '').slice(0, 80),
        });

        return NextResponse.json({
          success: resp.ok,
          status: resp.status,
          data: { latencyMs, result: json },
          error: resp.ok ? undefined : json?.error?.message || 'Lỗi tạo ảnh từ API',
        });
      }

      case 'generate_video': {
        const v1 = normalizeV1BaseUrl(active.baseUrl);
        const apiKey = resolveApiKey(active.apiKeyEncrypted);
        const model = payload.model || 'kling-3.0-video';
        const t0 = Date.now();
        const resp = await fetch(`${v1}/videos/generations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'X-API-Key': apiKey,
          },
          body: JSON.stringify({
            model,
            prompt: payload.prompt || '',
            aspect_ratio: payload.aspectRatio || '16:9',
            image_url: payload.referenceImageUrl || undefined,
          }),
          signal: AbortSignal.timeout(45000),
        });
        const latencyMs = Date.now() - t0;
        const json = await resp.json().catch(() => ({}));

        await logAIUsage({
          action: 'VIDEO_GENERATION',
          providerName: active.name,
          model,
          latencyMs,
          creditsUsed: json?.credits_used || 99,
          status: resp.ok ? 'SUCCESS' : 'ERROR',
          summary: String(payload.prompt || '').slice(0, 80),
        });

        return NextResponse.json({
          success: resp.ok,
          status: resp.status,
          data: { latencyMs, result: json },
          error: resp.ok ? undefined : json?.error?.message || 'Lỗi gửi job tạo video',
        });
      }

      case 'text_to_speech': {
        const v1 = normalizeV1BaseUrl(active.baseUrl);
        const apiKey = resolveApiKey(active.apiKeyEncrypted);
        const t0 = Date.now();
        const resp = await fetch(`${v1}/audio/speech`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'X-API-Key': apiKey,
          },
          body: JSON.stringify({
            model: payload.model || 'tts-1',
            voice: payload.voice || 'chi-mai',
            input: payload.text || '',
            speed: Number(payload.speed) || 1.0,
          }),
          signal: AbortSignal.timeout(30000),
        });
        const latencyMs = Date.now() - t0;
        const ct = resp.headers.get('content-type') || '';
        let audioData: any = null;
        if (ct.includes('audio/')) {
          const buf = Buffer.from(await resp.arrayBuffer());
          audioData = { audioBase64: `data:${ct};base64,${buf.toString('base64')}` };
        } else {
          audioData = await resp.json().catch(() => ({}));
        }

        await logAIUsage({
          action: 'TEXT_TO_SPEECH',
          providerName: active.name,
          model: payload.voice || 'tts-1',
          latencyMs,
          creditsUsed: Math.max(1, Math.ceil((String(payload.text || '').length / 1000) * 15)),
          status: resp.ok ? 'SUCCESS' : 'ERROR',
          summary: String(payload.text || '').slice(0, 80),
        });

        return NextResponse.json({
          success: resp.ok,
          status: resp.status,
          data: { latencyMs, ...audioData },
          error: resp.ok ? undefined : audioData?.error?.message || 'Lỗi gọi API Text to Speech',
        });
      }

      case 'test_endpoint': {
        const v1 = normalizeV1BaseUrl(active.baseUrl);
        const apiKey = resolveApiKey(active.apiKeyEncrypted);
        const pathUrl = String(payload.path || '/models').startsWith('http')
          ? payload.path
          : `${v1}${String(payload.path || '/models').startsWith('/') ? '' : '/'}${payload.path || 'models'}`;
        const method = (payload.method || 'GET').toUpperCase();
        const t0 = Date.now();
        const resp = await fetch(pathUrl, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'X-API-Key': apiKey,
          },
          body: method !== 'GET' && payload.body ? JSON.stringify(payload.body) : undefined,
          signal: AbortSignal.timeout(25000),
        });
        const latencyMs = Date.now() - t0;
        const text = await resp.text();
        let parsed: any = text;
        try {
          parsed = JSON.parse(text);
        } catch {}

        await logAIUsage({
          action: `ENDPOINT_${method}`,
          providerName: active.name,
          model: payload.path || '/models',
          latencyMs,
          status: resp.ok ? 'SUCCESS' : 'ERROR',
          summary: `${method} ${payload.path}`,
        });

        return NextResponse.json({
          success: resp.ok,
          status: resp.status,
          data: { status: resp.status, latencyMs, response: parsed },
        });
      }

      case 'mcp_tool': {
        const mcpUrl = payload.mcpUrl || active.mcpUrl || 'https://mcp.revidapi.com/mcp';
        const apiKey = resolveApiKey(active.apiKeyEncrypted);
        const t0 = Date.now();
        const resp = await fetch(mcpUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json, text/event-stream',
            Authorization: `Bearer ${apiKey}`,
            'X-API-Key': apiKey,
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: `mcp-${Date.now()}`,
            method: 'tools/call',
            params: {
              name: payload.toolName || 'so_du',
              arguments: payload.arguments || {},
            },
          }),
          signal: AbortSignal.timeout(25000),
        });
        const latencyMs = Date.now() - t0;
        const rawText = await resp.text();

        await logAIUsage({
          action: 'MCP_TOOL_CALL',
          providerName: active.name,
          model: `mcp:${payload.toolName || 'so_du'}`,
          latencyMs,
          status: resp.ok ? 'SUCCESS' : 'ERROR',
          summary: `MCP tool ${payload.toolName}`,
        });

        return NextResponse.json({
          success: resp.ok,
          status: resp.status,
          data: { latencyMs, raw: rawText },
        });
      }

      default:
        return NextResponse.json({ success: false, error: `Unknown action: ${action}` }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
