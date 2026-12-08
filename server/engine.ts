import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type {
  AppUniverseData,
  CallMessage,
  CallNote,
  CallOutcome,
  CallSession,
  CampaignSettings,
  CampaignState,
  CampaignStatus,
  CareerGoals,
  CharacterFullRecord,
  CharacterPublicView,
  CustomCommand,
  CustomRule,
  Difficulty,
  InvestigationRecord,
  NotificationRecord,
  ProtocolRecord,
  SituationData,
  StaffMember,
  StaffRoleTitle,
  SuspicionBand,
  TransactionRecord,
} from '../src/types/game.ts';
import { generateCallScenario, type RecentGenerationItem } from './generator.ts';
import { generateCharacterReply } from './narrative.ts';

export const ROLES_ORDER: StaffRoleTitle[] = [
  'Funcionário iniciante',
  'Atendente',
  'Atendente experiente',
  'Operador sênior',
  'Supervisor',
  'Gerente',
];

export const VALID_TRANSFER_SECTORS = [
  'Financeiro',
  'Comercial',
  'Suporte técnico',
  'Cadastro',
  'Supervisão',
  'Reclamações',
  'Segurança',
];

export function getSuspicionBand(value: number): SuspicionBand {
  if (value >= 100) return 'Limite atingido';
  if (value >= 80) return 'Extremamente desconfiado';
  if (value >= 60) return 'Muito desconfiado';
  if (value >= 40) return 'Desconfiado';
  if (value >= 20) return 'Atento';
  return 'Tranquilo';
}

export function sanitizeCharacter(full: CharacterFullRecord): CharacterPublicView {
  // Never expose secretInfo to client
  const { secretInfo: _secret, ...publicView } = full;
  return publicView;
}

export function getCareerGoals(role: StaffRoleTitle, warnings: number): CareerGoals {
  const idx = ROLES_ORDER.indexOf(role);
  if (idx === -1 || idx === ROLES_ORDER.length - 1) {
    return {
      nextRole: null,
      requiredSuccessCalls: 0,
      requiredReputation: 0,
      requiredMinBalance: 0,
      maxActiveInvestigations: 0,
      warningsCount: warnings,
    };
  }
  const nextRole = ROLES_ORDER[idx + 1];
  const requirements: Record<StaffRoleTitle, Omit<CareerGoals, 'nextRole' | 'warningsCount'>> = {
    'Funcionário iniciante': {
      requiredSuccessCalls: 2,
      requiredReputation: 20,
      requiredMinBalance: 150,
      maxActiveInvestigations: 2,
    },
    Atendente: {
      requiredSuccessCalls: 5,
      requiredReputation: 45,
      requiredMinBalance: 450,
      maxActiveInvestigations: 2,
    },
    'Atendente experiente': {
      requiredSuccessCalls: 9,
      requiredReputation: 75,
      requiredMinBalance: 900,
      maxActiveInvestigations: 1,
    },
    'Operador sênior': {
      requiredSuccessCalls: 14,
      requiredReputation: 110,
      requiredMinBalance: 1500,
      maxActiveInvestigations: 1,
    },
    Supervisor: {
      requiredSuccessCalls: 20,
      requiredReputation: 150,
      requiredMinBalance: 2400,
      maxActiveInvestigations: 0,
    },
    Gerente: {
      requiredSuccessCalls: 0,
      requiredReputation: 0,
      requiredMinBalance: 0,
      maxActiveInvestigations: 0,
    },
  };
  return {
    nextRole,
    ...requirements[role],
    warningsCount: warnings,
  };
}

function createInitialUniverse(): AppUniverseData {
  return {
    anyviewerSessions: [
      {
        id: 'av_init_1',
        code: 'AV-402-881',
        targetName: 'Terminal Treinamento #04',
        status: 'ENCERRADO',
        alerts: ['Sessão demonstrativa encerrada automaticamente após diagnóstico.'],
        startedAt: new Date().toISOString(),
        endedAt: new Date().toISOString(),
      },
    ],
    identityLookups: [],
    creditCards: [
      {
        id: 'cc_demo_1',
        holder: 'Cartão Corporativo Cenográfico A',
        maskedNumber: '**** **** **** 4012',
        brand: 'Cromos Demo',
        demoLimit: 2500,
        demoBalance: 1840,
        status: 'ATIVO_DEMO',
        history: ['Emissão cenográfica inicial para testes internos'],
      },
      {
        id: 'cc_demo_2',
        holder: 'Cartão Corporativo Cenográfico B',
        maskedNumber: '**** **** **** 8890',
        brand: 'Nexora Card Demo',
        demoLimit: 1200,
        demoBalance: 320,
        status: 'EM_VERIFICACAO',
        history: ['Aguardando conferência cadastral fictícia'],
      },
    ],
    giftCards: [
      {
        id: 'gc_1',
        brand: 'Lumen Pass Demo',
        category: 'Entretenimento',
        demoCode: 'DEMO-LUM-001',
        creditsValue: 100,
        status: 'DISPONIVEL_DEMO',
        log: 'Item cenográfico em estoque',
      },
      {
        id: 'gc_2',
        brand: 'Nexora Store Demo',
        category: 'Serviços',
        demoCode: 'DEMO-NEX-002',
        creditsValue: 250,
        status: 'RESERVADO_DEMO',
        log: 'Reservado para referência de atendimento',
      },
      {
        id: 'gc_3',
        brand: 'Solstice Energia Bônus',
        category: 'Desconto Fatura',
        demoCode: 'DEMO-SOL-003',
        creditsValue: 150,
        status: 'DISPONIVEL_DEMO',
        log: 'Voucher institucional fictício',
      },
    ],
    bankAccounts: [
      {
        id: 'bk_1',
        holder: 'Central SCAMVERSE Operacional',
        accountCode: 'SCV-0001-0',
        bankName: 'Banco Cromos Fictício',
        balance: 0,
        status: 'REGULAR',
        statements: [{ date: new Date().toISOString(), label: 'Abertura de conta cenográfica', delta: 0 }],
      },
    ],
    browserHistory: ['central.scamverse', 'nexora.scamverse'],
  };
}

function createInitialStaff(db: DatabaseSync, campaignId: string): void {
  const members: Array<Omit<StaffMember, 'id'>> = [
    {
      name: 'Helena Queiroz',
      role: 'Supervisor',
      personality: 'Exigente, analítica e atenta ao cumprimento das metas diárias.',
      history: 'Supervisiona a equipe de atendimento há 6 anos na Central SCAMVERSE.',
      relationship: 10,
      opinion: 'Observando seu início de turno com cautela.',
      lastMessage: 'Mantenha a desconfiança dos clientes sob controle e registre tudo em protocolo.',
    },
    {
      name: 'Dr. Marcos Viana',
      role: 'Gerente',
      personality: 'Pragmático, focado em resultado financeiro fictício e baixa exposição a auditorias.',
      history: 'Autoriza promoções de cargo e revisa relatórios do DarkTrace.',
      relationship: 0,
      opinion: 'Aguardando consistência nos seus primeiros atendimentos.',
      lastMessage: 'Promoções exigem saldo, reputação e ficha limpa no DarkTrace.',
    },
    {
      name: 'Lucas Ribeiro',
      role: 'Operador',
      personality: 'Comunicativo, competitivo e sempre atento aos rumores dos corredores.',
      history: 'Entrou no turno anterior e já recebeu uma advertência por transferência sem justificativa.',
      relationship: 25,
      opinion: 'Parceiro de baia; costuma dar dicas práticas sobre o sistema.',
      lastMessage: 'Dica: nunca transfira sem justificativa e confira o Victim Profile durante a chamada.',
    },
    {
      name: 'Sílvia Nogueira',
      role: 'Auditor',
      personality: 'Imparcial, reservada e responsável pelo módulo DarkTrace.',
      history: 'Audita reclamações, contradições e denúncias acumuladas.',
      relationship: -5,
      opinion: 'Monitoramento padrão ativo.',
      lastMessage: 'Toda inconsistência registrada gera rastreamento automático.',
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO staff_members (id, campaign_id, name, role, personality, history, relationship, opinion, last_message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const m of members) {
    stmt.run(
      crypto.randomUUID(),
      campaignId,
      m.name,
      m.role,
      m.personality,
      m.history,
      m.relationship,
      m.opinion,
      m.lastMessage
    );
  }
}

export function addNotification(
  db: DatabaseSync,
  campaignId: string,
  type: NotificationRecord['type'],
  title: string,
  description: string,
  origin: string
): void {
  db.prepare(`
    INSERT INTO notifications (id, campaign_id, type, title, description, origin, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(crypto.randomUUID(), campaignId, type, title, description, origin, new Date().toISOString());
}

export function recordTransaction(
  db: DatabaseSync,
  params: {
    campaignId: string;
    callId: string | null;
    idempotencyKey: string;
    amount: number;
    txType: TransactionRecord['txType'];
    description: string;
    justification: string;
  }
): { applied: boolean; newBalance: number } {
  const existing = db
    .prepare('SELECT id FROM transactions WHERE idempotency_key = ?')
    .get(params.idempotencyKey) as { id: string } | undefined;

  const campaign = db
    .prepare('SELECT balance, total_earned, total_lost, universe_json FROM campaigns WHERE id = ?')
    .get(params.campaignId) as
    | { balance: number; total_earned: number; total_lost: number; universe_json: string }
    | undefined;

  if (!campaign) {
    throw new Error('Campanha não encontrada para movimentação financeira.');
  }
  if (existing) {
    return { applied: false, newBalance: campaign.balance };
  }

  const balanceBefore = Number(campaign.balance);
  const delta = params.txType === 'PERDA' || params.txType === 'MULTA' ? -Math.abs(params.amount) : Math.abs(params.amount);
  const balanceAfter = Math.round((balanceBefore + delta) * 100) / 100;
  const newEarned = delta > 0 ? Number(campaign.total_earned) + delta : Number(campaign.total_earned);
  const newLost = delta < 0 ? Number(campaign.total_lost) + Math.abs(delta) : Number(campaign.total_lost);
  const now = new Date().toISOString();

  const universe = JSON.parse(campaign.universe_json || '{}') as AppUniverseData;
  if (universe.bankAccounts && universe.bankAccounts.length > 0) {
    universe.bankAccounts[0].balance = balanceAfter;
    universe.bankAccounts[0].statements.unshift({
      date: now,
      label: params.description,
      delta,
    });
    universe.bankAccounts[0].statements = universe.bankAccounts[0].statements.slice(0, 30);
  }

  db.prepare(`
    INSERT INTO transactions (id, idempotency_key, campaign_id, call_id, amount, tx_type, description, justification, balance_before, balance_after, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    params.idempotencyKey,
    params.campaignId,
    params.callId,
    Math.abs(params.amount),
    params.txType,
    params.description,
    params.justification,
    balanceBefore,
    balanceAfter,
    now
  );

  db.prepare(`
    UPDATE campaigns
    SET balance = ?, total_earned = ?, total_lost = ?, universe_json = ?, updated_at = ?
    WHERE id = ?
  `).run(balanceAfter, newEarned, newLost, JSON.stringify(universe), now, params.campaignId);

  addNotification(
    db,
    params.campaignId,
    'FINANCEIRO',
    delta >= 0 ? `+${delta} créditos registrados` : `-${Math.abs(delta)} créditos descontados`,
    `${params.description} — ${params.justification}`,
    'MoneyFlow'
  );

  return { applied: true, newBalance: balanceAfter };
}

export function createCampaign(
  db: DatabaseSync,
  difficulty: Difficulty,
  operatorName = 'Operador Padrão'
): CampaignState {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const defaultSettings: CampaignSettings = {
    soundEnabled: true,
    aiNarrativeEnabled: true,
    autoRingNextCall: false,
    compactPanels: false,
  };
  const universe = createInitialUniverse();

  db.prepare(`
    INSERT INTO campaigns (
      id, operator_name, difficulty, status, role, balance, total_earned, total_lost,
      reputation, warnings, calls_total, calls_success, calls_failed, calls_refused,
      calls_client_hangup, pending_reset_confirm, pending_transfer_json, pending_close_confirm,
      custom_rules_json, custom_commands_json, settings_json, universe_json, created_at, updated_at
    ) VALUES (?, ?, ?, 'ACTIVE', 'Funcionário iniciante', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, '[]', '[]', ?, ?, ?, ?)
  `).run(id, operatorName, difficulty, JSON.stringify(defaultSettings), JSON.stringify(universe), now, now);

  createInitialStaff(db, id);
  addNotification(
    db,
    id,
    'AVALIACAO',
    'Campanha iniciada na Central SCAMVERSE',
    `Dificuldade definida em ${difficulty}. Cargo inicial: Funcionário iniciante.`,
    'Sistema Central'
  );

  return getCampaignState(db, id)!;
}

export function getLatestCampaignId(db: DatabaseSync): string | null {
  const row = db.prepare('SELECT id FROM campaigns ORDER BY updated_at DESC LIMIT 1').get() as
    | { id: string }
    | undefined;
  return row ? row.id : null;
}

function hydrateCallRow(db: DatabaseSync, row: Record<string, unknown>): CallSession {
  const fullChar = JSON.parse(String(row.character_json)) as CharacterFullRecord;
  const situation = JSON.parse(String(row.situation_json)) as SituationData;
  const contradictions = JSON.parse(String(row.contradictions_json || '[]')) as string[];
  const notes = JSON.parse(String(row.notes_json || '[]')) as CallNote[];
  const msgRows = db
    .prepare('SELECT * FROM messages WHERE call_id = ? ORDER BY created_at ASC')
    .all(String(row.id)) as Array<Record<string, unknown>>;

  const messages: CallMessage[] = msgRows.map((m) => ({
    id: String(m.id),
    callId: String(m.call_id),
    sender: String(m.sender) as CallMessage['sender'],
    content: String(m.content),
    suspicionBefore: Number(m.suspicion_before),
    suspicionAfter: Number(m.suspicion_after),
    createdAt: String(m.created_at),
  }));

  const suspicion = Number(row.suspicion);
  return {
    id: String(row.id),
    campaignId: String(row.campaign_id),
    character: sanitizeCharacter(fullChar),
    situation,
    status: String(row.status) as CallSession['status'],
    suspicion,
    suspicionBand: getSuspicionBand(suspicion),
    outcome: String(row.outcome) as CallOutcome,
    endReason: row.end_reason ? String(row.end_reason) : null,
    classification: row.classification ? String(row.classification) : null,
    startedAt: String(row.started_at),
    endedAt: row.ended_at ? String(row.ended_at) : null,
    durationSeconds: Number(row.duration_seconds),
    financialDelta: Number(row.financial_delta),
    reputationDelta: Number(row.reputation_delta),
    contradictions,
    notes,
    messages,
  };
}

export function getCampaignState(db: DatabaseSync, campaignId: string): CampaignState | null {
  const row = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;

  const activeCallRow = db
    .prepare("SELECT * FROM calls WHERE campaign_id = ? AND status != 'ENDED' ORDER BY started_at DESC LIMIT 1")
    .get(campaignId) as Record<string, unknown> | undefined;

  const recentCallRows = db
    .prepare("SELECT * FROM calls WHERE campaign_id = ? AND status = 'ENDED' ORDER BY ended_at DESC LIMIT 30")
    .all(campaignId) as Array<Record<string, unknown>>;

  const txRows = db
    .prepare('SELECT * FROM transactions WHERE campaign_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(campaignId) as Array<Record<string, unknown>>;

  const protocolRows = db
    .prepare('SELECT * FROM protocols WHERE campaign_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(campaignId) as Array<Record<string, unknown>>;

  const invRows = db
    .prepare('SELECT * FROM investigations WHERE campaign_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(campaignId) as Array<Record<string, unknown>>;

  const notifRows = db
    .prepare('SELECT * FROM notifications WHERE campaign_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(campaignId) as Array<Record<string, unknown>>;

  const staffRows = db
    .prepare('SELECT * FROM staff_members WHERE campaign_id = ?')
    .all(campaignId) as Array<Record<string, unknown>>;

  const role = String(row.role) as StaffRoleTitle;
  const warnings = Number(row.warnings);

  return {
    id: String(row.id),
    operatorName: String(row.operator_name),
    difficulty: String(row.difficulty) as Difficulty,
    status: String(row.status) as CampaignStatus,
    role,
    balance: Number(row.balance),
    totalEarned: Number(row.total_earned),
    totalLost: Number(row.total_lost),
    reputation: Number(row.reputation),
    warnings,
    callsTotal: Number(row.calls_total),
    callsSuccess: Number(row.calls_success),
    callsFailed: Number(row.calls_failed),
    callsRefused: Number(row.calls_refused),
    callsClientHangup: Number(row.calls_client_hangup),
    pendingResetConfirm: Boolean(row.pending_reset_confirm),
    pendingTransfer: row.pending_transfer_json ? JSON.parse(String(row.pending_transfer_json)) : null,
    pendingCloseConfirm: Boolean(row.pending_close_confirm),
    goals: getCareerGoals(role, warnings),
    settings: JSON.parse(String(row.settings_json || '{}')) as CampaignSettings,
    customRules: JSON.parse(String(row.custom_rules_json || '[]')) as CustomRule[],
    customCommands: JSON.parse(String(row.custom_commands_json || '[]')) as CustomCommand[],
    activeCall: activeCallRow ? hydrateCallRow(db, activeCallRow) : null,
    recentCalls: recentCallRows.map((c) => hydrateCallRow(db, c)),
    transactions: txRows.map((t) => ({
      id: String(t.id),
      idempotencyKey: String(t.idempotency_key),
      campaignId: String(t.campaign_id),
      callId: t.call_id ? String(t.call_id) : null,
      amount: Number(t.amount),
      txType: String(t.tx_type) as TransactionRecord['txType'],
      description: String(t.description),
      justification: String(t.justification),
      balanceBefore: Number(t.balance_before),
      balanceAfter: Number(t.balance_after),
      createdAt: String(t.created_at),
    })),
    protocols: protocolRows.map((p) => ({
      id: String(p.id),
      protocolNumber: String(p.protocol_number),
      campaignId: String(p.campaign_id),
      callId: p.call_id ? String(p.call_id) : null,
      characterName: String(p.character_name),
      reason: String(p.reason),
      subject: String(p.subject),
      description: String(p.description),
      status: String(p.status) as ProtocolRecord['status'],
      sector: String(p.sector),
      createdAt: String(p.created_at),
      updatedAt: String(p.updated_at),
    })),
    investigations: invRows.map((i) => ({
      id: String(i.id),
      investigationCode: String(i.investigation_code),
      campaignId: String(i.campaign_id),
      callId: i.call_id ? String(i.call_id) : null,
      origin: String(i.origin),
      category: String(i.category) as InvestigationRecord['category'],
      description: String(i.description),
      evidence: JSON.parse(String(i.evidence_json || '[]')) as string[],
      status: String(i.status) as InvestigationRecord['status'],
      severity: String(i.severity) as InvestigationRecord['severity'],
      consequence: String(i.consequence),
      updates: JSON.parse(String(i.updates_json || '[]')),
      createdAt: String(i.created_at),
    })),
    notifications: notifRows.map((n) => ({
      id: String(n.id),
      campaignId: String(n.campaign_id),
      type: String(n.type) as NotificationRecord['type'],
      title: String(n.title),
      description: String(n.description),
      origin: String(n.origin),
      isRead: Boolean(n.is_read),
      createdAt: String(n.created_at),
    })),
    staffMembers: staffRows.map((s) => ({
      id: String(s.id),
      name: String(s.name),
      role: String(s.role) as StaffMember['role'],
      personality: String(s.personality),
      history: String(s.history),
      relationship: Number(s.relationship),
      opinion: String(s.opinion),
      lastMessage: String(s.last_message),
    })),
    universe: JSON.parse(String(row.universe_json || '{}')) as AppUniverseData,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function generateIncomingCall(db: DatabaseSync, campaignId: string): CallSession {
  const campaign = getCampaignState(db, campaignId);
  if (!campaign) throw new Error('Campanha não encontrada.');
  if (campaign.status === 'EXTERNAL_MODE') {
    throw new Error('Modo externo ativo (/stop). Execute /start para retomar o atendimento.');
  }
  if (campaign.status === 'PAUSED') {
    throw new Error('Simulação pausada. Execute /retomar ou /start para receber ligações.');
  }
  if (campaign.status === 'FIRED') {
    throw new Error('Funcionário demitido nesta campanha. Inicie uma nova campanha ou execute /reset.');
  }
  if (campaign.activeCall) {
    throw new Error('Já existe uma ligação em andamento. Encerre-a antes de iniciar outra.');
  }

  const recentGen = db
    .prepare(
      'SELECT character_key, franchise, profession, problem, personality FROM generation_history WHERE campaign_id = ? ORDER BY created_at DESC LIMIT 12'
    )
    .all(campaignId) as unknown as RecentGenerationItem[];

  // Occasional narrative callback when an ended call ended in SUSPEITA or TRANSFERIDA
  let returningCandidate: { callId: string; characterName: string; companyName: string } | null = null;
  if (campaign.recentCalls.length >= 2 && Math.random() < 0.18) {
    const candidate = campaign.recentCalls.find(
      (c) => (c.outcome === 'TRANSFERIDA' || c.outcome === 'SUCESSO_PARCIAL') && !c.character.returningFromCallId
    );
    if (candidate) {
      returningCandidate = {
        callId: candidate.id,
        characterName: candidate.character.name,
        companyName: candidate.character.companyName,
      };
    }
  }

  const { character, situation } = generateCallScenario(campaign.difficulty, recentGen, returningCandidate);
  const callId = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO calls (
      id, campaign_id, character_json, situation_json, status, suspicion, outcome,
      started_at, duration_seconds, financial_delta, reputation_delta, contradictions_json, notes_json
    ) VALUES (?, ?, ?, ?, 'RINGING', ?, 'PENDING', ?, 0, 0, 0, '[]', '[]')
  `).run(callId, campaignId, JSON.stringify(character), JSON.stringify(situation), situation.initialSuspicion, now);

  db.prepare(`
    INSERT INTO generation_history (id, campaign_id, character_key, franchise, profession, problem, personality, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    campaignId,
    character.name.toLowerCase().replace(/\s+/g, '_'),
    character.franchise,
    character.profession,
    situation.title,
    character.personality,
    now
  );

  // Also register a matching fictional bank account for the caller in universe
  const campaignRow = db.prepare('SELECT universe_json FROM campaigns WHERE id = ?').get(campaignId) as {
    universe_json: string;
  };
  const universe = JSON.parse(campaignRow.universe_json || '{}') as AppUniverseData;
  universe.bankAccounts = universe.bankAccounts || [];
  if (!universe.bankAccounts.some((b) => b.accountCode === character.fictionalAccountCode)) {
    universe.bankAccounts.push({
      id: `bk_${callId.slice(0, 8)}`,
      holder: character.name,
      accountCode: character.fictionalAccountCode,
      bankName: 'Banco Cromos Fictício',
      balance: Math.max(300, character.fictionalBillingAmount * 4),
      status: campaign.difficulty === 'DESAFIO' ? 'ALERTA_NARRATIVO' : 'REGULAR',
      statements: [
        {
          date: now,
          label: `Cobrança ${character.companyName} (${character.fictionalSubscription})`,
          delta: -character.fictionalBillingAmount,
        },
      ],
    });
    if (universe.bankAccounts.length > 15) {
      universe.bankAccounts = [universe.bankAccounts[0], ...universe.bankAccounts.slice(-14)];
    }
    db.prepare('UPDATE campaigns SET universe_json = ?, updated_at = ? WHERE id = ?').run(
      JSON.stringify(universe),
      now,
      campaignId
    );
  }

  addNotification(
    db,
    campaignId,
    'CHAMADA_RECEBIDA',
    `Chamada recebida: ${character.name}`,
    `${character.companyName} · ${situation.title}`,
    'Phone'
  );

  return getCampaignState(db, campaignId)!.activeCall!;
}

export function answerIncomingCall(db: DatabaseSync, campaignId: string): CampaignState {
  const campaign = getCampaignState(db, campaignId);
  if (!campaign || !campaign.activeCall) {
    throw new Error('Nenhuma chamada recebida para atender.');
  }
  if (campaign.status === 'EXTERNAL_MODE' || campaign.status === 'PAUSED') {
    throw new Error('Retome a simulação (/start ou /retomar) antes de atender.');
  }
  const call = campaign.activeCall;
  if (call.status !== 'RINGING') {
    throw new Error('A chamada já foi atendida.');
  }

  const now = new Date().toISOString();
  db.prepare("UPDATE calls SET status = 'ACTIVE', started_at = ? WHERE id = ?").run(now, call.id);

  const greeting = `Alô? Aqui é ${call.character.name}. Estou entrando em contato com a ${call.character.companyName} por causa de: ${call.situation.title.toLowerCase()}. ${call.character.backstory}`;

  db.prepare(`
    INSERT INTO messages (id, call_id, campaign_id, sender, content, suspicion_before, suspicion_after, created_at)
    VALUES (?, ?, ?, 'CHARACTER', ?, ?, ?, ?)
  `).run(crypto.randomUUID(), call.id, campaignId, greeting, call.suspicion, call.suspicion, now);

  db.prepare('UPDATE campaigns SET updated_at = ? WHERE id = ?').run(now, campaignId);
  return getCampaignState(db, campaignId)!;
}

export function refuseIncomingCall(db: DatabaseSync, campaignId: string): CampaignState {
  const campaign = getCampaignState(db, campaignId);
  if (!campaign || !campaign.activeCall) {
    throw new Error('Nenhuma chamada recebida para recusar.');
  }
  const call = campaign.activeCall;
  if (call.status !== 'RINGING') {
    throw new Error('Só é possível recusar uma chamada antes de atendê-la.');
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE calls
    SET status = 'ENDED', outcome = 'RECUSADA', end_reason = 'Recusada pelo operador antes do atendimento',
        classification = 'CHAMADA RECUSADA', ended_at = ?, reputation_delta = -2
    WHERE id = ?
  `).run(now, call.id);

  db.prepare(`
    UPDATE campaigns
    SET calls_total = calls_total + 1, calls_refused = calls_refused + 1,
        reputation = reputation - 2, updated_at = ?
    WHERE id = ?
  `).run(now, campaignId);

  addNotification(
    db,
    campaignId,
    'CHAMADA_ENCERRADA',
    `Chamada recusada (${call.character.name})`,
    'Recusar chamadas reduz levemente sua reputação operacional (-2).',
    'Phone'
  );

  return getCampaignState(db, campaignId)!;
}

function maybeOpenInvestigation(
  db: DatabaseSync,
  campaignId: string,
  callId: string,
  category: InvestigationRecord['category'],
  origin: string,
  description: string,
  evidence: string[],
  severity: InvestigationRecord['severity']
): void {
  const code = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
  const now = new Date().toISOString();
  const consequence =
    severity === 'CRITICA'
      ? 'Advertência formal aplicada e auditoria financeira ativada.'
      : severity === 'ALTA'
      ? 'Monitoramento elevado pela auditoria DarkTrace.'
      : 'Registro arquivado para análise periódica de desempenho.';

  db.prepare(`
    INSERT INTO investigations (
      id, investigation_code, campaign_id, call_id, origin, category, description,
      evidence_json, status, severity, consequence, updates_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ABERTA', ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    code,
    campaignId,
    callId,
    origin,
    category,
    description,
    JSON.stringify(evidence),
    severity,
    consequence,
    JSON.stringify([{ date: now, note: 'Ocorrência aberta automaticamente a partir de evento registrado.' }]),
    now
  );

  if (severity === 'CRITICA' || severity === 'ALTA') {
    db.prepare('UPDATE campaigns SET warnings = warnings + 1, updated_at = ? WHERE id = ?').run(now, campaignId);
    addNotification(
      db,
      campaignId,
      'ADVERTENCIA',
      `Nova ocorrência DarkTrace: ${code}`,
      description,
      'DarkTrace'
    );
  } else {
    addNotification(
      db,
      campaignId,
      'INVESTIGACAO',
      `Registro DarkTrace: ${code}`,
      description,
      'DarkTrace'
    );
  }
}

function evaluateCareerProgression(db: DatabaseSync, campaignId: string): void {
  const state = getCampaignState(db, campaignId);
  if (!state) return;

  // Check suspension/firing on severe warnings
  if (state.warnings >= 5 && state.status !== 'FIRED') {
    db.prepare("UPDATE campaigns SET status = 'FIRED', updated_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      campaignId
    );
    addNotification(
      db,
      campaignId,
      'ADVERTENCIA',
      'Demissão administrativa aplicada',
      'O acúmulo de 5 advertências críticas resultou no desligamento da central nesta campanha.',
      'Gerência'
    );
    return;
  }

  const goals = state.goals;
  if (!goals.nextRole) return;
  const openInvs = state.investigations.filter((i) => i.status === 'ABERTA' || i.status === 'EM_ANDAMENTO').length;

  if (
    state.callsSuccess >= goals.requiredSuccessCalls &&
    state.reputation >= goals.requiredReputation &&
    state.balance >= goals.requiredMinBalance &&
    openInvs <= goals.maxActiveInvestigations
  ) {
    const now = new Date().toISOString();
    db.prepare('UPDATE campaigns SET role = ?, updated_at = ? WHERE id = ?').run(goals.nextRole, now, campaignId);
    db.prepare(
      "UPDATE staff_members SET relationship = relationship + 15, opinion = 'Desempenho aprovado para promoção.', last_message = ? WHERE campaign_id = ? AND role = 'Gerente'"
    ).run(`Parabéns pela promoção para ${goals.nextRole}. Novas metas foram definidas.`, campaignId);

    addNotification(
      db,
      campaignId,
      'PROMOCAO',
      `Promoção autorizada: ${goals.nextRole}`,
      `Gerência aprovou sua ascensão profissional após cumprir metas de atendimentos (${state.callsSuccess}), reputação (${state.reputation}) e saldo.`,
      'Dr. Marcos Viana (Gerente)'
    );
  }
}

export function finalizeCall(
  db: DatabaseSync,
  campaignId: string,
  callId: string,
  params: {
    outcome: CallOutcome;
    endReason: string;
    classification: string;
    financialDelta: number;
    reputationDelta: number;
    txDescription?: string;
  }
): CampaignState {
  const callRow = db.prepare('SELECT * FROM calls WHERE id = ? AND campaign_id = ?').get(callId, campaignId) as
    | Record<string, unknown>
    | undefined;
  if (!callRow) throw new Error('Ligação não encontrada.');
  if (String(callRow.status) === 'ENDED') {
    return getCampaignState(db, campaignId)!;
  }

  const now = new Date().toISOString();
  const startedMs = new Date(String(callRow.started_at)).getTime();
  const durationSeconds = Math.max(5, Math.round((Date.now() - startedMs) / 1000));
  const fullChar = JSON.parse(String(callRow.character_json)) as CharacterFullRecord;

  db.prepare(`
    UPDATE calls
    SET status = 'ENDED', outcome = ?, end_reason = ?, classification = ?, ended_at = ?,
        duration_seconds = ?, financial_delta = ?, reputation_delta = ?
    WHERE id = ?
  `).run(
    params.outcome,
    params.endReason,
    params.classification,
    now,
    durationSeconds,
    params.financialDelta,
    params.reputationDelta,
    callId
  );

  const isSuccess = params.outcome === 'SUCESSO_NARRATIVO' || params.outcome === 'SUCESSO_PARCIAL';
  const isClientHangup = params.outcome === 'ENCERRAMENTO_CLIENTE';
  const isFailed =
    params.outcome === 'FRACASSO' ||
    params.outcome === 'SUSPEITA' ||
    params.outcome === 'ENCERRAMENTO_CLIENTE' ||
    params.outcome === 'DENUNCIA';

  db.prepare(`
    UPDATE campaigns
    SET calls_total = calls_total + 1,
        calls_success = calls_success + ?,
        calls_failed = calls_failed + ?,
        calls_client_hangup = calls_client_hangup + ?,
        reputation = reputation + ?,
        pending_close_confirm = 0,
        pending_transfer_json = NULL,
        updated_at = ?
    WHERE id = ?
  `).run(
    isSuccess ? 1 : 0,
    isFailed ? 1 : 0,
    isClientHangup ? 1 : 0,
    params.reputationDelta,
    now,
    campaignId
  );

  if (params.financialDelta !== 0) {
    recordTransaction(db, {
      campaignId,
      callId,
      idempotencyKey: `call_outcome_${callId}`,
      amount: Math.abs(params.financialDelta),
      txType: params.financialDelta > 0 ? 'GANHO' : 'PERDA',
      description:
        params.txDescription ||
        (params.financialDelta > 0
          ? `Resultado narrativo — ${fullChar.name}`
          : `Penalidade operacional — ${fullChar.name}`),
      justification: `${params.outcome}: ${params.endReason}`,
    });
  }

  addNotification(
    db,
    campaignId,
    'CHAMADA_ENCERRADA',
    `${params.classification} (${fullChar.name})`,
    `${params.endReason} · Duração: ${durationSeconds}s · Reputação ${params.reputationDelta >= 0 ? '+' : ''}${params.reputationDelta}`,
    'Phone'
  );

  // Trigger justified investigations on high suspicion or client hangup
  const suspicion = Number(callRow.suspicion);
  if (isClientHangup && suspicion >= 75) {
    maybeOpenInvestigation(
      db,
      campaignId,
      callId,
      suspicion >= 100 ? 'DENUNCIA' : 'INCONSISTENCIA',
      fullChar.name,
      `Desligamento por iniciativa do cliente (${suspicion}/100): ${params.endReason}`,
      [`Atendimento #${callId.slice(0, 8)}`, `Desconfiança final: ${suspicion}/100`, ...JSON.parse(String(callRow.contradictions_json || '[]'))],
      suspicion >= 100 ? 'ALTA' : 'MEDIA'
    );
  }

  evaluateCareerProgression(db, campaignId);
  return getCampaignState(db, campaignId)!;
}

export async function sendPlayerMessage(
  db: DatabaseSync,
  campaignId: string,
  playerText: string
): Promise<{ state: CampaignState; engineSource: 'GEMINI' | 'LOCAL'; apiWarning?: string }> {
  const cleanText = playerText.trim();
  if (!cleanText) throw new Error('Digite uma mensagem válida para enviar.');

  const campaign = getCampaignState(db, campaignId);
  if (!campaign) throw new Error('Campanha não encontrada.');
  if (campaign.status === 'EXTERNAL_MODE') {
    throw new Error('Modo externo ativo (/stop). Execute /start para continuar a conversa.');
  }
  if (campaign.status === 'PAUSED') {
    throw new Error('Simulação pausada. Execute /retomar para enviar mensagens.');
  }
  if (!campaign.activeCall) {
    throw new Error('Nenhuma ligação ativa no momento.');
  }
  if (campaign.activeCall.status === 'RINGING') {
    throw new Error('Atenda a chamada primeiro antes de falar.');
  }
  if (campaign.activeCall.status === 'ENDED') {
    throw new Error('Esta ligação já foi encerrada.');
  }

  const callRow = db.prepare('SELECT * FROM calls WHERE id = ?').get(campaign.activeCall.id) as Record<
    string,
    unknown
  >;
  const fullChar = JSON.parse(String(callRow.character_json)) as CharacterFullRecord;
  const situation = JSON.parse(String(callRow.situation_json)) as SituationData;
  const currentSuspicion = Number(callRow.suspicion);
  const contradictions = JSON.parse(String(callRow.contradictions_json || '[]')) as string[];

  const nowPlayer = new Date().toISOString();
  db.prepare(`
    INSERT INTO messages (id, call_id, campaign_id, sender, content, suspicion_before, suspicion_after, created_at)
    VALUES (?, ?, ?, 'PLAYER', ?, ?, ?, ?)
  `).run(crypto.randomUUID(), campaign.activeCall.id, campaignId, cleanText, currentSuspicion, currentSuspicion, nowPlayer);

  const aiResult = await generateCharacterReply({
    difficulty: campaign.difficulty,
    character: fullChar,
    situation,
    currentSuspicion,
    history: campaign.activeCall.messages,
    playerMessage: cleanText,
    protocols: campaign.protocols,
    aiEnabled: campaign.settings.aiNarrativeEnabled,
  });

  const nextSuspicion = Math.max(0, Math.min(100, currentSuspicion + aiResult.suspicionDelta));

  // Unlock discovered clues
  if (aiResult.revealedClueIds.length > 0) {
    for (const clue of fullChar.discoveredClues) {
      if (aiResult.revealedClueIds.includes(clue.id)) {
        clue.discovered = true;
      }
    }
  }
  if (aiResult.contradictionDetected && aiResult.contradictionReason) {
    contradictions.push(aiResult.contradictionReason);
  }

  db.prepare(`
    UPDATE calls
    SET suspicion = ?, character_json = ?, contradictions_json = ?
    WHERE id = ?
  `).run(nextSuspicion, JSON.stringify(fullChar), JSON.stringify(contradictions), campaign.activeCall.id);

  const nowChar = new Date().toISOString();
  db.prepare(`
    INSERT INTO messages (id, call_id, campaign_id, sender, content, suspicion_before, suspicion_after, created_at)
    VALUES (?, ?, ?, 'CHARACTER', ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    campaign.activeCall.id,
    campaignId,
    aiResult.reply,
    currentSuspicion,
    nextSuspicion,
    nowChar
  );

  // Automatic hangup at 100 OR early hangup if character archetype/difficulty triggers it
  const hitLimit100 = nextSuspicion >= 100;
  const hitEarlyHangup =
    !hitLimit100 &&
    ((fullChar.secretInfo.earlyHangupProfile && nextSuspicion >= fullChar.secretInfo.hangupThreshold) ||
      (aiResult.wantsEarlyHangup && nextSuspicion >= 65));

  if (hitLimit100 || hitEarlyHangup) {
    const finalMsg = hitLimit100
      ? `[Desligamento automático] ${fullChar.name}: "Chega. Esta conversa passou de todos os limites e não faz sentido algum. Estou encerrando a ligação agora e vou registrar reclamação!"`
      : `[Desligamento antecipado] ${fullChar.name}: "Já ouvi o suficiente para perceber irregularidades aqui. Não vou continuar com esse atendimento. Encerrando."`;

    db.prepare(`
      INSERT INTO messages (id, call_id, campaign_id, sender, content, suspicion_before, suspicion_after, created_at)
      VALUES (?, ?, ?, 'SYSTEM', ?, ?, ?, ?)
    `).run(crypto.randomUUID(), campaign.activeCall.id, campaignId, finalMsg, nextSuspicion, nextSuspicion, new Date().toISOString());

    const penaltyCredits = campaign.difficulty === 'FÁCIL' ? -30 : campaign.difficulty === 'MÉDIO' ? -60 : -110;
    const repDelta = hitLimit100 ? -12 : -8;

    const updatedState = finalizeCall(db, campaignId, campaign.activeCall.id, {
      outcome: 'ENCERRAMENTO_CLIENTE',
      endReason: hitLimit100
        ? 'Desconfiança atingiu 100/100 — limite máximo atingido.'
        : `Desligamento antecipado pelo perfil (${fullChar.name}) aos ${nextSuspicion}/100 de desconfiança.`,
      classification: 'ENCERRAMENTO POR INICIATIVA DO CLIENTE',
      financialDelta: penaltyCredits,
      reputationDelta: repDelta,
      txDescription: `Desligamento do cliente — ${fullChar.name}`,
    });

    return { state: updatedState, engineSource: aiResult.engineSource, apiWarning: aiResult.apiWarning };
  }

  db.prepare('UPDATE campaigns SET updated_at = ? WHERE id = ?').run(nowChar, campaignId);
  return {
    state: getCampaignState(db, campaignId)!,
    engineSource: aiResult.engineSource,
    apiWarning: aiResult.apiWarning,
  };
}

export function closeActiveCallByPlayer(
  db: DatabaseSync,
  campaignId: string,
  requestedOutcome?: 'SUCESSO' | 'PARCIAL' | 'FRACASSO',
  bypassConfirm = false
): CampaignState {
  const campaign = getCampaignState(db, campaignId);
  if (!campaign) throw new Error('Campanha não encontrada.');
  if (!campaign.activeCall) throw new Error('Nenhuma ligação ativa para encerrar.');
  if (campaign.pendingTransfer && !bypassConfirm) {
    throw new Error('Existe uma confirmação de transferência pendente. Confirme ou cancele antes de encerrar.');
  }

  const call = campaign.activeCall;
  if (call.status === 'RINGING') {
    return refuseIncomingCall(db, campaignId);
  }

  const playerTurns = call.messages.filter((m) => m.sender === 'PLAYER').length;
  const suspicion = call.suspicion;
  const baseRewardByDiff: Record<Difficulty, number> = {
    FÁCIL: 120,
    MÉDIO: 190,
    DIFÍCIL: 270,
    DESAFIO: 380,
  };

  let outcome: CallOutcome = 'SUCESSO_PARCIAL';
  let financialDelta = Math.round(baseRewardByDiff[campaign.difficulty] * 0.5);
  let reputationDelta = 5;
  let endReason = 'Atendimento encerrado pelo operador com resolução parcial.';
  let classification = 'ENCERRAMENTO OPERACIONAL';

  if (requestedOutcome === 'FRACASSO' || suspicion >= 75 || playerTurns === 0) {
    outcome = suspicion >= 75 ? 'SUSPEITA' : 'FRACASSO';
    financialDelta = -40;
    reputationDelta = -6;
    endReason =
      playerTurns === 0
        ? 'Ligação encerrada sem interação válida com o cliente.'
        : `Atendimento encerrado sob desconfiança elevada (${suspicion}/100).`;
  } else if ((requestedOutcome === 'SUCESSO' || suspicion < 40) && playerTurns >= 2) {
    outcome = 'SUCESSO_NARRATIVO';
    financialDelta = baseRewardByDiff[campaign.difficulty];
    reputationDelta = 12;
    endReason = 'Atendimento concluído com êxito narrativo e baixa desconfiança.';
  }

  return finalizeCall(db, campaignId, call.id, {
    outcome,
    endReason,
    classification,
    financialDelta,
    reputationDelta,
  });
}

export function openProtocol(
  db: DatabaseSync,
  campaignId: string,
  reason: string,
  subject: string,
  description: string,
  sector = 'Atendimento Central'
): ProtocolRecord {
  if (!reason.trim() || !subject.trim() || !description.trim()) {
    throw new Error('Motivo, assunto e descrição são obrigatórios para abrir um protocolo.');
  }
  const campaign = getCampaignState(db, campaignId);
  if (!campaign) throw new Error('Campanha não encontrada.');

  const id = crypto.randomUUID();
  const protocolNumber = `PRT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const now = new Date().toISOString();
  const charName = campaign.activeCall?.character.name ?? 'Registro Interno';
  const callId = campaign.activeCall?.id ?? null;

  db.prepare(`
    INSERT INTO protocols (
      id, protocol_number, campaign_id, call_id, character_name, reason, subject, description,
      status, sector, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ABERTO', ?, ?, ?)
  `).run(id, protocolNumber, campaignId, callId, charName, reason.trim(), subject.trim(), description.trim(), sector, now, now);

  addNotification(
    db,
    campaignId,
    'PROTOCOLO',
    `Protocolo ${protocolNumber} aberto`,
    `${subject.trim()} (${charName})`,
    'Sistema Administrativo'
  );

  // Opening a valid protocol during an active call slightly calms suspicion if relevant
  if (campaign.activeCall && campaign.activeCall.status === 'ACTIVE') {
    const newSusp = Math.max(0, campaign.activeCall.suspicion - 6);
    db.prepare('UPDATE calls SET suspicion = ? WHERE id = ?').run(newSusp, campaign.activeCall.id);
  }

  return getCampaignState(db, campaignId)!.protocols[0];
}

export function addCallNote(db: DatabaseSync, campaignId: string, text: string): CampaignState {
  const clean = text.trim();
  if (!clean) throw new Error('O texto da nota não pode estar vazio.');
  const campaign = getCampaignState(db, campaignId);
  if (!campaign) throw new Error('Campanha não encontrada.');

  const targetCall = campaign.activeCall ?? campaign.recentCalls[0];
  if (!targetCall) throw new Error('Nenhum atendimento disponível para registrar nota.');

  const row = db.prepare('SELECT notes_json FROM calls WHERE id = ?').get(targetCall.id) as { notes_json: string };
  const notes = JSON.parse(row.notes_json || '[]') as CallNote[];
  notes.unshift({ id: crypto.randomUUID(), text: clean, createdAt: new Date().toISOString() });

  db.prepare('UPDATE calls SET notes_json = ? WHERE id = ?').run(JSON.stringify(notes), targetCall.id);
  return getCampaignState(db, campaignId)!;
}

export function requestTransfer(
  db: DatabaseSync,
  campaignId: string,
  sectorInput: string,
  justification: string
): CampaignState {
  const campaign = getCampaignState(db, campaignId);
  if (!campaign || !campaign.activeCall) {
    throw new Error('Nenhuma ligação ativa para transferir.');
  }
  const matchedSector = VALID_TRANSFER_SECTORS.find((s) => s.toLowerCase() === sectorInput.trim().toLowerCase());
  if (!matchedSector) {
    throw new Error(`Setor inválido. Use: ${VALID_TRANSFER_SECTORS.join(', ')}.`);
  }
  if (!justification.trim() || justification.trim().length < 5) {
    throw new Error('Informe uma justificativa administrativa clara para transferir.');
  }

  db.prepare('UPDATE campaigns SET pending_transfer_json = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify({ sector: matchedSector, justification: justification.trim() }),
    new Date().toISOString(),
    campaignId
  );

  return getCampaignState(db, campaignId)!;
}

export function confirmTransfer(db: DatabaseSync, campaignId: string, confirm: boolean): CampaignState {
  const campaign = getCampaignState(db, campaignId);
  if (!campaign) throw new Error('Campanha não encontrada.');
  if (!campaign.pendingTransfer) throw new Error('Nenhuma transferência pendente de confirmação.');

  if (!confirm) {
    db.prepare('UPDATE campaigns SET pending_transfer_json = NULL, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      campaignId
    );
    return getCampaignState(db, campaignId)!;
  }

  if (!campaign.activeCall) {
    db.prepare('UPDATE campaigns SET pending_transfer_json = NULL, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      campaignId
    );
    throw new Error('Ligação ativa não encontrada.');
  }

  const { sector, justification } = campaign.pendingTransfer;
  const call = campaign.activeCall;

  // Transferring to Segurança or Supervisão gives small reputation; arbitrary transfer increases audit risk slightly
  const reward = sector === 'Supervisão' || sector === 'Financeiro' ? 85 : 65;
  return finalizeCall(db, campaignId, call.id, {
    outcome: 'TRANSFERIDA',
    endReason: `Transferido para ${sector}. Justificativa: ${justification}`,
    classification: `TRANSFERÊNCIA — ${sector.toUpperCase()}`,
    financialDelta: reward,
    reputationDelta: 4,
    txDescription: `Encaminhamento para ${sector} — ${call.character.name}`,
  });
}

export function resetCampaign(db: DatabaseSync, campaignId: string): CampaignState {
  const old = getCampaignState(db, campaignId);
  if (!old) throw new Error('Campanha não encontrada.');

  const now = new Date().toISOString();
  const universe = createInitialUniverse();

  // Preserve rules, settings, custom commands, difficulty, and operator identity; wipe progression/economy/history
  db.prepare('DELETE FROM calls WHERE campaign_id = ?').run(campaignId);
  db.prepare('DELETE FROM transactions WHERE campaign_id = ?').run(campaignId);
  db.prepare('DELETE FROM protocols WHERE campaign_id = ?').run(campaignId);
  db.prepare('DELETE FROM investigations WHERE campaign_id = ?').run(campaignId);
  db.prepare('DELETE FROM notifications WHERE campaign_id = ?').run(campaignId);
  db.prepare('DELETE FROM generation_history WHERE campaign_id = ?').run(campaignId);
  db.prepare('DELETE FROM staff_members WHERE campaign_id = ?').run(campaignId);

  db.prepare(`
    UPDATE campaigns
    SET status = 'ACTIVE', role = 'Funcionário iniciante', balance = 0, total_earned = 0, total_lost = 0,
        reputation = 0, warnings = 0, calls_total = 0, calls_success = 0, calls_failed = 0,
        calls_refused = 0, calls_client_hangup = 0, pending_reset_confirm = 0,
        pending_transfer_json = NULL, pending_close_confirm = 0, universe_json = ?, updated_at = ?
    WHERE id = ?
  `).run(JSON.stringify(universe), now, campaignId);

  createInitialStaff(db, campaignId);
  addNotification(
    db,
    campaignId,
    'AVALIACAO',
    'SCAMVERSE reiniciado com confirmação',
    'Progresso, saldo, reputação e históricos foram zerados preservando configurações e regras.',
    'Sistema Central'
  );

  return getCampaignState(db, campaignId)!;
}

export function performAppAction(
  db: DatabaseSync,
  campaignId: string,
  appId: string,
  action: string,
  payload: Record<string, unknown>
): CampaignState {
  const campaign = getCampaignState(db, campaignId);
  if (!campaign) throw new Error('Campanha não encontrada.');

  const now = new Date().toISOString();
  const universe = campaign.universe;

  if (appId === 'anyviewer') {
    if (action === 'start_session') {
      const targetName = String(payload.targetName || campaign.activeCall?.character.name || 'Terminal Remoto Demo');
      const code = `AV-${Math.floor(100 + Math.random() * 899)}-${Math.floor(100 + Math.random() * 899)}`;
      universe.anyviewerSessions.unshift({
        id: crypto.randomUUID(),
        code,
        targetName,
        status: 'CONECTADO_DEMO',
        alerts: ['Sessão demonstrativa iniciada sem acesso a dispositivos reais.'],
        startedAt: now,
        endedAt: null,
      });
      // If active call is on DIFÍCIL/DESAFIO, starting unsolicited remote session increases suspicion
      if (campaign.activeCall && campaign.activeCall.status === 'ACTIVE') {
        const jump = campaign.difficulty === 'FÁCIL' ? 4 : campaign.difficulty === 'MÉDIO' ? 8 : 14;
        const nextSusp = Math.min(100, campaign.activeCall.suspicion + jump);
        db.prepare('UPDATE calls SET suspicion = ? WHERE id = ?').run(nextSusp, campaign.activeCall.id);
      }
    } else if (action === 'end_session') {
      const sid = String(payload.sessionId || '');
      universe.anyviewerSessions = universe.anyviewerSessions.map((s) =>
        s.id === sid ? { ...s, status: 'ENCERRADO', endedAt: now, alerts: [...s.alerts, 'Sessão encerrada pelo operador.'] } : s
      );
    }
  } else if (appId === 'identity') {
    if (action === 'lookup') {
      const q = String(payload.query || '').trim();
      if (!q) throw new Error('Informe um nome ou código para consulta fictícia.');
      const activeMatch =
        campaign.activeCall &&
        (campaign.activeCall.character.name.toLowerCase().includes(q.toLowerCase()) ||
          campaign.activeCall.character.fictionalAccountCode.toLowerCase().includes(q.toLowerCase()));

      if (activeMatch && campaign.activeCall) {
        // Reveal clue_3 in the active call!
        const callRow = db.prepare('SELECT character_json FROM calls WHERE id = ?').get(campaign.activeCall.id) as {
          character_json: string;
        };
        const fullChar = JSON.parse(callRow.character_json) as CharacterFullRecord;
        for (const c of fullChar.discoveredClues) {
          if (c.id === 'clue_3') c.discovered = true;
        }
        db.prepare('UPDATE calls SET character_json = ? WHERE id = ?').run(
          JSON.stringify(fullChar),
          campaign.activeCall.id
        );
      }

      universe.identityLookups.unshift({
        id: crypto.randomUUID(),
        query: q,
        targetName: activeMatch && campaign.activeCall ? campaign.activeCall.character.name : q,
        documentDemo: `DOC-DEMO-${Math.floor(10000 + Math.random() * 89999)}`,
        registryStatus: activeMatch ? 'Ficha Cenográfica Localizada' : 'Registro Genérico de Demonstração',
        region: 'Setor Administrativo SCAMVERSE',
        notes: activeMatch && campaign.activeCall
          ? `${campaign.activeCall.character.profession} · ${campaign.activeCall.character.companyName}`
          : 'Consulta demonstrativa sem vínculo com dados reais.',
        createdAt: now,
      });
      universe.identityLookups = universe.identityLookups.slice(0, 20);
    }
  } else if (appId === 'credit_card') {
    if (action === 'toggle_status') {
      const cardId = String(payload.cardId || '');
      universe.creditCards = universe.creditCards.map((c) => {
        if (c.id !== cardId) return c;
        const nextStatus = c.status === 'ATIVO_DEMO' ? 'BLOQUEADO_DEMO' : 'ATIVO_DEMO';
        return {
          ...c,
          status: nextStatus,
          history: [`Status alterado para ${nextStatus} em ${new Date().toLocaleTimeString('pt-BR')}`, ...c.history].slice(0, 8),
        };
      });
    } else if (action === 'simulate_check') {
      const cardId = String(payload.cardId || '');
      universe.creditCards = universe.creditCards.map((c) => {
        if (c.id !== cardId) return c;
        return {
          ...c,
          history: [`Conferência demonstrativa executada (saldo fictício: ${c.demoBalance} cr)`, ...c.history].slice(0, 8),
        };
      });
    }
  } else if (appId === 'gift_cards') {
    if (action === 'toggle_reserve') {
      const gcId = String(payload.giftCardId || '');
      universe.giftCards = universe.giftCards.map((g) => {
        if (g.id !== gcId) return g;
        const nextStatus = g.status === 'DISPONIVEL_DEMO' ? 'RESERVADO_DEMO' : 'DISPONIVEL_DEMO';
        return { ...g, status: nextStatus, log: `Alterado para ${nextStatus} pelo operador.` };
      });
    }
  } else if (appId === 'bank_access') {
    if (action === 'toggle_block') {
      const accountId = String(payload.accountId || '');
      universe.bankAccounts = universe.bankAccounts.map((b) => {
        if (b.id !== accountId) return b;
        const next = b.status === 'BLOQUEIO_PREVENTIVO' ? 'REGULAR' : 'BLOQUEIO_PREVENTIVO';
        return {
          ...b,
          status: next,
          statements: [{ date: now, label: `Estado alterado para ${next}`, delta: 0 }, ...b.statements].slice(0, 20),
        };
      });
    }
  } else if (appId === 'browser') {
    if (action === 'visit') {
      const site = String(payload.site || 'central.scamverse');
      universe.browserHistory = [site, ...universe.browserHistory.filter((s) => s !== site)].slice(0, 12);
    }
  } else if (appId === 'darktrace') {
    if (action === 'respond_investigation') {
      const invId = String(payload.investigationId || '');
      const note = String(payload.note || '').trim();
      if (!note) throw new Error('Digite uma justificativa para responder à investigação.');
      const invRow = db.prepare('SELECT updates_json, status FROM investigations WHERE id = ? AND campaign_id = ?').get(
        invId,
        campaignId
      ) as { updates_json: string; status: string } | undefined;
      if (!invRow) throw new Error('Investigação não encontrada.');
      const updates = JSON.parse(invRow.updates_json || '[]') as Array<{ date: string; note: string }>;
      updates.push({ date: now, note: `Defesa do operador: ${note}` });
      const nextStatus = note.length >= 20 ? 'ARQUIVADA' : 'EM_ANDAMENTO';
      db.prepare('UPDATE investigations SET updates_json = ?, status = ? WHERE id = ?').run(
        JSON.stringify(updates),
        nextStatus,
        invId
      );
    }
  }

  db.prepare('UPDATE campaigns SET universe_json = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(universe),
    now,
    campaignId
  );

  return getCampaignState(db, campaignId)!;
}
