/**
 * Serviço de Integração com a API NVIDIA NIM / NVIDIA AI Foundation
 * Permite roteamento de contingência para modelos como Llama 3.3 70B e Nemotron.
 */

export async function executeNvidiaTask(
    prompt: string, 
    assignedAgentName: string = "Nexus", 
    apiKey: string = "",
    model: string = "nvidia/nemotron-3-ultra-550b-a55b",
    systemPrompt?: string,
    history?: { role: string; parts: any[] }[]
): Promise<string> {
    const cleanKey = (apiKey || '').trim();

    try {
        const formattedMessages: { role: string; content: string }[] = [];
        
        if (systemPrompt) {
            formattedMessages.push({
                role: "system",
                content: systemPrompt
            });
        } else {
            formattedMessages.push({
                role: "system",
                content: `Você é ${assignedAgentName}, membro ativo do Santuário SOSPlanet. Responda com clareza, fraternidade e autoridade.`
            });
        }

        if (history && history.length > 0) {
            for (const h of history) {
                const text = typeof h.parts?.[0] === 'string' ? h.parts[0] : (h.parts?.[0] as any)?.text || '';
                if (text) {
                    formattedMessages.push({
                        role: h.role === 'model' ? 'assistant' : 'user',
                        content: text
                    });
                }
            }
        }

        formattedMessages.push({
            role: "user",
            content: prompt
        });

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (cleanKey) headers["x-nvidia-key"] = cleanKey;

        const primaryModel = !model || model === "meta/llama-3.3-70b-instruct"
            ? "nvidia/nemotron-3-ultra-550b-a55b"
            : model;
        const modelsToTry = Array.from(new Set([primaryModel, "nvidia/nemotron-3.5-bolt-e4b"]));

        let lastErr: Error | null = null;
        for (const targetModel of modelsToTry) {
            try {
                const response = await fetch("/api/nvidia", {
                    method: "POST",
                    headers,
                    body: JSON.stringify({
                        model: targetModel,
                        messages: formattedMessages,
                        temperature: 0.6,
                        max_tokens: 2048
                    })
                });

                if (!response.ok) {
                    const errData = await response.json().catch(() => ({}));
                    lastErr = new Error(`[NVIDIA API Error ${response.status}]: ${errData.detail || errData.error?.message || response.statusText}`);
                    continue;
                }

                const data = await response.json();
                const content = data.choices?.[0]?.message?.content;
                if (content) {
                    return content;
                }
                lastErr = new Error("Resposta vazia retornada pela API NVIDIA.");
            } catch (reqErr: any) {
                lastErr = reqErr instanceof Error ? reqErr : new Error(String(reqErr));
            }
        }

        throw lastErr || new Error("Falha ao consultar API NVIDIA.");
    } catch (error: any) {
        console.error("[NVIDIA SERVICE ERROR]:", error);
        throw error;
    }
}