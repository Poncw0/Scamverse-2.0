import { GoogleGenAI, Type } from '@google/genai';
import type {
  CallMessage,
  CharacterFullRecord,
  Difficulty,
  ProtocolRecord,
  SituationData,
} from '../src/types/game.ts';

export interface NarrativeTurnInput {
  difficulty: Difficulty;
  character: CharacterFullRecord;
  situation: SituationData;
  currentSuspicion: number;
  history: CallMessage[];
  playerMessage: string;
  protocols: ProtocolRecord[];
  aiEnabled: boolean;
}

export interface NarrativeTurnOutput {
  reply: string;
  emotion: string;
  suspicionDelta: number;
  contradictionDetected: boolean;
  contradictionReason: string | null;
  revealedClueIds: string[];
  wantsEarlyHangup: boolean;
  resolutionSignal: 'NONE' | 'CONVINCED' | 'PARTIAL_AGREEMENT' | 'REJECTED';
  engineSource: 'GEMINI' | 'LOCAL';
  apiWarning?: string;
}

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

function clampSuspicionDelta(rawDelta: number, difficulty: Difficulty): number {
  const mult: Record<Difficulty, number> = {
    FÁCIL: 0.75,
    MÉDIO: 1.0,
    DIFÍCIL: 1.25,
    DESAFIO: 1.5,
  };
  let scaled = Math.round(rawDelta * mult[difficulty]);
  if (scaled > 28) scaled = 28;
  if (scaled < -12) scaled = -12;
  return scaled;
}

function runLocalNarrativeEngine(input: NarrativeTurnInput, apiWarning?: string): NarrativeTurnOutput {
  const msg = input.playerMessage.trim();
  const lower = msg.toLowerCase();
  const char = input.character;
  const diff = input.difficulty;

  let suspicionDelta = 0;
  let contradictionDetected = false;
  let contradictionReason: string | null = null;
  const revealedClueIds: string[] = [];
  let wantsEarlyHangup = false;
  let resolutionSignal: NarrativeTurnOutput['resolutionSignal'] = 'NONE';
  let emotion = 'atento';

  const hasProtocolMention =
    lower.includes('protocolo') ||
    lower.includes(char.fictionalProtocolRef.toLowerCase()) ||
    input.protocols.some((p) => lower.includes(p.protocolNumber.toLowerCase()));
  const mentionsCompany = lower.includes(char.companyName.toLowerCase().split(' ')[0]);
  const mentionsWrongCompany =
    ['nexora', 'vértice', 'vertice', 'solstice', 'cromos', 'aether', 'horizonte', 'lumen', 'krypton'].some(
      (c) => lower.includes(c) && !char.companyName.toLowerCase().includes(c)
    );
  const mentionsWrongAmount = (() => {
    const nums = msg.match(/\b\d{2,5}\b/g);
    if (!nums) return false;
    // Ignore protocol year or account numbers if user explicitly typed protocol/account
    const suspiciousNums = nums.filter(
      (n) =>
        Number(n) !== char.fictionalBillingAmount &&
        !char.fictionalProtocolRef.includes(n) &&
        !char.fictionalAccountCode.includes(n)
    );
    return suspiciousNums.length > 0 && (lower.includes('valor') || lower.includes('crédito') || lower.includes('cobrança') || lower.includes('r$') || lower.includes('taxa'));
  })();

  const asksRemoteOrGiftOrCard =
    lower.includes('anyviewer') ||
    lower.includes('acesso remoto') ||
    lower.includes('instalar') ||
    lower.includes('código remoto') ||
    lower.includes('gift card') ||
    lower.includes('cartão-presente') ||
    lower.includes('vale-presente') ||
    lower.includes('senha') ||
    lower.includes('cvv') ||
    lower.includes('transferir agora') ||
    lower.includes('pix') ||
    lower.includes('pagar taxa');

  const politeReassurance =
    lower.includes('bom dia') ||
    lower.includes('boa tarde') ||
    lower.includes('boa noite') ||
    lower.includes('compreendo') ||
    lower.includes('entendo') ||
    lower.includes('vou verificar') ||
    lower.includes('posso ajudar') ||
    lower.includes('tranquilo') ||
    lower.includes('claro') ||
    lower.includes('sem problema');

  const offersConcreteResolution =
    lower.includes('estorno') ||
    lower.includes('cancelar') ||
    lower.includes('protocolo') ||
    lower.includes('regularizar') ||
    lower.includes('encaminhar') ||
    lower.includes('setor') ||
    lower.includes('atualizar') ||
    lower.includes('desbloqueio') ||
    lower.includes('confirmado');

  const isVeryShortOrEvading = msg.length < 10 || lower === 'ok' || lower === 'sim' || lower === 'não';

  const parts: string[] = [];

  if (mentionsWrongCompany) {
    contradictionDetected = true;
    contradictionReason = `O operador citou outra empresa em vez de ${char.companyName}.`;
    suspicionDelta += 18;
    emotion = 'desconfiado';
    parts.push(
      `Espere um instante... você acabou de falar o nome de outra empresa? Minha pendência é com a ${char.companyName}, não com terceiros.`
    );
  } else if (mentionsWrongAmount) {
    contradictionDetected = true;
    contradictionReason = `Valor informado diverge do registro fictício (${char.fictionalBillingAmount} créditos).`;
    suspicionDelta += 16;
    emotion = 'cético';
    parts.push(
      `Esse valor que você citou não bate com o meu extrato. Aqui consta exatamente ${char.fictionalBillingAmount} créditos na assinatura ${char.fictionalSubscription}. Por que os números estão diferentes?`
    );
  } else if (asksRemoteOrGiftOrCard) {
    const baseJump = diff === 'FÁCIL' ? 8 : diff === 'MÉDIO' ? 14 : diff === 'DIFÍCIL' ? 20 : 25;
    suspicionDelta += baseJump;
    emotion = 'desconfiado';
    if (diff === 'DESAFIO' || char.secretInfo.earlyHangupProfile) {
      parts.push(
        `Solicitar acesso remoto ou validação por vale/cartão fora do protocolo oficial levanta um alerta imediato. Qual é a base administrativa para isso?`
      );
      if (input.currentSuspicion + baseJump >= char.secretInfo.hangupThreshold) {
        wantsEarlyHangup = true;
      }
    } else {
      parts.push(
        `Hmm, eu preciso mesmo passar por esse procedimento? Isso me deixou um pouco receoso — achei que dava para resolver só pelo protocolo ${char.fictionalProtocolRef}.`
      );
    }
  } else if (isVeryShortOrEvading) {
    suspicionDelta += 8;
    emotion = 'impaciente';
    parts.push(
      `Preciso de uma resposta mais clara. Estou ligando sobre "${input.situation.title}" na ${char.companyName} e preciso saber o que realmente vai ser feito.`
    );
  } else if (offersConcreteResolution && (hasProtocolMention || mentionsCompany || politeReassurance)) {
    suspicionDelta -= diff === 'FÁCIL' ? 8 : diff === 'MÉDIO' ? 5 : 3;
    emotion = 'aliviado';
    const turnCount = input.history.filter((m) => m.sender === 'PLAYER').length;
    if (turnCount >= 2 && input.currentSuspicion < 55) {
      resolutionSignal = diff === 'DESAFIO' ? 'PARTIAL_AGREEMENT' : 'CONVINCED';
      parts.push(
        `Certo, agora faz sentido. Com o registro ${char.fictionalProtocolRef} e essa explicação objetiva sobre a ${char.companyName}, eu aceito seguir com a tratativa.`
      );
    } else {
      parts.push(
        `Tudo bem, estou acompanhando. Pode confirmar os detalhes da conta ${char.fictionalAccountCode} e registrar tudo corretamente no protocolo?`
      );
    }
  } else if (politeReassurance) {
    suspicionDelta -= 3;
    emotion = 'calmo';
    parts.push(
      `Agradeço a atenção. Como mencionei antes, sou ${char.name} (${char.profession}) e preciso resolver "${input.situation.title}" sem surpresas na minha fatura.`
    );
  } else {
    suspicionDelta += diff === 'FÁCIL' ? 2 : 5;
    emotion = 'curioso';
    parts.push(
      `Entendi o que você disse, mas ainda tenho dúvidas sobre como isso resolve o meu problema (${input.situation.summary.toLowerCase()}). Como a ${char.companyName} garante isso?`
    );
  }

  // Natural clue discovery on engaged turns
  const unrevealed = char.discoveredClues.filter((c) => !c.discovered);
  if (unrevealed.length > 0 && !contradictionDetected && msg.length >= 15) {
    const clueToReveal = unrevealed[0];
    revealedClueIds.push(clueToReveal.id);
    if (clueToReveal.id === 'clue_1') {
      parts.push(
        `A propósito, conferi aqui no meu registro: o código de referência é ${char.fictionalProtocolRef} no valor de ${char.fictionalBillingAmount} créditos.`
      );
    }
  }

  // Personality flavor
  if (char.name.includes('Patrick')) {
    parts.push('...Aliás, isso aqui é do canal de culinária ou da central mesmo? Esqueci onde anotei o papel.');
  } else if (char.name.includes('Sherlock') || char.name.includes('Horácio') || char.name.includes('Makima')) {
    if (suspicionDelta > 0) {
      parts.push('Estou anotando o horário e a justificativa desta declaração.');
    }
  }

  const finalDelta = clampSuspicionDelta(suspicionDelta, diff);
  const projected = input.currentSuspicion + finalDelta;
  if (
    char.secretInfo.earlyHangupProfile &&
    projected >= char.secretInfo.hangupThreshold &&
    projected < 100
  ) {
    wantsEarlyHangup = true;
  }

  return {
    reply: parts.join(' '),
    emotion,
    suspicionDelta: finalDelta,
    contradictionDetected,
    contradictionReason,
    revealedClueIds,
    wantsEarlyHangup,
    resolutionSignal,
    engineSource: 'LOCAL',
    apiWarning,
  };
}

export async function generateCharacterReply(input: NarrativeTurnInput): Promise<NarrativeTurnOutput> {
  const ai = input.aiEnabled ? getGeminiClient() : null;
  if (!ai) {
    return runLocalNarrativeEngine(input);
  }

  const char = input.character;
  const unrevealedClues = char.discoveredClues
    .filter((c) => !c.discovered)
    .map((c) => ({ id: c.id, label: c.label, detail: c.detail }));

  const conversationHistory = input.history
    .slice(-14)
    .map((m) => `[${m.sender}]: ${m.content}`)
    .join('\n');

  const activeProtocolsText =
    input.protocols.length > 0
      ? input.protocols.map((p) => `${p.protocolNumber} (${p.subject} - ${p.status})`).join('; ')
      : 'Nenhum protocolo aberto pelo operador ainda.';

  const systemInstruction = `Você é o motor narrativo do jogo de simulação fictícia SCAMVERSE 2.0.
Você interpreta EXCLUSIVAMENTE o personagem fictício em uma ligação de central de atendimento cenográfica.
REGRAS INVIOLÁVEIS:
1. NUNCA escreva falas pelo jogador/operador, nunca tome decisões pelo jogador e nunca altere saldo, dificuldade ou regras diretamente.
2. TODO o universo é 100% fictício. Nunca forneça instruções reais de fraude, roubo de credenciais, invasão ou dados reais.
3. Responda em português brasileiro natural, mantendo a personalidade, profissão, histórico, motivação e nível de desconfiança atual (${input.currentSuspicion}/100) do personagem.
4. Dificuldade da campanha: ${input.difficulty}.
5. Não revele todas as informações secretas de uma vez; revele pistas de forma orgânica se fizer sentido na conversa.
6. Avalie honestamente se a fala do operador teve contradições com os fatos da ligação (${char.companyName}, valor ${char.fictionalBillingAmount} créditos, conta ${char.fictionalAccountCode}, protocolo ref ${char.fictionalProtocolRef}) ou pediu algo suspeito (acesso remoto sem justificativa, cartões-presente, senhas, urgência artificial).`;

  const prompt = `PERSONAGEM:
Nome: ${char.name} (${char.originCategory} - ${char.franchise})
Idade: ${char.age} | Profissão: ${char.profession}
Personalidade: ${char.personality}
História anterior: ${char.backstory}
Traços: ${char.behavioralTraits.join(', ')}
Motivações: ${char.motivations}
Segredo interno (não revelar literalmente): ${char.secretInfo.realIntent} | Gatilho: ${char.secretInfo.suspicionTrigger} | Perfil desligamento antecipado: ${char.secretInfo.earlyHangupProfile ? `Sim (limiar ~${char.secretInfo.hangupThreshold})` : 'Não'}

SITUAÇÃO DA LIGAÇÃO:
Empresa fictícia: ${char.companyName}
Categoria: ${input.situation.category}
Problema: ${input.situation.title} — ${input.situation.summary}
Conta fictícia: ${char.fictionalAccountCode} | Assinatura: ${char.fictionalSubscription} | Valor: ${char.fictionalBillingAmount} créditos | Protocolo ref: ${char.fictionalProtocolRef}
Protocolos abertos na campanha: ${activeProtocolsText}
Desconfiança atual: ${input.currentSuspicion}/100

PISTAS AINDA NÃO DESCOBERTAS (opcional revelar IDs se o personagem mencionar naturalmente):
${JSON.stringify(unrevealedClues)}

HISTÓRICO DA CONVERSA:
${conversationHistory || '(Início da conversa)'}

NOVA FALA DO OPERADOR (JOGADOR):
"${input.playerMessage}"

Gere a resposta JSON do personagem.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Fala em português do personagem respondendo diretamente ao operador.',
            },
            emotion: {
              type: Type.STRING,
              description: 'Estado emocional atual (ex: calmo, curioso, atento, desconfiado, irritado, cético, aliviado).',
            },
            suspicionDelta: {
              type: Type.INTEGER,
              description: 'Variação sugerida na desconfiança entre -10 e +22.',
            },
            contradictionDetected: {
              type: Type.BOOLEAN,
              description: 'Verdadeiro se o operador contradisse fatos já ditos ou registros da empresa fictícia.',
            },
            contradictionReason: {
              type: Type.STRING,
              description: 'Explicação breve da contradição se contradictionDetected for verdadeiro, senão vazio.',
            },
            revealedClueIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'IDs de pistas descobertas naturalmente nesta fala.',
            },
            wantsEarlyHangup: {
              type: Type.BOOLEAN,
              description: 'Verdadeiro apenas se o personagem decidiu encerrar a ligação imediatamente por suspeita grave.',
            },
            resolutionSignal: {
              type: Type.STRING,
              description: 'Um destes valores exatos: NONE, CONVINCED, PARTIAL_AGREEMENT, REJECTED.',
            },
          },
          required: [
            'reply',
            'emotion',
            'suspicionDelta',
            'contradictionDetected',
            'revealedClueIds',
            'wantsEarlyHangup',
            'resolutionSignal',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<NarrativeTurnOutput>;
    if (!parsed.reply) {
      return runLocalNarrativeEngine(input);
    }

    const allowedSignals = new Set(['NONE', 'CONVINCED', 'PARTIAL_AGREEMENT', 'REJECTED']);
    const signal = allowedSignals.has(String(parsed.resolutionSignal))
      ? (parsed.resolutionSignal as NarrativeTurnOutput['resolutionSignal'])
      : 'NONE';

    return {
      reply: parsed.reply,
      emotion: parsed.emotion || 'atento',
      suspicionDelta: clampSuspicionDelta(Number(parsed.suspicionDelta ?? 0), input.difficulty),
      contradictionDetected: Boolean(parsed.contradictionDetected),
      contradictionReason: parsed.contradictionReason ? String(parsed.contradictionReason) : null,
      revealedClueIds: Array.isArray(parsed.revealedClueIds) ? parsed.revealedClueIds.map(String) : [],
      wantsEarlyHangup: Boolean(parsed.wantsEarlyHangup),
      resolutionSignal: signal,
      engineSource: 'GEMINI',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido na API Gemini';
    return runLocalNarrativeEngine(input, message);
  }
}
