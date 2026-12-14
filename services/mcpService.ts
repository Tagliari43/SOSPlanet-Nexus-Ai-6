import type { UserApiKey } from '../components/Arsenal';
import { loadFromStorage, saveToStorage } from '../utils/storage';

export interface McpToolSpec {
    name: string;
    title?: string;
    description?: string;
    inputSchema?: any;
}

export interface McpServerConfig {
    id: string;
    name: string;
    url: string;
    description?: string;
    enabled: boolean;
    authKeyId?: string;
    tools: McpToolSpec[];
    lastSyncedAt?: number;
}

const MCP_SERVERS_KEY = 'sovereign_mcp_servers_v1';

export function slugifyMcpId(input: string): string {
    return (input || 'mcp-server')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64) || 'mcp-server';
}

export function getMcpServers(): McpServerConfig[] {
    const loaded = loadFromStorage<McpServerConfig[]>(MCP_SERVERS_KEY, []);
    return Array.isArray(loaded) ? loaded : [];
}

export function saveMcpServers(servers: McpServerConfig[]): void {
    saveToStorage(MCP_SERVERS_KEY, servers);
    try {
        window.dispatchEvent(new CustomEvent('mcp-servers-change', { detail: { servers } }));
    } catch {
        // Ignora caso window não esteja disponível
    }
}

function resolveMcpAuthToken(authKeyId: string | undefined, userApiKeys: UserApiKey[] = []): string | undefined {
    if (!authKeyId || authKeyId === 'none') return undefined;
    const found = userApiKeys.find((k) => k.id === authKeyId);
    return found?.key ? found.key : undefined;
}

export async function discoverMcpServer(
    serverUrl: string,
    options?: {
        id?: string;
        name?: string;
        authKeyId?: string;
        userApiKeys?: UserApiKey[];
    }
): Promise<McpServerConfig> {
    const cleanUrl = (serverUrl || '').trim();
    if (!/^https:\/\//i.test(cleanUrl)) {
        throw new Error('Informe uma URL HTTPS válida (ex: https://mcp.context7.com/mcp).');
    }

    const authToken = resolveMcpAuthToken(options?.authKeyId, options?.userApiKeys || []);

    const response = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            serverUrl: cleanUrl,
            action: 'discover',
            authToken
        })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.error) {
        throw new Error(data?.error || `Falha ao descobrir servidor MCP (HTTP ${response.status}).`);
    }

    const serverInfo = data?.serverInfo || {};
    const rawTools = Array.isArray(data?.tools) ? data.tools : [];
    const tools: McpToolSpec[] = rawTools.map((t: any) => ({
        name: String(t?.name || ''),
        ...(t?.title ? { title: String(t.title) } : {}),
        ...(t?.description ? { description: String(t.description) } : {}),
        ...(t?.inputSchema ? { inputSchema: t.inputSchema } : {})
    })).filter((t: McpToolSpec) => Boolean(t.name));

    const current = getMcpServers();
    const existing = current.find(
        (s) => s.id === options?.id || s.url.toLowerCase() === cleanUrl.toLowerCase()
    );

    const derivedName = (options?.name || '').trim() || String(serverInfo.title || serverInfo.name || '').trim() || new URL(cleanUrl).hostname;
    const id = existing?.id || options?.id || slugifyMcpId(derivedName);

    const updatedServer: McpServerConfig = {
        id,
        name: derivedName,
        url: cleanUrl,
        description: String(serverInfo.description || existing?.description || 'Servidor MCP conectado via ponte HTTPS.'),
        enabled: existing ? existing.enabled : true,
        authKeyId: options?.authKeyId !== undefined ? options.authKeyId : (existing?.authKeyId || 'none'),
        tools,
        lastSyncedAt: Date.now()
    };

    const nextList = [updatedServer, ...current.filter((s) => s.id !== id && s.url.toLowerCase() !== cleanUrl.toLowerCase())];
    saveMcpServers(nextList);
    return updatedServer;
}

export function toggleMcpServerEnabled(idOrName: string, enabled: boolean): McpServerConfig[] {
    const target = (idOrName || '').trim().toLowerCase();
    const updated = getMcpServers().map((s) =>
        s.id.toLowerCase() === target || s.name.toLowerCase() === target
            ? { ...s, enabled }
            : s
    );
    saveMcpServers(updated);
    return updated;
}

export function removeMcpServer(idOrName: string): McpServerConfig[] {
    const target = (idOrName || '').trim().toLowerCase();
    const updated = getMcpServers().filter(
        (s) => s.id.toLowerCase() !== target && s.name.toLowerCase() !== target
    );
    saveMcpServers(updated);
    return updated;
}

function formatMcpResult(result: any): string {
    if (result === null || result === undefined) return 'Sem conteúdo retornado.';
    if (typeof result === 'string') return result;

    if (Array.isArray(result?.content)) {
        const textBlocks = result.content
            .map((item: any) => {
                if (typeof item === 'string') return item;
                if (item?.type === 'text' && typeof item?.text === 'string') return item.text;
                return JSON.stringify(item);
            })
            .filter(Boolean);
        if (textBlocks.length > 0) {
            const joined = textBlocks.join('\n\n');
            return joined.length > 12000 ? joined.slice(0, 12000) + '\n...[resposta truncada em 12.000 caracteres]' : joined;
        }
    }

    const serialized = JSON.stringify(result, null, 2);
    return serialized.length > 12000 ? serialized.slice(0, 12000) + '\n...[resposta truncada em 12.000 caracteres]' : serialized;
}

export async function callMcpServerTool(
    serverIdOrName: string,
    toolName: string,
    args: Record<string, any> = {},
    userApiKeys: UserApiKey[] = []
): Promise<string> {
    const servers = getMcpServers();
    const target = (serverIdOrName || '').trim().toLowerCase();

    const server = servers.find(
        (s) =>
            s.id.toLowerCase() === target ||
            s.name.toLowerCase() === target ||
            s.url.toLowerCase() === target
    );

    if (!server) {
        throw new Error(`Servidor MCP '${serverIdOrName}' não encontrado. Chame listMcpServers para ver os servidores configurados.`);
    }

    if (!server.enabled) {
        throw new Error(`O servidor MCP '${server.name}' está desativado pelo Guardião na aba Arsenal.`);
    }

    const authToken = resolveMcpAuthToken(server.authKeyId, userApiKeys);

    const response = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            serverUrl: server.url,
            action: 'call',
            toolName,
            arguments: args && typeof args === 'object' ? args : {},
            authToken
        })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.error) {
        throw new Error(data?.error || `Falha ao chamar ferramenta MCP '${toolName}' (HTTP ${response.status}).`);
    }

    return `[MCP: ${server.name} -> ${toolName}]\n${formatMcpResult(data?.result)}`;
}

export function buildLightweightMcpPrompt(servers?: McpServerConfig[]): string {
    const active = (servers || getMcpServers()).filter((s) => s.enabled);
    if (active.length === 0) return '';

    const lines = active.map((s) => {
        const toolNames = (s.tools || []).map((t) => t.name).slice(0, 12).join(', ');
        return `- ${s.name} (id: ${s.id}): ferramentas [${toolNames || 'nenhuma sincronizada'}]`;
    });

    return `\n\n[SERVIDORES MCP REMOTOS ATIVOS]\nVocê possui os seguintes conectores MCP conectados na nuvem via HTTPS. Use \`listMcpServers\` para ver parâmetros completos de alguma ferramenta e \`callMcpTool\` para executá-la sob demanda:\n${lines.join('\n')}`;
}
