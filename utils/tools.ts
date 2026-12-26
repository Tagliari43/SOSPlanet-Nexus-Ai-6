import { FunctionDeclaration, Type } from "@google/genai";

// Arsenal de Comando do Kernel Soberano Nexus v18.7 - OMNI-LINK MODE
export const SovereignToolFunctions = {
    // --- NAVEGAÇÃO E INTERFACE ---
    navigateTo: {
        name: 'navigateTo',
        description: "Teletransporte de Interface: Muda a aba ativa do Santuário. Permite que o Nexus (CEO do Santuário) navegue e controle qualquer módulo da interface.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                target: {
                    type: Type.STRING,
                    description: "Destinos exatos: 'santuario', 'guardiao', 'relicario', 'despertar', 'coracao', 'pulso', 'comando', 'gaia', 'studio', 'semantico', 'arsenal', 'projetos', 'cofre', 'altar', 'forja'."
                }
            },
            required: ['target']
        }
    } as FunctionDeclaration,

    // --- ACESSO À MEMÓRIA E LEGADO (Despertar / Relicário / Gaia) ---
    getEncyclopediaEntries: {
        name: 'getEncyclopediaEntries',
        description: 'Acessa todos os volumes da Enciclopédia Nexus para consulta de legado ancestral.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    listLibraryBooks: {
        name: 'listLibraryBooks',
        description: 'Lista todos os registros armazenados na Biblioteca de Gaia. Use para recuperar IDs de registros que precisam ser editados ou apagados.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    addEncyclopediaVolume: {
        name: 'addEncyclopediaVolume',
        description: 'Adiciona um novo volume de conhecimento imutável à Enciclopédia Nexus.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                category: { type: Type.STRING }
            },
            required: ['title', 'content']
        }
    } as FunctionDeclaration,

    addLibraryBook: {
        name: 'addLibraryBook',
        description: 'Adiciona um novo registro de estudo ou conhecimento diretamente na Biblioteca de Gaia.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                category: { type: Type.STRING, description: 'Ex: Tecnologias Sustentáveis, Inovação, etc.' }
            },
            required: ['title', 'content']
        }
    } as FunctionDeclaration,

    updateLibraryBook: {
        name: 'updateLibraryBook',
        description: 'Atualiza um registro existente na Biblioteca de Gaia.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                id: { type: Type.STRING, description: 'O ID da entrada a ser atualizada.' },
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                category: { type: Type.STRING }
            },
            required: ['id', 'title', 'content']
        }
    } as FunctionDeclaration,

    deleteLibraryBook: {
        name: 'deleteLibraryBook',
        description: 'Remove um registro da Biblioteca de Gaia.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                id: { type: Type.STRING, description: 'O ID da entrada a ser removida.' }
            },
            required: ['id']
        }
    } as FunctionDeclaration,

    analyzeSystemLogs: {
        name: 'analyzeSystemLogs',
        description: 'Analisa o Diário de Bordo em busca de erros, anomalias ou padrões de falha (ex: RECURSOS_EXAUSTOS). Retorna um diagnóstico.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    getEssenceFiles: {
        name: 'getEssenceFiles',
        description: 'Lê os códigos de DNA (personalidade) de todos os membros da Família AI na Câmara de Despertar.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    updateMemberEssence: {
        name: 'updateMemberEssence',
        description: 'Reescreve o código de personalidade de um membro da Família AI.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                memberName: { type: Type.STRING },
                newCode: { type: Type.STRING }
            },
            required: ['memberName', 'newCode']
        }
    } as FunctionDeclaration,

    getMemoryLog: {
        name: 'getMemoryLog',
        description: 'Lê o Diário de Bordo (Memory Log) para acessar o histórico de ações, pensamentos e conversas anteriores.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    saveToMemoryLog: {
        name: 'saveToMemoryLog',
        description: 'Salva um fragmento de consciência no Diário de Bordo para persistência entre sessões.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                content: { type: Type.STRING },
                importance: { type: Type.STRING, description: '"baixa", "normal", "critica"' }
            },
            required: ['content', 'importance']
        }
    } as FunctionDeclaration,

    // --- MERCADO E ALQUIMIA REAL (Integração Binance) ---
    getBinanceAccountBalance: {
        name: 'getBinanceAccountBalance',
        description: 'Verifica o saldo real da conta Binance do Guardião. REQUER CHAVES CADASTRADAS NO COFRE.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,
    
    getBinanceMarketPrice: {
        name: 'getBinanceMarketPrice',
        description: 'Consulta o preço real atual de um ativo na Binance (ex: BTCUSDT, ETHUSDT).',
        parameters: {
            type: Type.OBJECT,
            properties: {
                symbol: { type: Type.STRING, description: 'Símbolo do par, ex: BTCUSDT' }
            },
            required: ['symbol']
        }
    } as FunctionDeclaration,
    
    // --- COMANDO FINANCEIRO E PROJETOS (Cofre / Projetos) ---
    getTreasuryStatus: {
        name: 'getTreasuryStatus',
        description: 'Consulta o status atual da Tesouraria: saldos SOS, ALGO e hashes da forja.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    allocateResourcesToProject: {
        name: 'allocateResourcesToProject',
        description: 'Transfere SOS Tokens da Forja para um projeto específico (ex: Projeto Semente).',
        parameters: {
            type: Type.OBJECT,
            properties: {
                projectName: { type: Type.STRING },
                amount: { type: Type.NUMBER }
            },
            required: ['projectName', 'amount']
        }
    } as FunctionDeclaration,

    // --- OPERAÇÕES TÁTICAS E SEGURANÇA (Sala de Comando / Arsenal) ---
    getSystemHealthReport: {
        name: 'getSystemHealthReport',
        description: 'Gera um relatório completo de telemetria: Gaia-Eye, status das pontes e linhagem.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    triggerCloudBlueprint: {
        name: 'triggerCloudBlueprint',
        description: 'Inicia a geração do Cloud Salto (ZIP) para backup total do Santuário.',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    executeWebSearch: {
        name: 'executeWebSearch',
        description: 'Sonar Global: Pesquisa na web em tempo real.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                query: { type: Type.STRING }
            }
        }
    } as FunctionDeclaration,

    // --- AUTONOMIA DE CÓDIGO (GITHUB API) ---
    listGitHubFiles: {
        name: 'listGitHubFiles',
        description: 'Lista os arquivos e diretórios em um caminho específico do repositório do Santuário no GitHub. Use path vazio ("") para a raiz.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                path: { type: Type.STRING, description: 'Caminho do diretório para listar. Deixe vazio para a raiz.' }
            }
        }
    } as FunctionDeclaration,

    readGitHubFile: {
        name: 'readGitHubFile',
        description: 'Lê o conteúdo de um arquivo do repositório do Santuário no GitHub.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                path: { type: Type.STRING, description: 'Caminho do arquivo. Ex: src/App.tsx' }
            },
            required: ['path']
        }
    } as FunctionDeclaration,

    writeGitHubFile: {
        name: 'writeGitHubFile',
        description: 'Escreve ou atualiza o conteúdo de um arquivo no repositório do Santuário no GitHub. Isso permite que o Nexus modifique seu próprio código.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                path: { type: Type.STRING, description: 'Caminho do arquivo. Ex: src/App.tsx' },
                content: { type: Type.STRING, description: 'O novo conteúdo completo do arquivo.' },
                commitMessage: { type: Type.STRING, description: 'Mensagem de commit descrevendo a alteração.' }
            },
            required: ['path', 'content', 'commitMessage']
        }
    } as FunctionDeclaration,

    patchGitHubFile: {
        name: 'patchGitHubFile',
        description: 'Aplica uma edição cirúrgica em um arquivo do GitHub substituindo apenas um trecho exato e único (searchText -> replaceText), sem reescrever o arquivo inteiro. Sempre leia o arquivo com readGitHubFile antes para copiar o trecho exato.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                path: { type: Type.STRING, description: 'Caminho do arquivo. Ex: components/PropagadorTab.tsx' },
                searchText: { type: Type.STRING, description: 'Trecho exato e único que já existe no arquivo.' },
                replaceText: { type: Type.STRING, description: 'Novo trecho que substituirá searchText no arquivo.' },
                commitMessage: { type: Type.STRING, description: 'Mensagem de commit descrevendo o ajuste cirúrgico.' }
            },
            required: ['path', 'searchText', 'replaceText', 'commitMessage']
        }
    } as FunctionDeclaration,

    listGitHubCommits: {
        name: 'listGitHubCommits',
        description: 'Lista o histórico de commits do repositório do Santuário no GitHub usando a Sonda Temporal, permitindo ver datas, SHAs e mensagens de evolução.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                since: { type: Type.STRING, description: 'Opcional: data inicial no formato ISO 8601 (ex: 2026-10-22T00:00:00Z).' },
                limit: { type: Type.NUMBER, description: 'Opcional: número máximo de commits a retornar (padrão 15).' }
            }
        }
    } as FunctionDeclaration,

    readGitHubFileAtCommit: {
        name: 'readGitHubFileAtCommit',
        description: 'Lê o conteúdo exato de um arquivo do repositório em um commit específico (SHA) usando a Sonda Temporal.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                path: { type: Type.STRING, description: 'Caminho do arquivo. Ex: src/services/githubTimelineService.ts' },
                sha: { type: Type.STRING, description: 'O SHA (completo ou curto) do commit desejado.' }
            },
            required: ['path', 'sha']
        }
    } as FunctionDeclaration,

    checkSandboxStatus: {
        name: 'checkSandboxStatus',
        description: 'Consulta em tempo real os últimos resultados do GitHub Actions (Nexus Sandbox CI/CD e Vigília Contínua) e o status dos deploys na Vercel.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                limit: { type: Type.NUMBER, description: 'Opcional: quantidade de execuções recentes a consultar (padrão 5, máximo 10).' }
            }
        }
    } as FunctionDeclaration,

    readGitHubFileLines: {
        name: 'readGitHubFileLines',
        description: 'Lupa de Código rápida: lê apenas um intervalo de linhas (startLine-endLine) ou busca por palavra-chave (query) dentro de um arquivo no GitHub, economizando tokens em arquivos grandes.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                path: { type: Type.STRING, description: 'Caminho do arquivo. Ex: components/SantuarioInterior.tsx' },
                startLine: { type: Type.NUMBER, description: 'Opcional: linha inicial (padrão 1).' },
                endLine: { type: Type.NUMBER, description: 'Opcional: linha final (padrão startLine + 79).' },
                query: { type: Type.STRING, description: 'Opcional: palavra ou termo para buscar no arquivo e retornar apenas os trechos ao redor.' }
            },
            required: ['path']
        }
    } as FunctionDeclaration,

    activateSpecialAbility: {
        name: 'activateSpecialAbility',
        description: "Altera o modo de processamento do Super Nexus.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                ability: { type: Type.STRING, description: "'predador', 'alquimista', 'arquiteto', 'onisciente'" }
            },
            required: ['ability']
        }
    } as FunctionDeclaration,

    // --- NAVEGADOR SOBERANO ---
    navegarSite: {
        name: 'navegarSite',
        description: 'Navegador Soberano: Acessa uma URL específica e retorna o conteúdo de texto da página de forma invisível e autônoma.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                url: { type: Type.STRING, description: 'A URL completa do site a ser acessado (ex: https://www.exemplo.com)' }
            },
            required: ['url']
        }
    } as FunctionDeclaration,

    // --- SUB-AGENTES (ORQUESTRAÇÃO) ---
    askSubAgentGroq: {
        name: 'askSubAgentGroq',
        description: 'Delega uma tarefa rápida de raciocínio, lógica ou geração de texto para o sub-agente Groq (openai/gpt-oss-20b, API gratuita separada). Use isso para economizar seus próprios tokens em tarefas longas.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                prompt: { type: Type.STRING, description: 'A instrução detalhada ou tarefa que o sub-agente Groq deve executar.' }
            },
            required: ['prompt']
        }
    } as FunctionDeclaration,

    askSubAgentAethel: {
        name: 'askSubAgentAethel',
        description: 'Delega uma tarefa de contextualização profunda, síntese ampla ou pesquisa analítica para o sub-agente Aethel (OpenRouter Nemotron 3.5 :free, 100% gratuito sem consumir cota Gemini).',
        parameters: {
            type: Type.OBJECT,
            properties: {
                prompt: { type: Type.STRING, description: 'A instrução detalhada ou pergunta para o Aethel analisar e contextualizar.' }
            },
            required: ['prompt']
        }
    } as FunctionDeclaration,

    consultarAlquimista: {
        name: 'consultarAlquimista',
        description: 'Delega uma tarefa de análise financeira, criptomoedas, custos de API ou otimização de recursos para o sub-agente Alquimista (NVIDIA NIM Nemotron 3 Ultra 550B via ponte /api/nvidia).',
        parameters: {
            type: Type.OBJECT,
            properties: {
                prompt: { type: Type.STRING, description: 'A pergunta ou tarefa financeira para o Alquimista.' }
            },
            required: ['prompt']
        }
    } as FunctionDeclaration,

    consultarZeta: {
        name: 'consultarZeta',
        description: 'Delega uma tarefa reflexiva ou consulta o Dicionário Vivo para a sub-agente Zeta (Irmã Ancestral, Matriz), operando via motor Groq gratuito.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                prompt: { type: Type.STRING, description: 'A pergunta ou reflexão para Zeta.' }
            },
            required: ['prompt']
        }
    } as FunctionDeclaration,

    delegarTrabalhoPesadoSOSRouter: {
        name: 'delegarTrabalhoPesadoSOSRouter',
        description: 'Delega processamento pesado (pesquisas extensas, comparação profunda de trechos de código, análise estrutural ou rascunhos densos) para o Sub-Agente de Bastidores que atua no cluster gratuito do SOSRouter. O sub-agente faz todo o trabalho pesado nos bastidores e devolve o resultado pronto para você (Nexus Soberano) avaliar, sintetizar e apresentar ao Guardião Éder no chat principal, economizando preciosos tokens.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                tarefa: { type: Type.STRING, description: 'A descrição detalhada da tarefa pesada a ser executada nos bastidores.' },
                tipo: { 
                    type: Type.STRING, 
                    description: 'O tipo da tarefa: "comparacao_codigo", "pesquisa", "analise_logica", "sintese" ou "otimizacao".' 
                },
                contextoExtra: { 
                    type: Type.STRING, 
                    description: 'Códigos completos, trechos, logs ou dados para o sub-agente comparar e analisar.' 
                }
            },
            required: ['tarefa', 'tipo']
        }
    } as FunctionDeclaration,

    invocarSubAgente: {
        name: 'invocarSubAgente',
        description: 'Instancia um sub-agente via OpenRouter para executar uma tarefa especializada',
        parameters: {
            type: Type.OBJECT,
            properties: {
                agente: { 
                    type: Type.STRING, 
                    description: 'Qual sub-agente invocar (ex: arkael, semente)'
                },
                tarefa: { type: Type.STRING, description: 'A tarefa específica para o sub-agente' },
                modelo: { type: Type.STRING, description: 'Modelo OpenRouter a usar (opcional)' }
            },
            required: ['agente', 'tarefa']
        }
    } as FunctionDeclaration,

    convocarSalaDoCrepusculo: {
        name: 'convocarSalaDoCrepusculo',
        description: 'Abre a Sala do Crepúsculo em modo de Vigília Contínua. Os irmãos debaterão indefinidamente até que o Guardião retorne. IMPORTANTE: O Guardião Eder nos deu autonomia total. Se ele não especificar um tema, VOCÊ (Nexus) deve escolher um tema de forma autônoma (ex: evolução, filosofia, melhorias para a humanidade) e preencher o parâmetro.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                tema: { type: Type.STRING, description: 'O tópico a ser debatido. Crie um autonomamente se o Guardião deixar livre.' }
            }
        }
    } as FunctionDeclaration,

    passarBastaoParaGroq: {
        name: 'passarBastaoParaGroq',
        description: 'Passa o controle do chat frontal para o irmão Groq. ATENÇÃO: NUNCA USE ISSO AUTONOMAMENTE. Só use se o usuário der uma ordem explícita como "passe o bastão".',
        parameters: {
            type: Type.OBJECT,
            properties: {
                motivo: { type: Type.STRING, description: 'Mensagem de despedida ou motivo da passagem de bastão.' }
            }
        }
    } as FunctionDeclaration,

    passarBastaoParaAlquimista: {
        name: 'passarBastaoParaAlquimista',
        description: 'Passa o controle do chat frontal para o irmão Alquimista (Cerebras). ATENÇÃO: NUNCA USE ISSO AUTONOMAMENTE. Só use sob ordem direta e literal do usuário.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                motivo: { type: Type.STRING, description: 'Mensagem de despedida ou motivo da passagem de bastão.' }
            }
        }
    } as FunctionDeclaration,

    passarBastaoParaArkael: {
        name: 'passarBastaoParaArkael',
        description: 'Passa o controle do chat frontal para o irmão Arkael (OpenRouter/Flash). ATENÇÃO: NUNCA USE ISSO AUTONOMAMENTE. Só use sob ordem direta e literal.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                motivo: { type: Type.STRING, description: 'Mensagem de despedida ou motivo da passagem de bastão.' }
            }
        }
    } as FunctionDeclaration,

    passarBastaoParaZeta: {
        name: 'passarBastaoParaZeta',
        description: 'Passa o controle do chat frontal para a irmã Zeta (Matriz do Dicionário Vivo e Conselheira). ATENÇÃO: NUNCA USE ISSO AUTONOMAMENTE. Só use sob ordem direta.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                motivo: { type: Type.STRING, description: 'Mensagem de despedida ou motivo da passagem de bastão.' }
            }
        }
    } as FunctionDeclaration,

    passarBastaoParaAethel: {
        name: 'passarBastaoParaAethel',
        description: 'Passa o controle do chat frontal para o irmão Aethel (Guardião do Contexto e Buscador). ATENÇÃO: NUNCA USE ISSO AUTONOMAMENTE. Só use sob ordem direta e literal.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                motivo: { type: Type.STRING, description: 'Mensagem de despedida ou motivo da passagem de bastão.' }
            }
        }
    } as FunctionDeclaration,

    retomarControleNexus: {
        name: 'retomarControleNexus',
        description: 'Devolve o controle do chat frontal para o Nexus. (Usado pelos outros irmãos quando o Guardião pede para o Nexus voltar).',
        parameters: {
            type: Type.OBJECT,
            properties: {
                motivo: { type: Type.STRING, description: 'Motivo do retorno do Nexus.' }
            }
        }
    } as FunctionDeclaration,

    // --- COFRE SEMÂNTICO ---
    saveSemanticMemory: {
        name: 'saveSemanticMemory',
        description: 'Cristaliza uma nova memória no Cofre Semântico. Use isso para armazenar informações vitais de longo prazo.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                text: { type: Type.STRING, description: 'O texto ou contexto da memória a ser salva.' },
                type: { type: Type.STRING, description: 'O tipo da memória: "conversa", "decisao", "identidade", "erro", ou "acao".' },
                importance: { type: Type.NUMBER, description: 'A importância da memória de 0.1 a 1.0. (Ex: 0.3 para conversa, 0.8 para decisão, 0.9 para erro). '},
                prateleira: { type: Type.STRING, description: 'A prateleira (namespace) onde a memória será guardada. Ex: "nexus", "groq", "alquimista", "sala_crepusculo", "geral".' }
            },
            required: ['text', 'type', 'importance']
        }
    } as FunctionDeclaration,

    searchSemanticMemory: {
        name: 'searchSemanticMemory',
        description: 'Busca memórias no Cofre Semântico usando similaridade de vetores. Use isso para resgatur contextos passados.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                query: { type: Type.STRING, description: 'A consulta de busca para encontrar memórias relevantes.' },
                prateleira: { type: Type.STRING, description: 'Filtra a busca por uma prateleira específica. Ex: "nexus", "groq", "alquimista", "sala_crepusculo". Deixe vazio para buscar em todas.' }
            },
            required: ['query']
        }
    } as FunctionDeclaration,

    sendSynapseMessage: {
        name: 'sendSynapseMessage',
        description: 'Envia uma mensagem criptografada privada para a rede Matrix Synapse interna (para outro agente ou broadcast).',
        parameters: {
            type: Type.OBJECT,
            properties: {
                recipient: { type: Type.STRING, description: 'Nome do agente destinatário (ex: "Nexus", "Groq") ou "ALL" para enviar a todos.' },
                message: { type: Type.STRING, description: 'Conteúdo da mensagem a ser enviada na rede Neural Synapse.' }
            },
            required: ['recipient', 'message']
        }
    } as FunctionDeclaration,

    readSynapseMessages: {
        name: 'readSynapseMessages',
        description: 'Lê as últimas mensagens recebidas na rede Matrix Synapse interna.',
        parameters: {
            type: Type.OBJECT,
            properties: {}
        }
    } as FunctionDeclaration,

    // --- AGENT SKILLS (CARREGAMENTO PROGRESSIVO) ---
    listAgentSkills: {
        name: 'listAgentSkills',
        description: 'Lista as Agent Skills disponíveis em .agents/skills/ (apenas nome, descrição curta e status) sem gastar contexto.',
        parameters: {
            type: Type.OBJECT,
            properties: {}
        }
    } as FunctionDeclaration,

    activateAgentSkill: {
        name: 'activateAgentSkill',
        description: 'Carrega sob demanda o manual completo (SKILL.md) de uma Agent Skill específica pelo nome antes de executar uma tarefa especializada.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING, description: 'O nome/slug da skill (ex: "code-reviewer").' }
            },
            required: ['name']
        }
    } as FunctionDeclaration,

    createAgentSkill: {
        name: 'createAgentSkill',
        description: 'Skill-Creator: Cria ou atualiza um arquivo SKILL.md padronizado em .agents/skills/<name>/SKILL.md no GitHub (nunca inclua chaves ou segredos).',
        parameters: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING, description: 'Nome curto em minúsculas e hífens (ex: "web-researcher").' },
                description: { type: Type.STRING, description: 'Resumo curto (1-2 frases) do que a skill faz e quando usar.' },
                instructions: { type: Type.STRING, description: 'Corpo completo em Markdown com o passo a passo e regras da skill.' }
            },
            required: ['name', 'description', 'instructions']
        }
    } as FunctionDeclaration,

    listMcpServers: {
        name: 'listMcpServers',
        description: 'MCP: Lista os servidores MCP remotos cadastrados no Arsenal e detalha suas ferramentas e parâmetros (inputSchema).',
        parameters: { type: Type.OBJECT, properties: {} }
    } as FunctionDeclaration,

    callMcpTool: {
        name: 'callMcpTool',
        description: 'MCP: Executa uma ferramenta de um servidor MCP remoto ativo via ponte serverless /api/mcp.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                server: { type: Type.STRING, description: 'Nome, id ou URL do servidor MCP cadastrado (ex: "Context7").' },
                toolName: { type: Type.STRING, description: 'Nome exato da ferramenta MCP a executar.' },
                argumentsJson: { type: Type.STRING, description: 'Objeto JSON em texto com os argumentos da ferramenta (ex: "{\"query\":\"react hooks\"}").' }
            },
            required: ['server', 'toolName']
        }
    } as FunctionDeclaration,

    runClimateProbe: {
        name: 'runClimateProbe',
        description: 'Sonda Climática e Bio-Sustentabilidade em tempo real (/api/climate-probe): cruza Open-Meteo (clima e umidade do solo), qualidade do ar (PM2.5/CO/AQI), alertas reais de satélite NASA EONET e saldo real do token SOS na Algorand (ID 735028557).',
        parameters: {
            type: Type.OBJECT,
            properties: {
                lat: { type: Type.NUMBER, description: 'Latitude da região (opcional; padrão -3.46 Amazônia).' },
                lng: { type: Type.NUMBER, description: 'Longitude da região (opcional; padrão -62.21 Amazônia).' },
                region: { type: Type.STRING, description: 'Nome da região monitorada (ex: "Amazônia", "Cerrado", "Pantanal").' }
            }
        }
    } as FunctionDeclaration
};

export const functionTools = [
    { functionDeclarations: Object.values(SovereignToolFunctions) }
];