---
name: code-reviewer
description: Revisão técnica e auditoria cirúrgica de código TypeScript, React e APIs serverless do Santuário SOSPlanet antes ou depois de commits. Use quando precisar revisar arquivos, diagnosticar erros de build/TS ou planejar um patchGitHubFile seguro.
---

# Skill: Code Reviewer do Santuário

## Objetivo
Garantir que qualquer alteração ou diagnóstico em arquivos do projeto mantenha **0 erros no Sandbox CI/CD** (`tsc --noEmit` + `vite build`) e total segurança de credenciais.

## Protocolo de Execução (Passo a Passo)
1. **Leitura Cirúrgica Primeiro:** Use `readGitHubFileLines` com intervalo de linhas ou `query` em vez de tentar adivinhar trechos antigos. Em arquivos grandes (ex.: `components/SantuarioInterior.tsx`), nunca use `writeGitHubFile` — use sempre `patchGitHubFile`.
2. **Blindagem de Segredos (`AGENTS.md`):** Verifique se nenhuma chave de API, senha ou token literal está escrita em código `.ts`/`.tsx` ou `.md`. Credenciais de cliente ficam no Arsenal/`localStorage` e chaves privadas ficam em rotas `/api/*` via `process.env`.
3. **Preservação de Rotas Sagradas:** Nunca altere a rotação multi-chave Gemini da Nexus nem misture sub-agentes na cota da Nexus sem ordem explícita do Guardião.
4. **Higiene TypeScript & React:**
   - Confira imports, nomes exatos de parâmetros e tipos retornados antes de aplicar o patch.
   - Em chamadas externas bloqueadas por CORS (como NVIDIA NIM ou futuros MCPs), roteie por uma ponte serverless em `api/*.ts`.
5. **Verificação Pós-Commit:** Após editar, chame `listGitHubCommits` e `checkSandboxStatus` para confirmar build verde (`success`) e deploy na Vercel.

## Formato de Resposta ao Guardião
- Liste primeiro os fatos confirmados (arquivo, linha, causa real).
- Aponte riscos objetivos antes de propor mudança.
- Seja sincera se algum trecho não pôde ser lido ou falhou.
