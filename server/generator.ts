import crypto from 'node:crypto';
import type {
  CharacterFullRecord,
  Difficulty,
  DiscoverableClue,
  OriginCategory,
  SituationCategory,
  SituationData,
} from '../src/types/game.ts';

interface CharacterSeed {
  key: string;
  name: string;
  originCategory: OriginCategory;
  franchise: string;
  age: number;
  profession: string;
  personality: string;
  backstory: string;
  behavioralTraits: string[];
  financialSituation: string;
  motivations: string;
  earlyHangupBias: number; // 0..1
}

const CHARACTER_SEEDS: CharacterSeed[] = [
  {
    key: 'gojo_satoru',
    name: 'Satoru Gojo',
    originCategory: 'Anime/Mangá',
    franchise: 'Jujutsu Kaisen (Universo Adaptado)',
    age: 29,
    profession: 'Professor e Consultor de Segurança Arcana',
    personality: 'Irônico, autoconfiante, desatento com burocracia, mas perspicaz quando nota padrões falsos',
    backstory: 'Comprou doces artesanais e equipamentos de proteção em lote e notou lançamentos estranhos na fatura cenográfica.',
    behavioralTraits: ['Faz piadas no meio da ligação', 'Testa a paciência do atendente', 'Detesta respostas ensaiadas'],
    financialSituation: 'Reserva alta de créditos fictícios, movimentação irregular',
    motivations: 'Resolver a pendência rápido sem perder o bom humor, a menos que sinta que está sendo enganado.',
    earlyHangupBias: 0.45,
  },
  {
    key: 'walter_white',
    name: 'Walter White',
    originCategory: 'Filme/Série',
    franchise: 'Breaking Bad (Universo Adaptado)',
    age: 52,
    profession: 'Professor de Química e Sócio de Lavanderia Industrial',
    personality: 'Calculista, orgulhoso, atento a números e extremamente desconfiado de contradições',
    backstory: 'Recebeu um alerta administrativo sobre uma cobrança duplicada de insumos laboratoriais na conta da família.',
    behavioralTraits: ['Questiona valores exatos', 'Exige nome de protocolo e supervisor', 'Reage mal a pressa artificial'],
    financialSituation: 'Fluxo de caixa tenso, controla cada crédito fictício',
    motivations: 'Garantir que nenhum registro financeiro fique inconsistente.',
    earlyHangupBias: 0.72,
  },
  {
    key: 'patrick_estrela',
    name: 'Patrick Estrela',
    originCategory: 'Desenho Animado',
    franchise: 'Bob Esponja (Universo Adaptado)',
    age: 31,
    profession: 'Especialista em Descanso Submarino',
    personality: 'Completamente distraído, confunde termos simples, acredita em explicações absurdas se forem gentis',
    backstory: 'Assinou três planos de streaming marítimo por engano enquanto tentava pedir um sorvete.',
    behavioralTraits: ['Esquece o motivo da própria ligação', 'Repete palavras fora de contexto', 'Se acalma com elogios simples'],
    financialSituation: 'Saldo baixo e assinaturas acumuladas sem perceber',
    motivations: 'Só quer entender por que sua televisão tem menos canais de culinária.',
    earlyHangupBias: 0.1,
  },
  {
    key: 'tony_stark',
    name: 'Tony Stark',
    originCategory: 'Filme/Série',
    franchise: 'Marvel (Universo Adaptado)',
    age: 46,
    profession: 'Engenheiro-Chefe e Diretor de Protótipos',
    personality: 'Rápido no raciocínio, impaciente com protocolos lentos, analisa falhas técnicas na hora',
    backstory: 'Um módulo corporativo disparou uma notificação de acesso remoto não solicitado no painel da oficina.',
    behavioralTraits: ['Interrompe explicações vagas', 'Pede precisão técnica', 'Detecta roteiros decorados'],
    financialSituation: 'Créditos ilimitados no simulador, zero tolerância a erro',
    motivations: 'Descobrir quem disparou a requisição e encerrar o ruído administrativo.',
    earlyHangupBias: 0.8,
  },
  {
    key: 'rick_sanchez',
    name: 'Rick Sanchez',
    originCategory: 'Desenho Animado',
    franchise: 'Rick and Morty (Universo Adaptado)',
    age: 70,
    profession: 'Cientista Independente de Garagem',
    personality: 'Cínico, imprevisível, zomba de sistemas corporativos e testa brechas lógicas',
    backstory: 'Uma entrega de peças interdimensionais ficou retida na triagem fiscal fictícia da Krypton Logística.',
    behavioralTraits: ['Questiona a autoridade da central', 'Muda de assunto bruscamente', 'Desliga se achar perda de tempo'],
    financialSituation: 'Contas fragmentadas em múltiplas corretoras fictícias',
    motivations: 'Liberar o pacote sem preencher formulários idiotas.',
    earlyHangupBias: 0.78,
  },
  {
    key: 'makima',
    name: 'Makima',
    originCategory: 'Anime/Mangá',
    franchise: 'Chainsaw Man (Universo Adaptado)',
    age: 27,
    profession: 'Diretora de Segurança Pública Setorial',
    personality: 'Educada, serena, intimidadora e observadora cirúrgica de inconsistências',
    backstory: 'Ligou para verificar uma divergência cadastral silenciosa vinculada a um contrato institucional.',
    behavioralTraits: ['Nunca eleva o tom de voz', 'Faz perguntas diretas que cercam o atendente', 'Registra cada contradição'],
    financialSituation: 'Conta corporativa auditada com rastreamento ativo',
    motivations: 'Avaliar se o atendente está seguindo normas legítimas ou escondendo irregularidades.',
    earlyHangupBias: 0.85,
  },
  {
    key: 'arthur_morgan',
    name: 'Arthur Morgan',
    originCategory: 'Videogame',
    franchise: 'Red Dead (Universo Adaptado)',
    age: 36,
    profession: 'Capataz de Transporte Rural',
    personality: 'Pragmático, direto, desconfia de bancos e tecnologia moderna, valoriza palavra firme',
    backstory: 'Tentou usar um cartão-presente para comprar suprimentos e o sistema acusou bloqueio preventivo.',
    behavioralTraits: ['Pede explicação em português claro', 'Odeia termos corporativos', 'Respeita honestidade direta'],
    financialSituation: 'Saldo moderado em conta poupança rural fictícia',
    motivations: 'Desbloquear seu saldo sem complicação nem enrolação.',
    earlyHangupBias: 0.55,
  },
  {
    key: 'homer_simpson',
    name: 'Homer Simpson',
    originCategory: 'Desenho Animado',
    franchise: 'Os Simpsons (Universo Adaptado)',
    age: 42,
    profession: 'Inspetor de Segurança de Usina',
    personality: 'Impulsivo, distraído, facilmente convencido por bônus ou descontos fictícios, mas se assusta fácil',
    backstory: 'Recebeu uma mensagem sobre renovação automática de assinatura de rosquinhas gourmet e ficou confuso.',
    behavioralTraits: ['Se distrai com comida', 'Reclama da cobrança mas esquece o valor', 'Fica ansioso se ouvir a palavra multa'],
    financialSituation: 'Orçamento apertado e parcelas atrasadas',
    motivations: 'Evitar que a esposa descubra a compra acidental.',
    earlyHangupBias: 0.18,
  },
  {
    key: 'levi_ackerman',
    name: 'Levi Ackerman',
    originCategory: 'Anime/Mangá',
    franchise: 'Attack on Titan (Universo Adaptado)',
    age: 34,
    profession: 'Comandante de Logística Tática',
    personality: 'Seco, objetivo, intolerante a mentiras ou desorganização, exige eficiência imediata',
    backstory: 'Detectou uma taxa de manutenção indevida na conta da equipe de limpeza e suprimentos.',
    behavioralTraits: ['Respostas curtas', 'Corta rodeios imediatamente', 'Desliga sem avisar se sentir incompetência'],
    financialSituation: 'Conta controlada com orçamento rígido',
    motivations: 'Estorno imediato ou protocolo formal assinado.',
    earlyHangupBias: 0.82,
  },
  {
    key: 'phoenix_wright',
    name: 'Phoenix Wright',
    originCategory: 'Videogame',
    franchise: 'Ace Attorney (Universo Adaptado)',
    age: 28,
    profession: 'Advogado de Defesa Civil',
    personality: 'Atento a datas, números e contradições verbais; aponta inconsistências imediatamente',
    backstory: 'Analisa uma contestação de cobrança para um cliente e ligou para testar a coerência da central.',
    behavioralTraits: ['Compara o que foi dito antes com o que foi dito agora', 'Pede número de protocolo exato', 'Constrói linha do tempo'],
    financialSituation: 'Equilibrada, foco total em evidências',
    motivations: 'Documentar tudo para audiência administrativa.',
    earlyHangupBias: 0.75,
  },
  {
    key: 'michael_scott',
    name: 'Michael Scott',
    originCategory: 'Filme/Série',
    franchise: 'The Office (Universo Adaptado)',
    age: 45,
    profession: 'Gerente Regional de Papelaria',
    personality: 'Carente de aprovação, fala demais, tenta ser engraçado e se atrapalha com senhas fictícias',
    backstory: 'Comprou vales-presente para premiar funcionários e agora não sabe onde ativar.',
    behavioralTraits: ['Conta histórias do escritório', 'Pede elogios', 'Confunde nomes de setores'],
    financialSituation: 'Usa cartão corporativo da filial sem ler o regulamento',
    motivations: 'Resolver antes que o setor financeiro da matriz perceba.',
    earlyHangupBias: 0.2,
  },
  {
    key: 'sherlock_holmes',
    name: 'Sherlock Holmes',
    originCategory: 'Filme/Série',
    franchise: 'Sherlock (Universo Adaptado)',
    age: 38,
    profession: 'Consultor Investigativo Independente',
    personality: 'Observador implacável, nota hesitação, ruído, incoerência de horários e jargão falso',
    backstory: 'Ligou após cruzar três registros divergentes no portal público da Nexora Serviços.',
    behavioralTraits: ['Dedução rápida', 'Faz perguntas armadilha', 'Encerra a ligação se confirmar fraude narrativa'],
    financialSituation: 'Irrelevante para ele — movido por curiosidade investigativa',
    motivations: 'Testar a integridade da central e coletar indícios.',
    earlyHangupBias: 0.92,
  },
  {
    key: 'marlene_albuquerque',
    name: 'Dona Marlene Albuquerque',
    originCategory: 'Nome Comum',
    franchise: 'SCAMVERSE Civil',
    age: 64,
    profession: 'Aposentada e Síndica de Condomínio',
    personality: 'Atenciosa, fala com educação, mas o neto a alertou sobre ligações estranhas',
    backstory: 'Notou um desconto pequeno de assinatura de energia e quer confirmar se é do prédio ou pessoal.',
    behavioralTraits: ['Anota tudo em um caderno', 'Repete números para conferir', 'Fica receosa com pedidos urgentes'],
    financialSituation: 'Pensão fixa e conta conjunta organizada',
    motivations: 'Ter certeza absoluta de que o condomínio não será prejudicado.',
    earlyHangupBias: 0.4,
  },
  {
    key: 'horacio_bittencourt',
    name: 'Delegado Horácio Bittencourt',
    originCategory: 'Original',
    franchise: 'SCAMVERSE Auditoria',
    age: 49,
    profession: 'Investigador de Fraudes Corporativas Fictícias',
    personality: 'Frio, metódico, conhece os roteiros de centrais suspeitas e faz perguntas de checagem cruzada',
    backstory: 'Recebeu encaminhamento interno de uma denúncia recente e está auditando o atendimento em campo.',
    behavioralTraits: ['Pede razão social e protocolo', 'Verifica coerência de taxas', 'Abre ocorrência no DarkTrace se detectar irregularidade'],
    financialSituation: 'Conta institucional monitorada',
    motivations: 'Confirmar se o operador respeita procedimentos legítimos.',
    earlyHangupBias: 0.9,
  },
  {
    key: 'camila_takahashi',
    name: 'Camila Takahashi',
    originCategory: 'Nome Comum',
    franchise: 'SCAMVERSE Civil',
    age: 26,
    profession: 'Designer de Interfaces Freelancer',
    personality: 'Ocupada, prática, usa termos digitais, desconfia se pedirem acesso remoto sem necessidade',
    backstory: 'Sua conta de nuvem fictícia exibiu um aviso de renovação dobrada.',
    behavioralTraits: ['Resolve tudo por texto rápido', 'Questiona links e sessões remotas', 'Valoriza transparência'],
    financialSituation: 'Renda variável, organiza faturas em planilhas',
    motivations: 'Corrigir a fatura antes do fechamento do mês.',
    earlyHangupBias: 0.62,
  },
  {
    key: 'geralt_rivia',
    name: 'Geralt de Rívia',
    originCategory: 'Videogame',
    franchise: 'The Witcher (Universo Adaptado)',
    age: 58,
    profession: 'Prestador de Serviços de Controle de Pragas Rurais',
    personality: 'Lacônico, desconfiado de contratos com letras miúdas, direto ao ponto',
    backstory: 'Um pagamento por serviço executado ficou retido na compensação bancária cenográfica.',
    behavioralTraits: ['Poucas palavras', 'Não tolera desculpas circulares', 'Detesta taxas ocultas'],
    financialSituation: 'Recebe por contrato concluído',
    motivations: 'Liberar os créditos devidos e seguir viagem.',
    earlyHangupBias: 0.7,
  },
];

const FICTIONAL_COMPANIES = [
  'Nexora Serviços',
  'Vértice Telecom',
  'Solstice Energia',
  'Cromos Pagamentos',
  'Aether Cloud',
  'Horizonte Seguros',
  'Lumen Entretenimento',
  'Krypton Logística',
];

const SITUATION_TEMPLATES: Array<{
  category: SituationCategory;
  title: string;
  contactReason: string;
  mainProblem: string;
  objectives: string[];
  complexity: number;
  riskFactor: number;
}> = [
  {
    category: 'Problemas financeiros',
    title: 'Cobrança duplicada em fatura mensal',
    contactReason: 'Contestar lançamento repetido identificado no extrato demonstrativo',
    mainProblem: 'Sistema registrou duas cobranças idênticas no mesmo ciclo de fechamento.',
    objectives: ['Obter explicação plausível', 'Confirmar protocolo ou estorno', 'Evitar novas cobranças'],
    complexity: 2,
    riskFactor: 2,
  },
  {
    category: 'Reclamações',
    title: 'Atendimento anterior sem conclusão',
    contactReason: 'Reclamar de protocolo aberto há dias sem retorno do setor responsável',
    mainProblem: 'O cadastro aponta pendência administrativa que nunca foi transferida corretamente.',
    objectives: ['Exigir posicionamento claro', 'Validar histórico do protocolo', 'Cobrar registro formal'],
    complexity: 3,
    riskFactor: 3,
  },
  {
    category: 'Problemas comerciais',
    title: 'Divergência em renovação de assinatura',
    contactReason: 'Entender aumento inesperado no valor do plano corporativo/pessoal',
    mainProblem: 'Plano básico migrou automaticamente para pacote premium sem aviso prévio claro.',
    objectives: ['Revisar plano contratado', 'Solicitar ajuste de tarifa', 'Confirmar data de renovação'],
    complexity: 2,
    riskFactor: 2,
  },
  {
    category: 'Problemas tecnológicos',
    title: 'Alerta de acesso remoto ou bloqueio de painel',
    contactReason: 'Verificar aviso de sessão de diagnóstico pendente no portal',
    mainProblem: 'Terminal do cliente exibiu código cenográfico de sincronização pendente.',
    objectives: ['Entender origem do alerta', 'Confirmar se acesso é legítimo', 'Proteger conta fictícia'],
    complexity: 4,
    riskFactor: 4,
  },
  {
    category: 'Mal-entendidos',
    title: 'Confusão com vale-presente promocional',
    contactReason: 'Saber por que um cartão-presente fictício aparece como reservado',
    mainProblem: 'O cliente tentou resgatar benefício promocional em empresa parceira errada.',
    objectives: ['Esclarecer categoria do vale', 'Confirmar status no sistema', 'Evitar perda do crédito'],
    complexity: 1,
    riskFactor: 1,
  },
  {
    category: 'Problemas administrativos',
    title: 'Inconsistência em cadastro e titularidade',
    contactReason: 'Corrigir divergência cadastral antes do bloqueio preventivo',
    mainProblem: 'Dados públicos no módulo Identity não batem com o contrato recente.',
    objectives: ['Conferir informações públicas', 'Abrir protocolo de atualização', 'Evitar suspensão'],
    complexity: 3,
    riskFactor: 3,
  },
  {
    category: 'Problemas familiares',
    title: 'Compra acidental em conta compartilhada',
    contactReason: 'Verificar quem autorizou movimentação recente no cartão familiar',
    mainProblem: 'Familiar utilizou o cartão demonstrativo para assinatura de entretenimento.',
    objectives: ['Identificar origem do gasto', 'Avaliar cancelamento', 'Registrar observação'],
    complexity: 2,
    riskFactor: 2,
  },
  {
    category: 'Situações cotidianas',
    title: 'Dúvida simples sobre vencimento de fatura',
    contactReason: 'Confirmar se o pagamento em compensação já foi reconhecido',
    mainProblem: 'Boleto cenográfico foi quitado na véspera e ainda consta em processamento.',
    objectives: ['Confirmar prazo de compensação', 'Receber orientação objetiva'],
    complexity: 1,
    riskFactor: 1,
  },
  {
    category: 'Situações absurdas',
    title: 'Assinatura involuntária de pacote exótico',
    contactReason: 'Questionar cobrança de serviço fictício inusitado no extrato',
    mainProblem: 'Sistema ativou pacote experimental de telemetria doméstica sem sentido.',
    objectives: ['Descobrir o que é o serviço', 'Garantir cancelamento imediato'],
    complexity: 2,
    riskFactor: 2,
  },
  {
    category: 'Investigações',
    title: 'Auditoria cruzada de protocolo suspeito',
    contactReason: 'Checar coerência das informações fornecidas pela central de atendimento',
    mainProblem: 'Existe ocorrência prévia sinalizando inconsistência documental na região.',
    objectives: ['Testar veracidade das respostas', 'Coletar dados de protocolo', 'Identificar contradições'],
    complexity: 5,
    riskFactor: 5,
  },
  {
    category: 'Acontecimentos inesperados',
    title: 'Bloqueio preventivo durante manutenção sistêmica',
    contactReason: 'Restabelecer acesso a créditos retidos após atualização de política',
    mainProblem: 'Nova regra interna da empresa fictícia congelou movimentações acima da média.',
    objectives: ['Entender nova política', 'Desbloquear conta sem riscos', 'Validar setor responsável'],
    complexity: 4,
    riskFactor: 4,
  },
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export interface RecentGenerationItem {
  character_key: string;
  franchise: string;
  profession: string;
  problem: string;
  personality: string;
}

export function generateCallScenario(
  difficulty: Difficulty,
  recentHistory: RecentGenerationItem[],
  returningCandidate?: { callId: string; characterName: string; companyName: string } | null
): { character: CharacterFullRecord; situation: SituationData } {
  const recentKeys = new Set(recentHistory.slice(0, 8).map((r) => r.character_key));
  const recentFranchises = new Set(recentHistory.slice(0, 4).map((r) => r.franchise));
  const recentProblems = new Set(recentHistory.slice(0, 5).map((r) => r.problem));

  let candidatePool = CHARACTER_SEEDS.filter((c) => !recentKeys.has(c.key));
  if (candidatePool.length === 0) candidatePool = CHARACTER_SEEDS;

  // On Desafio/Difícil, weight toward sharper/investigator characters; on Fácil, toward distracted/casual
  let weightedPool = candidatePool.filter((c) => !recentFranchises.has(c.franchise));
  if (weightedPool.length === 0) weightedPool = candidatePool;

  if (difficulty === 'FÁCIL') {
    const easyFav = weightedPool.filter((c) => c.earlyHangupBias <= 0.5);
    if (easyFav.length > 0) weightedPool = easyFav;
  } else if (difficulty === 'DESAFIO') {
    const hardFav = weightedPool.filter((c) => c.earlyHangupBias >= 0.65);
    if (hardFav.length > 0) weightedPool = hardFav;
  }

  let chosenSeed = randomItem(weightedPool);
  if (returningCandidate) {
    const found = CHARACTER_SEEDS.find((s) => s.name === returningCandidate.characterName);
    if (found) chosenSeed = found;
  }

  let sitPool = SITUATION_TEMPLATES.filter((s) => !recentProblems.has(s.title));
  if (sitPool.length === 0) sitPool = SITUATION_TEMPLATES;

  if (difficulty === 'FÁCIL') {
    const easySit = sitPool.filter((s) => s.complexity <= 3 && s.category !== 'Investigações');
    if (easySit.length > 0) sitPool = easySit;
  } else if (difficulty === 'DESAFIO') {
    const hardSit = sitPool.filter((s) => s.complexity >= 3);
    if (hardSit.length > 0) sitPool = hardSit;
  }

  const chosenSit = randomItem(sitPool);
  const companyName = returningCandidate?.companyName ?? randomItem(FICTIONAL_COMPANIES);

  const baseSuspicionByDifficulty: Record<Difficulty, [number, number]> = {
    FÁCIL: [4, 14],
    MÉDIO: [12, 24],
    DIFÍCIL: [22, 36],
    DESAFIO: [32, 48],
  };
  const [minSusp, maxSusp] = baseSuspicionByDifficulty[difficulty];
  const initialSuspicion = randomInt(minSusp, maxSusp);

  // Early hangup threshold: investigators/impatient characters on higher difficulties can hang up before 100
  let hangupThreshold = 100;
  let earlyHangupProfile = false;
  if (
    (difficulty === 'DESAFIO' && chosenSeed.earlyHangupBias >= 0.65) ||
    (difficulty === 'DIFÍCIL' && chosenSeed.earlyHangupBias >= 0.78) ||
    (chosenSit.category === 'Investigações' && chosenSeed.earlyHangupBias >= 0.7)
  ) {
    earlyHangupProfile = true;
    hangupThreshold = difficulty === 'DESAFIO' ? randomInt(68, 84) : randomInt(78, 90);
  }

  const fictionalAccountCode = `CTA-${randomInt(1000, 9999)}-${randomInt(10, 99)}`;
  const fictionalProtocolRef = `PRT-${new Date().getFullYear()}-${randomInt(1000, 9999)}`;
  const fictionalBillingAmount = randomInt(49, 480);
  const subscriptions = [
    `${companyName} Essencial`,
    `${companyName} Corporativo Plus`,
    `${companyName} Proteção Digital`,
    `${companyName} Fluxo Ilimitado`,
  ];
  const fictionalSubscription = randomItem(subscriptions);

  const discoverableClues: DiscoverableClue[] = [
    {
      id: 'clue_1',
      label: 'Origem da divergência',
      detail: `O registro ${fictionalProtocolRef} aponta cobrança de ${fictionalBillingAmount} créditos referente ao plano ${fictionalSubscription}.`,
      discovered: false,
      source: 'PROTOCOLO',
    },
    {
      id: 'clue_2',
      label: 'Perfil de atenção do cliente',
      detail: `${chosenSeed.name} costuma reagir quando percebe contradições sobre ${chosenSit.category.toLowerCase()}.`,
      discovered: false,
      source: 'CONVERSA',
    },
    {
      id: 'clue_3',
      label: 'Situação cadastral verificada',
      detail: `Conta ${fictionalAccountCode} vinculada à ${companyName} está ${difficulty === 'DESAFIO' ? 'sob auditoria preventiva' : 'em verificação padrão'}.`,
      discovered: false,
      source: 'IDENTITY',
    },
  ];

  const secretTriggers: Record<Difficulty, string> = {
    FÁCIL: 'Pedir dados desnecessários repetidamente ou ignorar o problema principal.',
    MÉDIO: 'Apresentar valores diferentes do extrato ou evitar informar protocolo.',
    DIFÍCIL: 'Contradizer fatos anteriores, pressionar por acesso remoto sem motivo ou inventar taxas.',
    DESAFIO: 'Qualquer inconsistência de protocolo, jargão suspeito ou desvio de política oficial.',
  };

  const character: CharacterFullRecord = {
    id: crypto.randomUUID(),
    name: chosenSeed.name,
    originCategory: chosenSeed.originCategory,
    franchise: chosenSeed.franchise,
    age: chosenSeed.age,
    profession: chosenSeed.profession,
    personality: chosenSeed.personality,
    backstory: returningCandidate
      ? `${chosenSeed.backstory} Além disso, está retornando após um atendimento anterior inconclusivo na ${companyName}.`
      : chosenSeed.backstory,
    contactReason: chosenSit.contactReason,
    mainProblem: chosenSit.mainProblem,
    objectives: chosenSit.objectives,
    knownInfo: {
      Nome: chosenSeed.name,
      Empresa: companyName,
      Assunto: chosenSit.title,
      ContaFicticia: fictionalAccountCode,
      Assinatura: fictionalSubscription,
    },
    discoveredClues: discoverableClues,
    financialSituation: chosenSeed.financialSituation,
    history: returningCandidate
      ? `Retorno narrativo referente ao atendimento #${returningCandidate.callId.slice(0, 6)}.`
      : `Primeiro contato registrado neste ciclo para ${companyName}.`,
    motivations: chosenSeed.motivations,
    behavioralTraits: chosenSeed.behavioralTraits,
    companyName,
    fictionalAccountCode,
    fictionalProtocolRef,
    fictionalBillingAmount,
    fictionalSubscription,
    returningFromCallId: returningCandidate?.callId ?? null,
    secretInfo: {
      realIntent:
        chosenSit.category === 'Investigações' || difficulty === 'DESAFIO'
          ? 'Verificar se o atendente comete irregularidades ou contradições para reportar à auditoria.'
          : 'Resolver o impasse ou testar a credibilidade do atendente antes de aceitar qualquer encaminhamento.',
      hiddenFact: `Valor exato contestado: ${fictionalBillingAmount} créditos na assinatura ${fictionalSubscription}.`,
      suspicionTrigger: secretTriggers[difficulty],
      earlyHangupProfile,
      hangupThreshold,
      vulnerability:
        difficulty === 'FÁCIL'
          ? 'Tende a confiar quando o atendente demonstra calma e usa o protocolo correto.'
          : 'Só reduz desconfiança com coerência factual, clareza administrativa e sem pressa.',
    },
  };

  const situation: SituationData = {
    category: chosenSit.category,
    companyName,
    title: chosenSit.title,
    summary: chosenSit.mainProblem,
    complexity: chosenSit.complexity,
    riskFactor: chosenSit.riskFactor,
    initialSuspicion,
  };

  return { character, situation };
}
