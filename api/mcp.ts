function isSafePublicHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL((rawUrl || '').trim());
    if (parsed.protocol !== 'https:') return false;

    const host = parsed.hostname.toLowerCase();
    if (!host) return false;
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.startsWith('0.')
    ) {
      return false;
    }

    const private172 = host.match(/^172\.(\d+)\./);
    if (private172) {
      const secondOctet = Number(private172[1]);
      if (secondOctet >= 16 && secondOctet <= 31) return false;
    }

    return true;
  } catch {
    return false;
  }
}

function parseMcpResponseText(rawText: string, contentType: string): any {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return {};

  if (contentType.includes('text/event-stream') || trimmed.includes('data:')) {
    const lines = trimmed.split(/\r?\n/);
    let lastJson: any = null;
    for (const line of lines) {
      const clean = line.trim();
      if (!clean.startsWith('data:')) continue;
      const jsonPart = clean.slice(5).trim();
      if (!jsonPart || jsonPart === '[DONE]') continue;
      try {
        lastJson = JSON.parse(jsonPart);
      } catch {
        // Ignora blocos parciais ou não-JSON
      }
    }
    if (lastJson !== null) return lastJson;
  }

  return JSON.parse(trimmed);
}

async function sendMcpRpc(
  serverUrl: string,
  extraHeaders: Record<string, string>,
  method: string,
  params: any,
  id: number,
  sessionId?: string
): Promise<{ data: any; sessionId?: string; status: number }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/event-stream',
    'User-Agent': 'SOSPlanet-Nexus-MCP/1.0',
    ...extraHeaders
  };

  if (sessionId) {
    headers['mcp-session-id'] = sessionId;
  }

  const response = await fetch(serverUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id,
      method,
      params: params || {}
    }),
    signal: AbortSignal.timeout(20000)
  });

  const nextSessionId = response.headers.get('mcp-session-id') || sessionId;
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text();

  if (!response.ok) {
    throw new Error(`Servidor MCP retornou HTTP ${response.status}: ${rawText.slice(0, 300)}`);
  }

  const parsed = parseMcpResponseText(rawText, contentType);
  if (parsed?.error) {
    throw new Error(parsed.error.message || JSON.stringify(parsed.error));
  }

  return { data: parsed, sessionId: nextSessionId, status: response.status };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const serverUrl = String(body.serverUrl || '').trim();
    const action = String(body.action || 'discover').trim();

    if (!isSafePublicHttpsUrl(serverUrl)) {
      return res.status(400).json({
        error: 'URL MCP inválida ou bloqueada por segurança. Informe apenas endpoints públicos https://.'
      });
    }

    const extraHeaders: Record<string, string> = {};
    if (typeof body.authToken === 'string' && body.authToken.trim()) {
      extraHeaders['Authorization'] = `Bearer ${body.authToken.trim()}`;
    }

    const initResp = await sendMcpRpc(
      serverUrl,
      extraHeaders,
      'initialize',
      {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'sosplanet-nexus', version: '1.0.0' }
      },
      1
    );

    const activeSessionId = initResp.sessionId;
    const serverInfo = initResp.data?.result?.serverInfo || null;

    if (action === 'discover') {
      const listResp = await sendMcpRpc(serverUrl, extraHeaders, 'tools/list', {}, 2, activeSessionId);
      const tools = Array.isArray(listResp.data?.result?.tools) ? listResp.data.result.tools : [];
      return res.status(200).json({
        ok: true,
        serverInfo,
        tools
      });
    }

    if (action === 'call') {
      const toolName = String(body.toolName || '').trim();
      if (!toolName) {
        return res.status(400).json({ error: 'Informe toolName para executar a chamada MCP.' });
      }
      const callResp = await sendMcpRpc(
        serverUrl,
        extraHeaders,
        'tools/call',
        {
          name: toolName,
          arguments: body.arguments && typeof body.arguments === 'object' ? body.arguments : {}
        },
        3,
        activeSessionId
      );
      return res.status(200).json({
        ok: true,
        serverInfo,
        result: callResp.data?.result ?? callResp.data
      });
    }

    return res.status(400).json({ error: `Ação MCP não suportada: ${action}` });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Erro na ponte serverless MCP.' });
  }
}