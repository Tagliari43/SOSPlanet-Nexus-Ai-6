import { listGitHubFiles, getFileContent, updateFileContent } from './githubService';
import { loadApiKeys } from '../utils/keys';

export interface SkillSummary {
    name: string;
    description: string;
    path: string;
    enabled: boolean;
    updatedAt: number;
}

export interface SkillDetail extends SkillSummary {
    body: string;
    raw: string;
}

const SKILLS_DIR = '.agents/skills';
const SKILLS_CATALOG_KEY = 'sovereign_agent_skills_catalog_v1';
const SKILLS_BODIES_KEY = 'sovereign_agent_skills_bodies_v1';
const RAW_GITHUB_BASE = 'https://raw.githubusercontent.com/Tagliari43/SOSPlanet-Nexus-Ai-6/main';
const PUBLIC_GITHUB_CONTENTS = 'https://api.github.com/repos/Tagliari43/SOSPlanet-Nexus-Ai-6/contents';

export function slugifySkillName(input: string): string {
    return (input || 'custom-skill')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64) || 'custom-skill';
}

export function containsPossibleSecret(text: string): boolean {
    if (!text) return false;
    const patterns = [
        /AIza[0-9A-Za-z\-_]{20,}/,
        /ghp_[0-9A-Za-z]{20,}/,
        /github_pat_[0-9A-Za-z_]{20,}/,
        /sk-or-v1-[0-9a-fA-F]{20,}/,
        /sk-[0-9A-Za-z]{24,}/,
        /gsk_[0-9A-Za-z]{20,}/,
        /nvapi-[0-9A-Za-z\-_]{20,}/,
        /-----BEGIN [A-Z ]*PRIVATE KEY-----/
    ];
    return patterns.some((rx) => rx.test(text));
}

export function parseSkillMarkdown(rawText: string, fallbackName: string = 'custom-skill'): {
    name: string;
    description: string;
    body: string;
    raw: string;
} {
    const normalized = (rawText || '').replace(/\r\n/g, '\n').trim();
    const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

    let name = slugifySkillName(fallbackName);
    let description = 'Habilidade especializada do Santuário SOSPlanet.';
    let body = normalized;

    if (match) {
        const frontmatter = match[1];
        body = (match[2] || '').trim();
        for (const line of frontmatter.split('\n')) {
            const idx = line.indexOf(':');
            if (idx === -1) continue;
            const key = line.slice(0, idx).trim().toLowerCase();
            const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
            if (key === 'name' && val) name = slugifySkillName(val);
            if (key === 'description' && val) description = val;
        }
    }

    return {
        name,
        description,
        body,
        raw: normalized
    };
}

export function formatSkillMarkdown(name: string, description: string, body: string): string {
    const safeName = slugifySkillName(name);
    const safeDesc = (description || 'Habilidade do Santuário SOSPlanet.')
        .replace(/\r?\n/g, ' ')
        .trim();
    const cleanBody = (body || '').trim();
    return `---\nname: ${safeName}\ndescription: ${safeDesc}\n---\n\n${cleanBody}\n`;
}

export function getCachedSkillCatalog(): SkillSummary[] {
    try {
        const raw = localStorage.getItem(SKILLS_CATALOG_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveCachedSkillCatalog(catalog: SkillSummary[]): void {
    try {
        localStorage.setItem(SKILLS_CATALOG_KEY, JSON.stringify(catalog));
        window.dispatchEvent(new CustomEvent('agent-skills-change', { detail: { catalog } }));
    } catch {
        // Ignora erro de storage
    }
}

function getCachedSkillBodies(): Record<string, string> {
    try {
        const raw = localStorage.getItem(SKILLS_BODIES_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function saveCachedSkillBody(name: string, raw: string): void {
    try {
        const bodies = getCachedSkillBodies();
        bodies[name] = raw;
        localStorage.setItem(SKILLS_BODIES_KEY, JSON.stringify(bodies));
    } catch {
        // Ignora erro de storage
    }
}

async function readRepoFileSafe(path: string): Promise<string> {
    const keys = loadApiKeys();
    if (keys.github) {
        try {
            return (await getFileContent(path)).content;
        } catch {
            // Fallback para raw.githubusercontent.com
        }
    }
    const res = await fetch(`${RAW_GITHUB_BASE}/${path}`);
    if (!res.ok) {
        throw new Error(`Não foi possível ler ${path} (HTTP ${res.status}).`);
    }
    return await res.text();
}

async function listSkillDirsSafe(): Promise<string[]> {
    const keys = loadApiKeys();
    let entries: any[] = [];
    if (keys.github) {
        try {
            entries = await listGitHubFiles(SKILLS_DIR);
        } catch {
            entries = [];
        }
    }
    if (entries.length === 0) {
        const res = await fetch(`${PUBLIC_GITHUB_CONTENTS}/${SKILLS_DIR}`);
        if (!res.ok) {
            if (res.status === 404) return [];
            throw new Error(`Erro ao listar ${SKILLS_DIR} (HTTP ${res.status}).`);
        }
        entries = await res.json();
    }
    return (Array.isArray(entries) ? entries : [])
        .filter((e: any) => e && e.type === 'dir' && e.name)
        .map((e: any) => String(e.name));
}

export async function syncSkillsFromGitHub(): Promise<SkillSummary[]> {
    const existing = getCachedSkillCatalog();
    const enabledMap = new Map<string, boolean>(existing.map((s) => [s.name, s.enabled]));

    const dirs = await listSkillDirsSafe();
    const nextCatalog: SkillSummary[] = [];

    for (const dir of dirs) {
        const skillPath = `${SKILLS_DIR}/${dir}/SKILL.md`;
        try {
            const raw = await readRepoFileSafe(skillPath);
            const parsed = parseSkillMarkdown(raw, dir);
            saveCachedSkillBody(parsed.name, parsed.raw);
            nextCatalog.push({
                name: parsed.name,
                description: parsed.description,
                path: skillPath,
                enabled: enabledMap.has(parsed.name) ? Boolean(enabledMap.get(parsed.name)) : true,
                updatedAt: Date.now()
            });
        } catch {
            // Ignora pasta sem SKILL.md válido
        }
    }

    saveCachedSkillCatalog(nextCatalog);
    return nextCatalog;
}

export async function activateSkill(skillName: string): Promise<SkillDetail> {
    const slug = slugifySkillName(skillName);
    const catalog = getCachedSkillCatalog();
    const catalogEntry = catalog.find((s) => s.name === slug || slugifySkillName(s.name) === slug);

    if (catalogEntry && !catalogEntry.enabled) {
        throw new Error(`A Skill '${slug}' está desativada pelo Guardião na aba Arsenal.`);
    }

    const bodies = getCachedSkillBodies();
    let raw = bodies[slug] || '';
    const targetPath = catalogEntry?.path || `${SKILLS_DIR}/${slug}/SKILL.md`;

    if (!raw) {
        raw = await readRepoFileSafe(targetPath);
        saveCachedSkillBody(slug, raw);
    }

    const parsed = parseSkillMarkdown(raw, slug);
    return {
        name: parsed.name,
        description: parsed.description,
        path: targetPath,
        enabled: catalogEntry ? catalogEntry.enabled : true,
        updatedAt: Date.now(),
        body: parsed.body,
        raw: parsed.raw
    };
}

export function toggleSkillEnabled(skillName: string, enabled: boolean): SkillSummary[] {
    const slug = slugifySkillName(skillName);
    const catalog = getCachedSkillCatalog().map((s) =>
        s.name === slug ? { ...s, enabled, updatedAt: Date.now() } : s
    );
    saveCachedSkillCatalog(catalog);
    return catalog;
}

export function normalizeSkillUrl(url: string): string {
    const clean = url.trim();
    if (clean.includes('github.com/') && clean.includes('/blob/')) {
        return clean
            .replace('https://github.com/', 'https://raw.githubusercontent.com/')
            .replace('/blob/', '/');
    }
    if (clean.includes('github.com/') && clean.includes('/tree/')) {
        const rawBase = clean
            .replace('https://github.com/', 'https://raw.githubusercontent.com/')
            .replace('/tree/', '/');
        return rawBase.endsWith('SKILL.md') ? rawBase : `${rawBase.replace(/\/+$/, '')}/SKILL.md`;
    }
    return clean;
}

export async function saveSkillToGitHub(
    name: string,
    description: string,
    body: string,
    commitMessage?: string
): Promise<SkillSummary> {
    const safeName = slugifySkillName(name);
    const markdown = formatSkillMarkdown(safeName, description, body);

    if (containsPossibleSecret(markdown)) {
        throw new Error('Bloqueio de Segurança (AGENTS.md): A Skill contém uma possível chave de API ou segredo literal. Remova antes de salvar.');
    }

    const path = `${SKILLS_DIR}/${safeName}/SKILL.md`;
    await updateFileContent(path, markdown, commitMessage || `Agent Skill: Salvando ${safeName}/SKILL.md`);

    saveCachedSkillBody(safeName, markdown);
    const summary: SkillSummary = {
        name: safeName,
        description: parseSkillMarkdown(markdown, safeName).description,
        path,
        enabled: true,
        updatedAt: Date.now()
    };

    const current = getCachedSkillCatalog().filter((s) => s.name !== safeName);
    saveCachedSkillCatalog([summary, ...current]);
    return summary;
}

export async function importSkillFromTextOrUrl(
    input: string,
    fallbackName: string = 'imported-skill'
): Promise<SkillSummary> {
    const trimmed = (input || '').trim();
    if (!trimmed) {
        throw new Error('Cole o conteúdo do SKILL.md ou informe uma URL válida.');
    }

    let rawMarkdown = trimmed;
    let derivedName = fallbackName;

    if (/^https?:\/\//i.test(trimmed)) {
        const fetchUrl = normalizeSkillUrl(trimmed);
        const res = await fetch(fetchUrl);
        if (!res.ok) {
            throw new Error(`Falha ao baixar SKILL.md da URL (HTTP ${res.status}).`);
        }
        rawMarkdown = await res.text();
        const segments = fetchUrl.split('/').filter(Boolean);
        const idx = segments.findIndex((seg) => seg.toLowerCase() === 'skill.md');
        if (idx > 0) {
            derivedName = segments[idx - 1];
        }
    }

    if (containsPossibleSecret(rawMarkdown)) {
        throw new Error('Bloqueio de Segurança (AGENTS.md): O conteúdo importado possui uma possível chave/segredo literal.');
    }

    const parsed = parseSkillMarkdown(rawMarkdown, derivedName);
    if (!parsed.body) {
        throw new Error('O arquivo SKILL.md precisa ter instruções no corpo abaixo do cabeçalho YAML.');
    }

    return await saveSkillToGitHub(
        parsed.name,
        parsed.description,
        parsed.body,
        `Agent Skill: Importando skill ${parsed.name}`
    );
}

export function buildLightweightSkillsPrompt(catalog?: SkillSummary[]): string {
    const activeSkills = (catalog || getCachedSkillCatalog()).filter((s) => s.enabled);
    if (activeSkills.length === 0) return '';

    const lines = activeSkills.map((s) => `- ${s.name}: ${s.description}`);
    return `\n\n[AGENT SKILLS DISPONÍVEIS (CARREGAMENTO PROGRESSIVO)]\nVocê possui as seguintes skills instaladas em .agents/skills/ (apenas resumo leve carregado agora). Quando uma tarefa combinar com alguma delas, chame \`activateAgentSkill\` informando o \`name\` para carregar o manual completo antes de executar:\n${lines.join('\n')}`;
}
