import { useEffect, useRef, useState } from 'react';
import {
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Send,
  FilePlus2,
  ArrowRightLeft,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import type { CampaignState } from '../../types/game';

interface PhoneAppProps {
  campaign: CampaignState;
  busy: boolean;
  onNextCall: () => Promise<void>;
  onAnswer: () => Promise<void>;
  onRefuse: () => Promise<void>;
  onSendMessage: (text: string) => Promise<void>;
  onEndCall: (outcome?: 'SUCESSO' | 'PARCIAL' | 'FRACASSO') => Promise<void>;
  onOpenProtocol: (reason: string, subject: string, description: string, sector?: string) => Promise<void>;
  onRequestTransfer: (sector: string, justification: string) => Promise<void>;
  onConfirmTransfer: (confirm: boolean) => Promise<void>;
}

const TRANSFER_SECTORS = [
  'Financeiro',
  'Comercial',
  'Suporte técnico',
  'Cadastro',
  'Supervisão',
  'Reclamações',
  'Segurança',
];

function getSuspicionStyles(value: number): { bar: string; text: string } {
  if (value >= 80) return { bar: 'bg-red-500', text: 'text-red-400' };
  if (value >= 60) return { bar: 'bg-orange-500', text: 'text-orange-400' };
  if (value >= 40) return { bar: 'bg-amber-500', text: 'text-amber-400' };
  if (value >= 20) return { bar: 'bg-yellow-500', text: 'text-yellow-300' };
  return { bar: 'bg-emerald-500', text: 'text-emerald-400' };
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PhoneApp({
  campaign,
  busy,
  onNextCall,
  onAnswer,
  onRefuse,
  onSendMessage,
  onEndCall,
  onOpenProtocol,
  onRequestTransfer,
  onConfirmTransfer,
}: PhoneAppProps) {
  const [tab, setTab] = useState<'ATUAL' | 'HISTORICO'>('ATUAL');
  const [draft, setDraft] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [showProtocolForm, setShowProtocolForm] = useState(false);
  const [protoReason, setProtoReason] = useState('');
  const [protoSubject, setProtoSubject] = useState('');
  const [protoDesc, setProtoDesc] = useState('');

  const [showTransferForm, setShowTransferForm] = useState(false);
  const [transferSector, setTransferSector] = useState('Financeiro');
  const [transferJustification, setTransferJustification] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const call = campaign.activeCall;

  useEffect(() => {
    if (!call || call.status !== 'ACTIVE') {
      setElapsed(0);
      return;
    }
    const update = () => {
      const start = new Date(call.startedAt).getTime();
      setElapsed(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [call?.id, call?.status, call?.startedAt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [call?.messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    const text = draft;
    setDraft('');
    await onSendMessage(text);
  };

  const handleProtocolSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!protoReason.trim() || !protoSubject.trim() || !protoDesc.trim()) return;
    await onOpenProtocol(protoReason, protoSubject, protoDesc);
    setProtoReason('');
    setProtoSubject('');
    setProtoDesc('');
    setShowProtocolForm(false);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferJustification.trim()) return;
    await onRequestTransfer(transferSector, transferJustification);
    setTransferJustification('');
    setShowTransferForm(false);
  };

  const blockedByMode = campaign.status === 'EXTERNAL_MODE' || campaign.status === 'PAUSED' || campaign.status === 'FIRED';

  return (
    <div className="flex flex-col h-full bg-[#0E1310] text-[#E6EDE8]">
      {/* Top Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#202B24] bg-[#111714]">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0A0E0C] border border-[#1E2822]">
          <button
            type="button"
            onClick={() => setTab('ATUAL')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'ATUAL' ? 'bg-emerald-600 text-white' : 'text-[#9AA89F] hover:text-[#E6EDE8]'
            }`}
          >
            Chamada Atual
          </button>
          <button
            type="button"
            onClick={() => setTab('HISTORICO')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'HISTORICO' ? 'bg-emerald-600 text-white' : 'text-[#9AA89F] hover:text-[#E6EDE8]'
            }`}
          >
            Histórico ({campaign.recentCalls.length})
          </button>
        </div>

        {call && (
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#A7B5AC]">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              {call.status === 'ACTIVE' ? formatDuration(elapsed) : call.status}
            </span>
            <span aria-hidden="true">·</span>
            <span>{call.character.companyName}</span>
          </div>
        )}
      </div>

      {tab === 'ATUAL' ? (
        <div className="flex-1 flex flex-col min-h-0">
          {!call && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-[#141D18] border border-[#243029] flex items-center justify-center">
                <PhoneCall className="w-6 h-6 text-emerald-400" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-lg font-semibold">Central Telefônica em Espera</h3>
                <p className="text-sm text-[#8C9B91]">
                  {campaign.status === 'EXTERNAL_MODE'
                    ? 'Modo Externo (/stop) ativo. Execute /start para retomar o recebimento de chamadas.'
                    : campaign.status === 'PAUSED'
                    ? 'Simulação pausada. Execute /retomar para voltar ao atendimento.'
                    : campaign.status === 'FIRED'
                    ? 'Expediente encerrado por desligamento administrativo.'
                    : 'Nenhuma chamada na linha neste momento. Acione a fila para receber o próximo cliente.'}
                </p>
              </div>
              {!blockedByMode && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onNextCall()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  <PhoneIncoming className="w-4 h-4" />
                  Receber Próxima Chamada
                </button>
              )}
            </div>
          )}

          {call && call.status === 'RINGING' && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6">
              <div className="rounded-xl bg-[#131A16] border border-emerald-500/40 p-6 max-w-md w-full space-y-4">
                <div className="text-xs font-mono text-emerald-400">CHAMADA RECEBIDA</div>
                <div className="space-y-1">
                  <h3 className="text-xl font-semibold text-[#E6EDE8]">{call.character.name}</h3>
                  <div className="text-xs text-[#9AA89F]">
                    {call.character.profession} · {call.character.companyName}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0A0E0C] border border-[#202B24] p-3 text-left text-xs space-y-1">
                  <div className="text-[#8C9B91]">Motivo inicial identificado:</div>
                  <div className="text-[#E6EDE8] font-medium">{call.situation.title}</div>
                  <div className="text-[#9AA89F]">{call.situation.category}</div>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={busy || blockedByMode}
                    onClick={() => void onAnswer()}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <PhoneCall className="w-4 h-4" />
                    Atender
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onRefuse()}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#1A1314] hover:bg-[#28191B] border border-red-900/50 text-red-300 font-medium text-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <PhoneOff className="w-4 h-4" />
                    Recusar
                  </button>
                </div>
              </div>
            </div>
          )}

          {call && call.status === 'ACTIVE' && (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Suspicion Meter Header */}
              <div className="px-4 py-3 bg-[#121814] border-b border-[#202B24] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono font-semibold text-[#E6EDE8] tabular-nums">
                    DESCONFIANÇA DO CLIENTE: {call.suspicion}/100
                  </div>
                  <div className={`text-xs font-medium ${getSuspicionStyles(call.suspicion).text}`}>
                    {call.suspicionBand}
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-[#090C0A] overflow-hidden border border-[#1E2822]">
                  <div
                    className={`h-full transition-all duration-200 ${getSuspicionStyles(call.suspicion).bar}`}
                    style={{ width: `${call.suspicion}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C9B91]">
                  <span>
                    Cliente: <strong className="text-[#E6EDE8]">{call.character.name}</strong> · Conta{' '}
                    <span className="font-mono">{call.character.fictionalAccountCode}</span>
                  </span>
                  <span>
                    Pistas descobertas: {call.character.discoveredClues.filter((c) => c.discovered).length}/
                    {call.character.discoveredClues.length}
                  </span>
                </div>
              </div>

              {/* Pending Transfer Confirmation Banner */}
              {campaign.pendingTransfer && (
                <div className="px-4 py-3 bg-amber-950/40 border-b border-amber-700/50 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-amber-200">
                    Confirmar transferência para <strong>{campaign.pendingTransfer.sector}</strong>? (
                    {campaign.pendingTransfer.justification})
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onConfirmTransfer(true)}
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirmar (SIM)
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onConfirmTransfer(false)}
                      className="px-3 py-1.5 rounded bg-[#18201B] border border-[#2C3A31] text-xs text-[#C5D1C9] cursor-pointer"
                    >
                      Cancelar (NÃO)
                    </button>
                  </div>
                </div>
              )}

              {/* Conversation Log */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {call.messages.map((m) => {
                  const isPlayer = m.sender === 'PLAYER';
                  const isSystem = m.sender === 'SYSTEM';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${
                        isPlayer ? 'items-end' : isSystem ? 'items-center' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed border ${
                          isPlayer
                            ? 'bg-emerald-950/50 border-emerald-700/50 text-[#E6EDE8]'
                            : isSystem
                            ? 'bg-[#171B18] border-amber-800/40 text-amber-200 text-xs font-mono'
                            : 'bg-[#131A16] border-[#243029] text-[#E6EDE8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-1 text-[11px] font-mono text-[#8C9B91]">
                          <span>{isPlayer ? 'VOCÊ (OPERADOR)' : isSystem ? 'SISTEMA' : call.character.name.toUpperCase()}</span>
                          <span>{new Date(m.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="whitespace-pre-wrap">{m.content}</p>
                        {m.sender === 'CHARACTER' && m.suspicionAfter !== m.suspicionBefore && (
                          <div className="mt-1.5 text-[11px] font-mono text-[#9AA89F]">
                            Desconfiança: {m.suspicionBefore} → {m.suspicionAfter}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Inline Forms (Protocol or Transfer) */}
              {showProtocolForm && (
                <form
                  onSubmit={(e) => void handleProtocolSubmit(e)}
                  className="p-3.5 bg-[#121814] border-t border-[#243029] space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Abrir Protocolo Fictício</span>
                    <button
                      type="button"
                      onClick={() => setShowProtocolForm(false)}
                      className="text-[#8C9B91] hover:text-white cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Motivo (ex: Contestação)"
                      value={protoReason}
                      onChange={(e) => setProtoReason(e.target.value)}
                      className="rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Assunto (ex: Fatura duplicada)"
                      value={protoSubject}
                      onChange={(e) => setProtoSubject(e.target.value)}
                      className="rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Descrição detalhada do protocolo..."
                      value={protoDesc}
                      onChange={(e) => setProtoDesc(e.target.value)}
                      className="flex-1 rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                    >
                      Registrar
                    </button>
                  </div>
                </form>
              )}

              {showTransferForm && (
                <form
                  onSubmit={(e) => void handleTransferSubmit(e)}
                  className="p-3.5 bg-[#121814] border-t border-[#243029] space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Transferir Atendimento</span>
                    <button
                      type="button"
                      onClick={() => setShowTransferForm(false)}
                      className="text-[#8C9B91] hover:text-white cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={transferSector}
                      onChange={(e) => setTransferSector(e.target.value)}
                      className="rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8]"
                    >
                      {TRANSFER_SECTORS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      minLength={5}
                      placeholder="Justificativa obrigatória..."
                      value={transferJustification}
                      onChange={(e) => setTransferJustification(e.target.value)}
                      className="flex-1 rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2 rounded bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                    >
                      Solicitar
                    </button>
                  </div>
                </form>
              )}

              {/* Action Bar + Free Text Input */}
              <div className="p-3 bg-[#111714] border-t border-[#202B24] space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProtocolForm((v) => !v);
                      setShowTransferForm(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#161E19] hover:bg-[#1E2922] border border-[#243029] text-xs text-[#C5D1C9] cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5 text-emerald-400" />
                    Abrir Protocolo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTransferForm((v) => !v);
                      setShowProtocolForm(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#161E19] hover:bg-[#1E2922] border border-[#243029] text-xs text-[#C5D1C9] cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                    Transferir
                  </button>
                  <button
                    type="button"
                    disabled={busy || Boolean(campaign.pendingTransfer)}
                    onClick={() => void onEndCall()}
                    className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1F1516] hover:bg-[#2D1C1E] border border-red-900/50 text-xs text-red-300 cursor-pointer disabled:opacity-40"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                    Encerrar Atendimento
                  </button>
                </div>

                <form onSubmit={(e) => void handleSend(e)} className="flex gap-2">
                  <input
                    type="text"
                    value={draft}
                    disabled={busy || blockedByMode}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      blockedByMode
                        ? 'Simulação pausada / Modo Externo ativo...'
                        : 'Escreva livremente sua fala como operador...'
                    }
                    className="flex-1 rounded-lg bg-[#090C0A] border border-[#243029] px-3.5 py-2.5 text-sm text-[#E6EDE8] placeholder:text-[#65756B] focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={busy || blockedByMode || !draft.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Enviar</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {campaign.recentCalls.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#8C9B91]">
              Nenhuma chamada encerrada registrada nesta campanha.
            </div>
          ) : (
            campaign.recentCalls.map((c) => (
              <div key={c.id} className="rounded-lg bg-[#111714] border border-[#202B24] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {c.outcome === 'ENCERRAMENTO_CLIENTE' || c.outcome === 'SUSPEITA' ? (
                      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <span className="font-semibold text-sm text-[#E6EDE8]">{c.character.name}</span>
                    <span className="text-xs text-[#8C9B91]">· {c.situation.companyName}</span>
                  </div>
                  <span className="text-xs font-mono text-amber-400">
                    {c.classification || c.outcome}
                  </span>
                </div>
                <p className="text-xs text-[#9AA89F]">{c.endReason}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-[#8C9B91] pt-1 border-t border-[#1C2620]">
                  <span>Duração: {c.durationSeconds}s</span>
                  <span>Desconfiança final: {c.suspicion}/100</span>
                  <span className={c.financialDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                    Saldo: {c.financialDelta >= 0 ? `+${c.financialDelta}` : c.financialDelta} cr
                  </span>
                  <span>Reputação: {c.reputationDelta >= 0 ? `+${c.reputationDelta}` : c.reputationDelta}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
