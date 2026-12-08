export type Difficulty = 'FÁCIL' | 'MÉDIO' | 'DIFÍCIL' | 'DESAFIO';

export type CampaignStatus =
  | 'ACTIVE'
  | 'PAUSED'
  | 'EXTERNAL_MODE'
  | 'SUSPENDED'
  | 'FIRED';

export type StaffRoleTitle =
  | 'Funcionário iniciante'
  | 'Atendente'
  | 'Atendente experiente'
  | 'Operador sênior'
  | 'Supervisor'
  | 'Gerente';

export type AppId =
  | 'phone'
  | 'anyviewer'
  | 'identity'
  | 'credit_card'
  | 'gift_cards'
  | 'bank_access'
  | 'browser'
  | 'script'
  | 'darktrace'
  | 'victim_profile'
  | 'moneyflow'
  | 'call_analytics';

export type CallStatus = 'RINGING' | 'ACTIVE' | 'ON_HOLD' | 'ENDED';

export type CallOutcome =
  | 'PENDING'
  | 'SUCESSO_NARRATIVO'
  | 'SUCESSO_PARCIAL'
  | 'FRACASSO'
  | 'SUSPEITA'
  | 'ENCERRAMENTO_CLIENTE'
  | 'RECUSADA'
  | 'TRANSFERIDA'
  | 'DENUNCIA';

export type SuspicionBand =
  | 'Tranquilo'
  | 'Atento'
  | 'Desconfiado'
  | 'Muito desconfiado'
  | 'Extremamente desconfiado'
  | 'Limite atingido';

export type OriginCategory =
  | 'Anime/Mangá'
  | 'Desenho Animado'
  | 'Filme/Série'
  | 'Videogame'
  | 'Original'
  | 'Nome Comum';

export type SituationCategory =
  | 'Problemas financeiros'
  | 'Reclamações'
  | 'Problemas comerciais'
  | 'Problemas familiares'
  | 'Problemas tecnológicos'
  | 'Mal-entendidos'
  | 'Problemas administrativos'
  | 'Situações cotidianas'
  | 'Situações absurdas'
  | 'Investigações'
  | 'Acontecimentos inesperados';

export interface DiscoverableClue {
  id: string;
  label: string;
  detail: string;
  discovered: boolean;
  source: 'CONVERSA' | 'IDENTITY' | 'PROTOCOLO' | 'BANK' | 'BROWSER';
}

export interface CharacterPublicView {
  id: string;
  name: string;
  originCategory: OriginCategory;
  franchise: string;
  age: number;
  profession: string;
  personality: string;
  backstory: string;
  contactReason: string;
  mainProblem: string;
  objectives: string[];
  knownInfo: Record<string, string>;
  discoveredClues: DiscoverableClue[];
  financialSituation: string;
  history: string;
  motivations: string;
  behavioralTraits: string[];
  companyName: string;
  fictionalAccountCode: string;
  fictionalProtocolRef: string;
  fictionalBillingAmount: number;
  fictionalSubscription: string;
  returningFromCallId?: string | null;
}

export interface CharacterFullRecord extends CharacterPublicView {
  secretInfo: {
    realIntent: string;
    hiddenFact: string;
    suspicionTrigger: string;
    earlyHangupProfile: boolean;
    hangupThreshold: number;
    vulnerability: string;
  };
}

export interface SituationData {
  category: SituationCategory;
  companyName: string;
  title: string;
  summary: string;
  complexity: number;
  riskFactor: number;
  initialSuspicion: number;
}

export interface CallMessage {
  id: string;
  callId: string;
  sender: 'PLAYER' | 'CHARACTER' | 'SYSTEM' | 'SUPERVISOR';
  content: string;
  suspicionBefore: number;
  suspicionAfter: number;
  createdAt: string;
}

export interface CallNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface CallSession {
  id: string;
  campaignId: string;
  character: CharacterPublicView;
  situation: SituationData;
  status: CallStatus;
  suspicion: number;
  suspicionBand: SuspicionBand;
  outcome: CallOutcome;
  endReason: string | null;
  classification: string | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  financialDelta: number;
  reputationDelta: number;
  contradictions: string[];
  notes: CallNote[];
  messages: CallMessage[];
}

export interface TransactionRecord {
  id: string;
  idempotencyKey: string;
  campaignId: string;
  callId: string | null;
  amount: number;
  txType: 'GANHO' | 'PERDA' | 'BONUS' | 'MULTA' | 'AJUSTE';
  description: string;
  justification: string;
  balanceBefore: number;
  balanceAfter: number;
  createdAt: string;
}

export interface ProtocolRecord {
  id: string;
  protocolNumber: string;
  campaignId: string;
  callId: string | null;
  characterName: string;
  reason: string;
  subject: string;
  description: string;
  status: 'ABERTO' | 'EM_ANALISE' | 'RESOLVIDO' | 'ARQUIVADO';
  sector: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvestigationUpdate {
  date: string;
  note: string;
}

export interface InvestigationRecord {
  id: string;
  investigationCode: string;
  campaignId: string;
  callId: string | null;
  origin: string;
  category: 'RECLAMACAO' | 'DENUNCIA' | 'INCONSISTENCIA' | 'AUDITORIA' | 'ALERTA_INTERNO';
  description: string;
  evidence: string[];
  status: 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDA' | 'ARQUIVADA';
  severity: 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA';
  consequence: string;
  updates: InvestigationUpdate[];
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  campaignId: string;
  type:
    | 'CHAMADA_RECEBIDA'
    | 'CHAMADA_ENCERRADA'
    | 'PROTOCOLO'
    | 'INVESTIGACAO'
    | 'ADVERTENCIA'
    | 'AVALIACAO'
    | 'PROMOCAO'
    | 'FINANCEIRO'
    | 'EVENTO_EXTERNO';
  title: string;
  description: string;
  origin: string;
  isRead: boolean;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'Supervisor' | 'Gerente' | 'Operador' | 'Auditor';
  personality: string;
  history: string;
  relationship: number;
  opinion: string;
  lastMessage: string;
}

export interface CareerGoals {
  nextRole: StaffRoleTitle | null;
  requiredSuccessCalls: number;
  requiredReputation: number;
  requiredMinBalance: number;
  maxActiveInvestigations: number;
  warningsCount: number;
}

export interface CampaignSettings {
  soundEnabled: boolean;
  aiNarrativeEnabled: boolean;
  autoRingNextCall: boolean;
  compactPanels: boolean;
}

export interface CustomRule {
  id: string;
  label: string;
  value: string;
  createdAt: string;
}

export interface CustomCommand {
  name: string;
  description: string;
  output: string;
  createdAt: string;
}

export interface AppUniverseData {
  anyviewerSessions: Array<{
    id: string;
    code: string;
    targetName: string;
    status: 'AGUARDANDO_AUTORIZACAO' | 'CONECTADO_DEMO' | 'ENCERRADO';
    alerts: string[];
    startedAt: string;
    endedAt: string | null;
  }>;
  identityLookups: Array<{
    id: string;
    query: string;
    targetName: string;
    documentDemo: string;
    registryStatus: string;
    region: string;
    notes: string;
    createdAt: string;
  }>;
  creditCards: Array<{
    id: string;
    holder: string;
    maskedNumber: string;
    brand: string;
    demoLimit: number;
    demoBalance: number;
    status: 'ATIVO_DEMO' | 'EM_VERIFICACAO' | 'BLOQUEADO_DEMO';
    history: string[];
  }>;
  giftCards: Array<{
    id: string;
    brand: string;
    category: string;
    demoCode: string;
    creditsValue: number;
    status: 'DISPONIVEL_DEMO' | 'RESERVADO_DEMO' | 'EXPIRADO_DEMO';
    log: string;
  }>;
  bankAccounts: Array<{
    id: string;
    holder: string;
    accountCode: string;
    bankName: string;
    balance: number;
    status: 'REGULAR' | 'ALERTA_NARRATIVO' | 'BLOQUEIO_PREVENTIVO';
    statements: Array<{ date: string; label: string; delta: number }>;
  }>;
  browserHistory: string[];
}

export interface CampaignState {
  id: string;
  operatorName: string;
  difficulty: Difficulty;
  status: CampaignStatus;
  role: StaffRoleTitle;
  balance: number;
  totalEarned: number;
  totalLost: number;
  reputation: number;
  warnings: number;
  callsTotal: number;
  callsSuccess: number;
  callsFailed: number;
  callsRefused: number;
  callsClientHangup: number;
  pendingResetConfirm: boolean;
  pendingTransfer: {
    sector: string;
    justification: string;
  } | null;
  pendingCloseConfirm: boolean;
  goals: CareerGoals;
  settings: CampaignSettings;
  customRules: CustomRule[];
  customCommands: CustomCommand[];
  activeCall: CallSession | null;
  recentCalls: CallSession[];
  transactions: TransactionRecord[];
  protocols: ProtocolRecord[];
  investigations: InvestigationRecord[];
  notifications: NotificationRecord[];
  staffMembers: StaffMember[];
  universe: AppUniverseData;
  createdAt: string;
  updatedAt: string;
}

export interface CommandResult {
  ok: boolean;
  command: string;
  title: string;
  lines: string[];
  openApp?: AppId;
  requiresConfirmation?: boolean;
  state: CampaignState;
}
