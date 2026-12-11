import { FunctionDeclaration, Type } from '@google/genai';
import type { SovereignTool, UserApiKey } from '../components/Arsenal';
import { loadFromStorage } from '../utils/storage';

const CUSTOM_TOOLS_KEY = 'sovereign_custom_tools';

export function sanitizeToolName(name: string): string {
    const cleaned = (name || 'custom_tool')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_]+/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '');

    const safeStart = /^[a-zA-Z_]/.test(cleaned) ? cleaned : `custom_${cleaned}`;
    return (safeStart || 'custom_tool').slice(0, 64);
}

function mapSchemaType(rawType?: string): Type {
    const normalized = (rawType || 'string').toLowerCase().trim();
    if (normalized === 'number' || normalized === 'integer' || normalized === 'float') return Type.NUMBER;
    if (normalized === 'boolean' || normalized === 'bool') return Type.BOOLEAN;
    if (normalized === 'array') return Type.ARRAY;
    if (normalized === 'object') return Type.OBJECT;
    return Type.STRING;
}

function parseToolParameters(parametersSchema?: string): {
    type: Type;
    properties: Record<string, any>;
    required?: string[];
} {
    const fallback = {
        type: Type.OBJECT,
        properties: {
            input: {
                type: Type.STRING,
                description: 'Parâmetro opcional ou consulta para executar a ferramenta.'
            }
        }
    };

    if (!parametersSchema || !parametersSchema.trim()) return fallback;

    try {
        const parsed = JSON.parse(parametersSchema);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;

        const rawProps = parsed.properties && typeof parsed.properties === 'object'
            ? parsed.properties
            : parsed;

        const properties: Record<string, any> = {};
        for (const [key, def] of Object.entries(rawProps)) {
            if (!key || key === 'type' || key === 'required') continue;
            const propDef: any = def && typeof def === 'object' ? def : {};
            properties[key] = {
                type: mapSchemaType(propDef.type),
                description: String(propDef.description || `Parâmetro ${key}`)
            };
        }

        if (Object.keys(properties).length === 0) return fallback;

        return {
            type: Type.OBJECT,
            properties,
            ...(Array.isArray(parsed.required) ? { required: parsed.required.map(String) } : {})
        };
    } catch {
        return fallback;
    }
}

export function getSavedCustomTools(): SovereignTool[] {
    const loaded = loadFromStorage<SovereignTool[]>(CUSTOM_TOOLS_KEY, []);
    return Array.isArray(loaded) ? loaded : [];
}

export function buildCustomFunctionDeclarations(tools?: SovereignTool[]): FunctionDeclaration[] {
    const list = tools || getSavedCustomTools();
    const seen = new Set<string>();
    const declarations: FunctionDeclaration[] = [];

    for (const tool of list) {
        if (!tool || !tool.name || !tool.endpoint) continue;
        const safeName = sanitizeToolName(tool.name);
        if (seen.has(safeName)) continue;
        seen.add(safeName);

        const baseDesc = (tool.description || `Ferramenta customizada do Arsenal (${tool.method} ${tool.endpoint}).`).trim();
        const micro = tool.microPrompt ? ` Diretriz do Guardião: ${tool.microPrompt.trim()}` : '';

        declarations.push({
            name: safeName,
            description: `[Arsenal Custom Tool | ${tool.method} ${tool.endpoint}] ${baseDesc}${micro}`,
            parameters: parseToolParameters(tool.parametersSchema) as any
        });
    }

    return declarations;
}

export function getMergedSovereignTools(
    baseTools: { functionDeclarations: FunctionDeclaration[] }[],
    tools?: SovereignTool[]
): { functionDeclarations: FunctionDeclaration[] }[] {
    const baseDeclarations = baseTools?.[0]?.functionDeclarations || [];
    const builtInNames = new Set(baseDeclarations.map(d => d.name));
    const customDeclarations = buildCustomFunctionDeclarations(tools).filter(
        d => !builtInNames.has(d.name)
    );

    return [
        {
            functionDeclarations: [...baseDeclarations, ...customDeclarations]
        }
    ];
}

function isAllowedEndpoint(endpoint: string): boolean {
    const clean = (endpoint || '').trim();
    if (!clean) return false;
    if (clean.startsWith('/api/')) return true;
    return /^https?:\/\//i.test(clean);
}

function substituteTemplate(template: string, args: Record<string, any>, encodeForUrl: boolean): {
    result: string;
    usedKeys: Set<string>;
} {
    const usedKeys = new Set<string>();
    const result = template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, key) => {
        if (args && key in args && args[key] !== undefined && args[key] !== null) {
            usedKeys.add(key);
            const val = typeof args[key] === 'object' ? JSON.stringify(args[key]) : String(args[key]);
            return encodeForUrl ? encodeURIComponent(val) : val;
        }
        return '';
    });
    return { result, usedKeys };
}

export async function executeCustomSovereignTool(
    toolName: string,
    args: any,
    userApiKeys: UserApiKey[] = [],
    addLogEntry?: (message: string, source?: string) => void,
    tools?: SovereignTool[]
): Promise<string | null> {
    const list = tools || getSavedCustomTools();
    const safeTarget = sanitizeToolName(toolName);
    const matched = list.find(t => t && (t.name === toolName || sanitizeToolName(t.name) === safeTarget));
    if (!matched) return null;

    if (!isAllowedEndpoint(matched.endpoint)) {
        return `Bloqueio de Segurança (AGENTS.md): Endpoint inválido ou protocolo não permitido para a ferramenta '${matched.name}'. Use apenas rotas /api/... ou URLs http(s)://.`;
    }

    const safeArgs: Record<string, any> = args && typeof args === 'object' && !Array.isArray(args) ? args : {};

    try {
        const endpointSub = substituteTemplate(matched.endpoint.trim(), safeArgs, true);
        let finalUrl = endpointSub.result;

        let parsedHeaders: Record<string, string> = {};
        if (matched.headers && matched.headers.trim()) {
            try {
                const headersSub = substituteTemplate(matched.headers, safeArgs, false);
                const parsed = JSON.parse(headersSub.result);
                if (parsed && typeof parsed === 'object') {
                    parsedHeaders = parsed;
                }
            } catch {
                parsedHeaders = { 'Content-Type': 'application/json' };
            }
        }

        const isRelative = finalUrl.startsWith('/');
        const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://sos-planet-nexus-ai-6.vercel.app';
        const urlObj = new URL(finalUrl, baseOrigin);

        if (matched.authKeyName && matched.authKeyName !== 'none') {
            const selectedKey = userApiKeys.find(k => k.id === matched.authKeyName);
            if (selectedKey && selectedKey.key) {
                if (selectedKey.method === 'google-header') {
                    parsedHeaders['x-goog-api-key'] = selectedKey.key;
                } else if (selectedKey.method === 'query') {
                    urlObj.searchParams.set('key', selectedKey.key);
                } else {
                    parsedHeaders['Authorization'] = `Bearer ${selectedKey.key}`;
                }
            }
        }

        let requestBody: string | undefined = undefined;
        if (matched.method === 'GET') {
            for (const [k, v] of Object.entries(safeArgs)) {
                if (!endpointSub.usedKeys.has(k) && v !== undefined && v !== null && !urlObj.searchParams.has(k)) {
                    urlObj.searchParams.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
                }
            }
        } else {
            if (!parsedHeaders['Content-Type'] && !parsedHeaders['content-type']) {
                parsedHeaders['Content-Type'] = 'application/json';
            }
            if (matched.body && matched.body.trim()) {
                const bodySub = substituteTemplate(matched.body, safeArgs, false);
                try {
                    const parsedBody = JSON.parse(bodySub.result);
                    if (parsedBody && typeof parsedBody === 'object' && !Array.isArray(parsedBody)) {
                        requestBody = JSON.stringify({ ...parsedBody, ...safeArgs });
                    } else {
                        requestBody = bodySub.result;
                    }
                } catch {
                    requestBody = bodySub.result;
                }
            } else {
                requestBody = JSON.stringify(safeArgs);
            }
        }

        const fetchTarget = isRelative ? `${urlObj.pathname}${urlObj.search}` : urlObj.toString();
        addLogEntry?.(`Executando ferramenta do Arsenal '${matched.name}' (${matched.method} ${urlObj.pathname})...`, 'Arsenal');

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        try {
            const resp = await fetch(fetchTarget, {
                method: matched.method,
                headers: parsedHeaders,
                body: matched.method === 'POST' ? requestBody : undefined,
                signal: controller.signal
            });
            const rawText = await resp.text();
            const truncated = rawText.length > 12000
                ? rawText.slice(0, 12000) + '\n...[resposta truncada em 12.000 caracteres]'
                : rawText;

            const microHeader = matched.microPrompt
                ? `[DIRETRIZ DA FERRAMENTA]: ${matched.microPrompt}\n`
                : '';

            return `${microHeader}[STATUS HTTP ${resp.status} — ${matched.name}]\n${truncated}`;
        } finally {
            clearTimeout(timeoutId);
        }
    } catch (err: any) {
        return `Erro ao executar ferramenta customizada '${matched.name}': ${err?.message || 'falha de rede ou timeout'}`;
    }
}
