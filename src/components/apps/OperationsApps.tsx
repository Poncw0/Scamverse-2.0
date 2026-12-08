import { useState } from 'react';
import { Monitor, Search, CreditCard, Gift, Landmark, ShieldAlert, Check, Ban, RefreshCw } from 'lucide-react';
import type { CampaignState } from '../../types/game';

interface AppCommonProps {
  campaign: CampaignState;
  busy: boolean;
  onAction: (appId: string, action: string, payload?: Record<string, unknown>) => Promise<void>;
}

export function AnyViewerApp({ campaign, busy, onAction }: AppCommonProps) {
  const [targetName, setTargetName] = useState('');
  const activeSessions = campaign.universe.anyviewerSessions;

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Monitor className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold">Sessão de Acesso Remoto Demonstrativo</h3>
          </div>
          <span className="text-xs font-mono text-[#8C9B91]">Modo Cenográfico</span>
        </div>
        <p className="text-xs text-[#8C9B91]">
          Simulador administrativo sem conexão com dispositivos reais. Iniciar sessões sem contexto pode elevar a desconfiança do cliente ativo.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={targetName}
            onChange={(e) => setTargetName(e.target.value)}
            placeholder={campaign.activeCall ? `Sugerido: ${campaign.activeCall.character.name}` : 'Identificação do terminal demo...'}
            className="flex-1 rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void onAction('anyviewer', 'start_session', { targetName: targetName || campaign.activeCall?.character.name })}
            className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            Gerar Sessão Demo
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-[#A7B5AC]">Histórico de Sessões</div>
        {activeSessions.map((s) => (
          <div key={s.id} className="rounded-lg bg-[#111714] border border-[#202B24] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-medium text-[#E6EDE8]">
                <span className="font-mono text-emerald-400">{s.code}</span> · {s.targetName}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-amber-400">{s.status}</span>
                {s.status !== 'ENCERRADO' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onAction('anyviewer', 'end_session', { sessionId: s.id })}
                    className="px-2.5 py-1 rounded bg-[#1E1415] border border-red-900/50 text-xs text-red-300 cursor-pointer"
                  >
                    Encerrar
                  </button>
                )}
              </div>
            </div>
            {s.alerts.map((a, idx) => (
              <div key={idx} className="text-xs text-[#8C9B91]">
                {a}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function IdentityApp({ campaign, busy, onAction }: AppCommonProps) {
  const [query, setQuery] = useState('');

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    await onAction('identity', 'lookup', { query });
    setQuery('');
  };

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold">Consulta de Identidades Fictícias</h3>
          </div>
          {campaign.activeCall && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onAction('identity', 'lookup', { query: campaign.activeCall?.character.name })}
              className="px-3 py-1.5 rounded bg-[#16211B] border border-emerald-700/50 text-xs text-emerald-300 hover:bg-[#1C2B22] cursor-pointer"
            >
              Consultar Cliente Atual
            </button>
          )}
        </div>
        <form onSubmit={(e) => void handleLookup(e)} className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nome do personagem ou código CTA-..."
            className="flex-1 rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={busy || !query.trim()}
            className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
          >
            Consultar
          </button>
        </form>
      </div>

      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-[#A7B5AC]">Fichas Consultadas</div>
        {campaign.universe.identityLookups.length === 0 ? (
          <div className="text-xs text-[#8C9B91] py-6 text-center">Nenhuma consulta executada nesta campanha.</div>
        ) : (
          campaign.universe.identityLookups.map((item) => (
            <div key={item.id} className="rounded-lg bg-[#111714] border border-[#202B24] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-[#E6EDE8]">{item.targetName}</span>
                <span className="font-mono text-xs text-emerald-400">{item.documentDemo}</span>
              </div>
              <div className="text-xs text-[#9AA89F]">{item.registryStatus} · {item.region}</div>
              <div className="text-xs text-[#8C9B91]">{item.notes}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function CreditCardApp({ campaign, busy, onAction }: AppCommonProps) {
  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold">Cartões Demonstrativos (Inventário Cenográfico)</h3>
        </div>
        <span className="text-xs font-mono text-[#8C9B91]">Uso Fictício</span>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {campaign.universe.creditCards.map((card) => (
          <div key={card.id} className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[#E6EDE8]">{card.holder}</div>
                <div className="text-xs font-mono text-[#9AA89F] mt-0.5">
                  {card.maskedNumber} · {card.brand}
                </div>
              </div>
              <span
                className={`text-xs font-mono ${
                  card.status === 'ATIVO_DEMO' ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {card.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums bg-[#0A0E0C] p-2.5 rounded border border-[#1E2822]">
              <div>
                <span className="text-[#8C9B91] block">Limite Demo</span>
                <span className="text-[#E6EDE8]">{card.demoLimit} cr</span>
              </div>
              <div>
                <span className="text-[#8C9B91] block">Saldo Cenográfico</span>
                <span className="text-emerald-400">{card.demoBalance} cr</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onAction('credit_card', 'simulate_check', { cardId: card.id })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#161E19] hover:bg-[#1E2922] border border-[#243029] text-xs text-[#C5D1C9] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Conferir Registro
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onAction('credit_card', 'toggle_status', { cardId: card.id })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#161E19] hover:bg-[#1E2922] border border-[#243029] text-xs text-amber-300 cursor-pointer"
              >
                {card.status === 'ATIVO_DEMO' ? <Ban className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                {card.status === 'ATIVO_DEMO' ? 'Bloquear Demo' : 'Reativar Demo'}
              </button>
            </div>

            <div className="text-xs text-[#8C9B91] space-y-1 border-t border-[#1C2620] pt-2">
              {card.history.slice(0, 3).map((h, i) => (
                <div key={i}>• {h}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GiftCardsApp({ campaign, busy, onAction }: AppCommonProps) {
  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gift className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold">Catálogo de Cartões-Presente Fictícios</h3>
        </div>
        <span className="text-xs font-mono text-[#8C9B91]">Códigos Não Resgatáveis</span>
      </div>

      <div className="space-y-3">
        {campaign.universe.giftCards.map((gc) => (
          <div key={gc.id} className="rounded-lg bg-[#121814] border border-[#202B24] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#E6EDE8]">{gc.brand}</div>
              <div className="text-xs font-mono text-[#9AA89F]">
                {gc.demoCode} · {gc.category} · {gc.creditsValue} créditos
              </div>
              <div className="text-xs text-[#8C9B91]">{gc.log}</div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-mono text-amber-400">{gc.status}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onAction('gift_cards', 'toggle_reserve', { giftCardId: gc.id })}
                className="px-3 py-1.5 rounded bg-[#161E19] hover:bg-[#1E2922] border border-[#243029] text-xs text-[#E6EDE8] cursor-pointer"
              >
                {gc.status === 'DISPONIVEL_DEMO' ? 'Reservar' : 'Liberar'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BankAccessApp({ campaign, busy, onAction }: AppCommonProps) {
  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold">Bank Access — Banco Cenográfico SCAMVERSE</h3>
        </div>
        <span className="text-xs font-mono text-[#8C9B91]">Créditos Fictícios</span>
      </div>

      <div className="space-y-3">
        {campaign.universe.bankAccounts.map((acc) => (
          <div key={acc.id} className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[#E6EDE8]">{acc.holder}</div>
                <div className="text-xs font-mono text-[#9AA89F]">
                  {acc.bankName} · Conta {acc.accountCode}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-mono tabular-nums font-semibold text-emerald-400">
                  {acc.balance} cr
                </div>
                <div className="text-xs font-mono text-amber-400">{acc.status}</div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onAction('bank_access', 'toggle_block', { accountId: acc.id })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#161E19] hover:bg-[#1E2922] border border-[#243029] text-xs text-[#C5D1C9] cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                {acc.status === 'BLOQUEIO_PREVENTIVO' ? 'Remover Bloqueio Narrativo' : 'Aplicar Bloqueio Preventivo'}
              </button>
            </div>

            <div className="space-y-1 border-t border-[#1C2620] pt-2">
              {acc.statements.slice(0, 4).map((st, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="text-[#9AA89F] truncate pr-2">{st.label}</span>
                  <span className={`font-mono tabular-nums shrink-0 ${st.delta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {st.delta >= 0 ? `+${st.delta}` : st.delta} cr
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
