import { useState } from 'react';
import {
  Phone,
  Monitor,
  UserSearch,
  CreditCard,
  Gift,
  Landmark,
  Globe,
  BookOpen,
  ShieldAlert,
  UserCheck,
  TrendingUp,
  BarChart3,
  Bell,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Home,
  X,
  Users,
  Target,
  AlertCircle,
} from 'lucide-react';
import type { AppId, CampaignSettings, CampaignState, CommandResult, Difficulty } from '../types/game';
import { PhoneApp } from './apps/PhoneApp';
import { AnyViewerApp, BankAccessApp, CreditCardApp, GiftCardsApp, IdentityApp } from './apps/OperationsApps';
import {
  BrowserApp,
  CallAnalyticsApp,
  DarkTraceApp,
  MoneyFlowApp,
  ScriptApp,
  VictimProfileApp,
} from './apps/IntelApps';
import { CommandTerminal } from './CommandTerminal';
import { ExternalModeModal } from './ExternalModeModal';

interface DesktopWorkspaceProps {
  campaign: CampaignState;
  busy: boolean;
  errorToast: string | null;
  commandOutputs: CommandResult[];
  onClearError: () => void;
  onReturnToTitle: () => void;
  onUpdateSettings: (settings: Partial<CampaignSettings>) => Promise<void>;
  onMarkNotificationsRead: () => Promise<void>;
  onNextCall: () => Promise<void>;
  onAnswer: () => Promise<void>;
  onRefuse: () => Promise<void>;
  onSendMessage: (text: string) => Promise<void>;
  onEndCall: (outcome?: 'SUCESSO' | 'PARCIAL' | 'FRACASSO') => Promise<void>;
  onOpenProtocol: (reason: string, subject: string, description: string, sector?: string) => Promise<void>;
  onRequestTransfer: (sector: string, justification: string) => Promise<void>;
  onConfirmTransfer: (confirm: boolean) => Promise<void>;
  onAddNote: (text: string) => Promise<void>;
  onAppAction: (appId: string, action: string, payload?: Record<string, unknown>) => Promise<void>;
  onExecuteCommand: (cmd: string) => Promise<CommandResult>;
  onAddExternalRule: (label: string, value: string) => Promise<void>;
  onAddExternalCommand: (name: string, description: string, output: string) => Promise<void>;
}

const OFFICIAL_APPS: Array<{ id: AppId; label: string; category: string; icon: typeof Phone }> = [
  { id: 'phone', label: 'Phone', category: 'Central', icon: Phone },
  { id: 'victim_profile', label: 'Victim Profile', category: 'Dossiê', icon: UserCheck },
  { id: 'identity', label: 'Identity', category: 'Consulta', icon: UserSearch },
  { id: 'bank_access', label: 'Bank Access', category: 'Banco Demo', icon: Landmark },
  { id: 'credit_card', label: 'Credit Card', category: 'Cartões Demo', icon: CreditCard },
  { id: 'gift_cards', label: 'Gift Cards', category: 'Vales Demo', icon: Gift },
  { id: 'anyviewer', label: 'AnyViewer', category: 'Remoto Demo', icon: Monitor },
  { id: 'browser', label: 'Browser', category: 'Intranet', icon: Globe },
  { id: 'script', label: 'Script', category: 'Referência', icon: BookOpen },
  { id: 'darktrace', label: 'DarkTrace', category: 'Auditoria', icon: ShieldAlert },
  { id: 'moneyflow', label: 'MoneyFlow', category: 'Economia', icon: TrendingUp },
  { id: 'call_analytics', label: 'Call Analytics', category: 'Métricas', icon: BarChart3 },
];

export function DesktopWorkspace({
  campaign,
  busy,
  errorToast,
  commandOutputs,
  onClearError,
  onReturnToTitle,
  onUpdateSettings,
  onMarkNotificationsRead,
  onNextCall,
  onAnswer,
  onRefuse,
  onSendMessage,
  onEndCall,
  onOpenProtocol,
  onRequestTransfer,
  onConfirmTransfer,
  onAddNote,
  onAppAction,
  onExecuteCommand,
  onAddExternalRule,
  onAddExternalCommand,
}: DesktopWorkspaceProps) {
  const [openApps, setOpenApps] = useState<AppId[]>(['phone', 'victim_profile', 'moneyflow']);
  const [activeApp, setActiveApp] = useState<AppId>('phone');
  const [mobilePane, setMobilePane] = useState<'APPS' | 'CENTER' | 'PANEL'>('CENTER');
  const [rightTab, setRightTab] = useState<'EVENTOS' | 'METAS' | 'EQUIPE'>('EVENTOS');

  const openAppWindow = (id: AppId) => {
    setOpenApps((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveApp(id);
    setMobilePane('CENTER');
  };

  const closeAppWindow = (id: AppId) => {
    if (openApps.length <= 1) return;
    const remaining = openApps.filter((a) => a !== id);
    setOpenApps(remaining);
    if (activeApp === id) {
      setActiveApp(remaining[0]);
    }
  };

  const handleCommand = async (cmd: string) => {
    const res = await onExecuteCommand(cmd);
    if (res.openApp) {
      openAppWindow(res.openApp);
    }
  };

  const unreadCount = campaign.notifications.filter((n) => !n.isRead).length;
  const activeCall = campaign.activeCall;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#090C0A] text-[#E6EDE8] overflow-hidden">
      {/* Top Corporate Workstation Bar */}
      <header className="h-12 px-4 border-b border-[#202B24] bg-[#0D120F] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-bold tracking-wider text-sm text-[#E6EDE8] whitespace-nowrap shrink-0">
            SCAM<span className="text-emerald-400">VERSE</span>
          </span>
          <span className="hidden md:inline text-xs text-[#7B8B81] truncate">
            v2.0 · {campaign.role} · Dificuldade {campaign.difficulty} · {campaign.status}
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
          <span className="text-emerald-400 font-semibold">{campaign.balance} cr</span>
          <span className="hidden sm:inline text-[#A7B5AC]">Rep: {campaign.reputation}</span>
          {activeCall && (
            <span className="hidden lg:inline text-amber-400">
              Desconfiança: {activeCall.suspicion}/100
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void onUpdateSettings({ soundEnabled: !campaign.settings.soundEnabled })}
            title={campaign.settings.soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="p-2 rounded hover:bg-[#17201B] text-[#A7B5AC] hover:text-white cursor-pointer"
          >
            {campaign.settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => void handleCommand(campaign.status === 'PAUSED' ? '/retomar' : '/pausar')}
            title={campaign.status === 'PAUSED' ? 'Retomar simulação' : 'Pausar simulação'}
            className="p-2 rounded hover:bg-[#17201B] text-[#A7B5AC] hover:text-white cursor-pointer"
          >
            {campaign.status === 'PAUSED' ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setRightTab('EVENTOS');
              setMobilePane('PANEL');
              void onMarkNotificationsRead();
            }}
            title="Notificações"
            className="relative p-2 rounded hover:bg-[#17201B] text-[#A7B5AC] hover:text-white cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 text-[10px] font-mono text-amber-400 font-bold">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onReturnToTitle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#141C17] hover:bg-[#1B261F] border border-[#243029] text-xs text-[#E6EDE8] whitespace-nowrap cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </header>

      {/* Error Toast */}
      {errorToast && (
        <div className="px-4 py-2 bg-red-950/80 border-b border-red-800/60 flex items-center justify-between gap-3 text-xs text-red-200 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorToast}</span>
          </div>
          <button type="button" onClick={onClearError} className="text-red-300 hover:text-white cursor-pointer">
            Fechar
          </button>
        </div>
      )}

      {/* 3-Area Desktop Layout */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* AREA 1: Left Sidebar (12 Official Apps) */}
        <aside
          className={`${
            mobilePane === 'APPS' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-56 flex-col border-r border-[#202B24] bg-[#0C100D] shrink-0`}
        >
          <div className="px-4 py-3 border-b border-[#1A231E] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#C5D1C9]">Aplicativos (12)</span>
            <span className="text-[11px] font-mono text-[#7B8B81]">Oficial</span>
          </div>
          <nav className="flex-1 overflow-y-auto p-2 space-y-1">
            {OFFICIAL_APPS.map((app) => {
              const Icon = app.icon;
              const isActive = activeApp === app.id;
              const isOpen = openApps.includes(app.id);
              const isPhoneRinging = app.id === 'phone' && activeCall?.status === 'RINGING';
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => openAppWindow(app.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-950/50 border border-emerald-700/50 text-[#E6EDE8]'
                      : 'hover:bg-[#141B17] border border-transparent text-[#A7B5AC]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-[#8C9B91]'}`} />
                    <span className="text-xs font-medium truncate">{app.label}</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#7B8B81] shrink-0">
                    {isPhoneRinging ? 'TOCANDO' : isOpen ? 'Aberto' : app.category}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* AREA 2: Center Workspace (Window Tabs + Active App + Terminal) */}
        <main
          className={`${
            mobilePane === 'CENTER' ? 'flex' : 'hidden'
          } lg:flex flex-1 flex-col min-w-0 min-h-0 bg-[#090C0A]`}
        >
          {/* Open Window Tabs (preserves all app state while switching) */}
          <div className="flex items-center gap-1 px-2 pt-2 border-b border-[#202B24] bg-[#0D120F] overflow-x-auto shrink-0">
            {openApps.map((appId) => {
              const meta = OFFICIAL_APPS.find((a) => a.id === appId)!;
              const Icon = meta.icon;
              const isCurrent = activeApp === appId;
              return (
                <div
                  key={appId}
                  className={`flex items-center gap-2 px-3 py-2 rounded-t-lg border-t border-x text-xs transition-colors shrink-0 ${
                    isCurrent
                      ? 'bg-[#0E1310] border-[#243029] text-[#E6EDE8] font-medium'
                      : 'bg-[#0A0E0C] border-transparent text-[#8C9B91] hover:text-[#C5D1C9]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveApp(appId)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-emerald-400" />
                    {meta.label}
                  </button>
                  {openApps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => closeAppWindow(appId)}
                      aria-label={`Fechar ${meta.label}`}
                      className="text-[#6E7D73] hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mounted Active Apps (kept mounted via hidden class when open so form drafts/scroll aren't lost!) */}
          <div className="flex-1 relative min-h-0 overflow-hidden">
            {openApps.map((appId) => (
              <div key={appId} className={activeApp === appId ? 'h-full w-full' : 'hidden'}>
                {appId === 'phone' && (
                  <PhoneApp
                    campaign={campaign}
                    busy={busy}
                    onNextCall={onNextCall}
                    onAnswer={onAnswer}
                    onRefuse={onRefuse}
                    onSendMessage={onSendMessage}
                    onEndCall={onEndCall}
                    onOpenProtocol={onOpenProtocol}
                    onRequestTransfer={onRequestTransfer}
                    onConfirmTransfer={onConfirmTransfer}
                  />
                )}
                {appId === 'anyviewer' && <AnyViewerApp campaign={campaign} busy={busy} onAction={onAppAction} />}
                {appId === 'identity' && <IdentityApp campaign={campaign} busy={busy} onAction={onAppAction} />}
                {appId === 'credit_card' && <CreditCardApp campaign={campaign} busy={busy} onAction={onAppAction} />}
                {appId === 'gift_cards' && <GiftCardsApp campaign={campaign} busy={busy} onAction={onAppAction} />}
                {appId === 'bank_access' && <BankAccessApp campaign={campaign} busy={busy} onAction={onAppAction} />}
                {appId === 'browser' && <BrowserApp campaign={campaign} onAction={onAppAction} />}
                {appId === 'script' && <ScriptApp />}
                {appId === 'darktrace' && <DarkTraceApp campaign={campaign} busy={busy} onAction={onAppAction} />}
                {appId === 'victim_profile' && (
                  <VictimProfileApp campaign={campaign} busy={busy} onAddNote={onAddNote} />
                )}
                {appId === 'moneyflow' && <MoneyFlowApp campaign={campaign} />}
                {appId === 'call_analytics' && <CallAnalyticsApp campaign={campaign} />}
              </div>
            ))}
          </div>

          {/* Integrated Command Terminal */}
          <CommandTerminal
            pendingResetConfirm={campaign.pendingResetConfirm}
            pendingTransfer={campaign.pendingTransfer}
            busy={busy}
            historyOutputs={commandOutputs}
            onExecute={handleCommand}
          />
        </main>

        {/* AREA 3: Right Side Panel (Employee, Suspicion, Goals, Staff, Events) */}
        <aside
          className={`${
            mobilePane === 'PANEL' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-80 flex-col border-l border-[#202B24] bg-[#0C100D] shrink-0`}
        >
          {/* Operator Summary */}
          <div className="p-4 border-b border-[#1E2822] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#E6EDE8]">{campaign.operatorName}</div>
                <div className="text-xs text-emerald-400">{campaign.role}</div>
              </div>
              <div className="text-right text-xs font-mono">
                <div className="text-[#8C9B91]">Dificuldade</div>
                <div className="text-amber-400 font-semibold">{campaign.difficulty}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-[#090C0A] rounded-lg border border-[#1E2822] p-2.5 text-xs font-mono tabular-nums">
              <div>
                <div className="text-[10px] text-[#8C9B91]">Saldo</div>
                <div className="text-[#E6EDE8] font-semibold">{campaign.balance}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#8C9B91]">Reputação</div>
                <div className="text-emerald-400 font-semibold">{campaign.reputation}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#8C9B91]">Alertas</div>
                <div className={campaign.warnings > 0 ? 'text-red-400 font-semibold' : 'text-[#E6EDE8]'}>
                  {campaign.warnings}/5
                </div>
              </div>
            </div>

            {/* Active Call Suspicion Readout */}
            {activeCall && (
              <div className="rounded-lg bg-[#111714] border border-[#243029] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#C5D1C9]">DESCONFIANÇA</span>
                  <span className={activeCall.suspicion >= 70 ? 'text-red-400 font-bold' : 'text-amber-400 font-bold'}>
                    {activeCall.suspicion}/100
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#090C0A] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      activeCall.suspicion >= 75
                        ? 'bg-red-500'
                        : activeCall.suspicion >= 40
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${activeCall.suspicion}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#8C9B91]">
                  {activeCall.character.name} · {activeCall.suspicionBand}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel Tabs */}
          <div className="flex border-b border-[#1E2822] px-2 pt-2 gap-1 text-xs">
            <button
              type="button"
              onClick={() => setRightTab('EVENTOS')}
              className={`flex-1 py-2 rounded-t font-medium cursor-pointer ${
                rightTab === 'EVENTOS' ? 'bg-[#121814] text-emerald-400' : 'text-[#8C9B91]'
              }`}
            >
              Eventos ({campaign.notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setRightTab('METAS')}
              className={`flex-1 py-2 rounded-t font-medium cursor-pointer ${
                rightTab === 'METAS' ? 'bg-[#121814] text-emerald-400' : 'text-[#8C9B91]'
              }`}
            >
              Metas
            </button>
            <button
              type="button"
              onClick={() => setRightTab('EQUIPE')}
              className={`flex-1 py-2 rounded-t font-medium cursor-pointer ${
                rightTab === 'EQUIPE' ? 'bg-[#121814] text-emerald-400' : 'text-[#8C9B91]'
              }`}
            >
              Equipe
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {rightTab === 'EVENTOS' &&
              (campaign.notifications.length === 0 ? (
                <div className="text-xs text-[#8C9B91] text-center py-6">Nenhum acontecimento registrado.</div>
              ) : (
                campaign.notifications.slice(0, 20).map((n) => (
                  <div key={n.id} className="rounded-lg bg-[#111714] border border-[#1E2822] p-2.5 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#E6EDE8] truncate">{n.title}</span>
                      <span className="text-[10px] font-mono text-[#7B8B81] shrink-0">
                        {new Date(n.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-[#9AA89F] leading-snug">{n.description}</div>
                    <div className="text-[10px] font-mono text-emerald-400/80">{n.origin}</div>
                  </div>
                ))
              ))}

            {rightTab === 'METAS' && (
              <div className="space-y-3 text-xs">
                <div className="rounded-lg bg-[#111714] border border-[#1E2822] p-3 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-emerald-400">
                    <Target className="w-4 h-4" />
                    {campaign.goals.nextRole ? `Próximo cargo: ${campaign.goals.nextRole}` : 'Cargo Máximo Alcançado'}
                  </div>
                  {campaign.goals.nextRole && (
                    <div className="space-y-1.5 font-mono tabular-nums text-[#C5D1C9]">
                      <div>Êxitos: {campaign.callsSuccess}/{campaign.goals.requiredSuccessCalls}</div>
                      <div>Reputação: {campaign.reputation}/{campaign.goals.requiredReputation}</div>
                      <div>Saldo mín.: {campaign.balance}/{campaign.goals.requiredMinBalance} cr</div>
                      <div>Investigações abertas máx.: {campaign.goals.maxActiveInvestigations}</div>
                    </div>
                  )}
                </div>

                <div className="rounded-lg bg-[#111714] border border-[#1E2822] p-3 space-y-1.5">
                  <div className="font-semibold text-[#E6EDE8]">Protocolos Recentes ({campaign.protocols.length})</div>
                  {campaign.protocols.length === 0 ? (
                    <div className="text-[#8C9B91]">Nenhum protocolo aberto.</div>
                  ) : (
                    campaign.protocols.slice(0, 5).map((p) => (
                      <div key={p.id} className="text-[#9AA89F] font-mono">
                        {p.protocolNumber} · {p.subject}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {rightTab === 'EQUIPE' && (
              <div className="space-y-2.5 text-xs">
                {campaign.staffMembers.map((s) => (
                  <div key={s.id} className="rounded-lg bg-[#111714] border border-[#1E2822] p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#E6EDE8] inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-emerald-400" />
                        {s.name}
                      </span>
                      <span className="font-mono text-amber-400">{s.role}</span>
                    </div>
                    <div className="text-[#8C9B91]">{s.opinion}</div>
                    <div className="text-[#C5D1C9] italic">"{s.lastMessage}"</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Switcher (<= 15% sticky height, >= 44px touch targets) */}
      <nav className="lg:hidden grid grid-cols-3 border-t border-[#202B24] bg-[#0D120F] shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('APPS')}
          className={`min-h-[46px] text-xs font-medium cursor-pointer ${
            mobilePane === 'APPS' ? 'text-emerald-400 bg-[#131B16]' : 'text-[#9AA89F]'
          }`}
        >
          Aplicativos (12)
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('CENTER')}
          className={`min-h-[46px] text-xs font-medium cursor-pointer ${
            mobilePane === 'CENTER' ? 'text-emerald-400 bg-[#131B16]' : 'text-[#9AA89F]'
          }`}
        >
          Central & Terminal
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('PANEL')}
          className={`min-h-[46px] text-xs font-medium cursor-pointer ${
            mobilePane === 'PANEL' ? 'text-emerald-400 bg-[#131B16]' : 'text-[#9AA89F]'
          }`}
        >
          Painel & Metas
        </button>
      </nav>

      {/* External Mode Overlay (/stop) */}
      <ExternalModeModal
        campaign={campaign}
        busy={busy}
        onAddRule={onAddExternalRule}
        onAddCommand={onAddExternalCommand}
        onChangeDifficulty={async (diff: Difficulty) => {
          await onExecuteCommand(`/difficulty ${diff}`);
        }}
        onResume={async () => {
          await onExecuteCommand('/start');
        }}
      />
    </div>
  );
}
