import { useState } from 'react';
import { Globe, BookOpen, Shield, UserCheck, TrendingUp, BarChart3, Send } from 'lucide-react';
import type { CampaignState } from '../../types/game';

interface IntelAppProps {
  campaign: CampaignState;
  busy: boolean;
  onAction: (appId: string, action: string, payload?: Record<string, unknown>) => Promise<void>;
  onAddNote: (text: string) => Promise<void>;
}

const FICTIONAL_SITES: Record<string, { title: string; subtitle: string; body: string[]; services: string[] }> = {
  'central.scamverse': {
    title: 'Portal Institucional — Central SCAMVERSE',
    subtitle: 'Normas operacionais, empresas parceiras e diretrizes de atendimento cenográfico.',
    body: [
      'Todas as operações da Central SCAMVERSE utilizam créditos fictícios e protocolos internos de simulação.',
      'Empresas integradas: Nexora Serviços, Vértice Telecom, Solstice Energia, Cromos Pagamentos, Aether Cloud, Horizonte Seguros, Lumen Entretenimento e Krypton Logística.',
    ],
    services: ['Consulta de Protocolos', 'Diretrizes de Atendimento', 'Boletim de Auditoria DarkTrace'],
  },
  'nexora.scamverse': {
    title: 'Nexora Serviços Corporativos',
    subtitle: 'Gestão de assinaturas digitais, faturamento empresarial e suporte cadastral.',
    body: [
      'A Nexora Serviços opera planos mensais com renovação programada a cada 30 dias.',
      'Estornos administrativos exigem abertura de protocolo com motivo, assunto e descrição consistentes.',
    ],
    services: ['Nexora Essencial (89 cr/mês)', 'Nexora Corporativo Plus (240 cr/mês)', 'Revisão de Fatura'],
  },
  'vertice.scamverse': {
    title: 'Vértice Telecom & Conectividade',
    subtitle: 'Comunicações integradas e infraestrutura de rede fictícia.',
    body: [
      'Oscilações em cobranças automáticas podem ocorrer durante janelas de atualização cadastral.',
      'Solicitações de acesso remoto sem justificativa técnica formal devem ser evitadas.',
    ],
    services: ['Vértice Fibra Empresarial', 'Plano Voz Corporativa', 'Suporte Técnico Nível 1'],
  },
  'cromos.scamverse': {
    title: 'Cromos Pagamentos S/A (Fictício)',
    subtitle: 'Compensação de créditos cenográficos e gestão de cartões demonstrativos.',
    body: [
      'Pagamentos compensados em fim de expediente podem levar até 1 ciclo operacional para baixa visual.',
      'Bloqueios preventivos protegem contas sob análise de inconsistência.',
    ],
    services: ['Cromos Conta Digital', 'Cartão Demo Corporativo', 'Auditoria de Lançamentos'],
  },
  'solstice.scamverse': {
    title: 'Solstice Energia & Utilidades',
    subtitle: 'Distribuição energética fictícia e leitura inteligente de consumo.',
    body: [
      'Faturas de condomínios e residências possuem código de conta CTA separado por titularidade.',
    ],
    services: ['Solstice Residencial', 'Solstice Condomínios', 'Segunda Via Cenográfica'],
  },
};

export function BrowserApp({ campaign, onAction }: Pick<IntelAppProps, 'campaign' | 'onAction'>) {
  const [currentUrl, setCurrentUrl] = useState('central.scamverse');
  const [searchTerm, setSearchTerm] = useState('');
  const site = FICTIONAL_SITES[currentUrl] ?? FICTIONAL_SITES['central.scamverse'];

  const visit = (url: string) => {
    setCurrentUrl(url);
    void onAction('browser', 'visit', { site: url });
  };

  const matchingProtocol = searchTerm.trim()
    ? campaign.protocols.filter(
        (p) =>
          p.protocolNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.characterName.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];

  return (
    <div className="h-full flex flex-col bg-[#0E1310]">
      <div className="p-3 bg-[#111714] border-b border-[#202B24] space-y-2.5">
        <div className="flex items-center gap-2 px-3 py-2 rounded bg-[#090C0A] border border-[#243029] text-xs font-mono text-emerald-400">
          <Globe className="w-3.5 h-3.5 shrink-0" />
          <span>https://{currentUrl}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(FICTIONAL_SITES).map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => visit(url)}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                currentUrl === url
                  ? 'bg-emerald-600 text-white font-medium'
                  : 'bg-[#151C18] text-[#9AA89F] hover:text-[#E6EDE8] border border-[#202B24]'
              }`}
            >
              {url}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold text-[#E6EDE8]">{site.title}</h3>
          <p className="text-xs text-[#8C9B91]">{site.subtitle}</p>
        </div>

        <div className="space-y-2 text-sm text-[#C5D1C9] leading-relaxed">
          {site.body.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-2">
          <div className="text-xs font-semibold text-emerald-400">Serviços Publicados</div>
          <ul className="text-xs text-[#A7B5AC] space-y-1">
            {site.services.map((s) => (
              <li key={s}>• {s}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-2.5">
          <div className="text-xs font-semibold text-[#E6EDE8]">Consulta Pública de Pedidos e Protocolos</div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Digite código PRT-... ou nome do cliente"
            className="w-full rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
          />
          {searchTerm.trim() && (
            <div className="text-xs text-[#9AA89F] space-y-1">
              {matchingProtocol.length === 0 ? (
                <div>Nenhum registro público encontrado para "{searchTerm}".</div>
              ) : (
                matchingProtocol.map((p) => (
                  <div key={p.id} className="font-mono">
                    {p.protocolNumber} · {p.characterName} · {p.subject} ({p.status})
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ScriptApp() {
  const sections = [
    {
      title: '1. Procedimento Padrão de Abertura',
      content:
        'Cumprimente o cliente com clareza, confirme o nome e o assunto informado na chamada e evite contradições com os valores do extrato demonstrativo.',
    },
    {
      title: '2. Políticas de Protocolo e Transferência',
      content:
        'Sempre que houver contestação ou atualização cadastral, registre um protocolo formal via /abrir_protocolo ou pelo botão no Phone. Transferências exigem setor válido e justificativa administrativa.',
    },
    {
      title: '3. Gestão de Desconfiança',
      content:
        'Respostas vagas, valores divergentes do cadastro e pedidos injustificados de acesso remoto elevam rapidamente a desconfiança. Ao atingir 100/100, o cliente desliga automaticamente.',
    },
    {
      title: '4. Limites Éticos e Ficcionais',
      content:
        'Todos os cenários do SCAMVERSE são abstrações narrativas. Este manual orienta exclusivamente a conduta dentro do simulador e não fornece procedimentos reais de fraude.',
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-4 space-y-3 bg-[#0E1310]">
      <div className="flex items-center gap-2 pb-2 border-b border-[#202B24]">
        <BookOpen className="w-4 h-4 text-emerald-400" />
        <h3 className="text-sm font-semibold">Script — Biblioteca de Referência Administrativa</h3>
      </div>
      {sections.map((s) => (
        <div key={s.title} className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-1.5">
          <div className="text-sm font-semibold text-emerald-400">{s.title}</div>
          <p className="text-xs leading-relaxed text-[#A7B5AC]">{s.content}</p>
        </div>
      ))}
    </div>
  );
}

export function DarkTraceApp({ campaign, busy, onAction }: Pick<IntelAppProps, 'campaign' | 'busy' | 'onAction'>) {
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const openCount = campaign.investigations.filter((i) => i.status === 'ABERTA' || i.status === 'EM_ANDAMENTO').length;
  const riskLabel = openCount >= 3 ? 'CRÍTICO' : openCount === 2 ? 'ALTO' : openCount === 1 ? 'MODERADO' : 'BAIXO';

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-amber-400" />
          <div>
            <h3 className="text-sm font-semibold">DarkTrace — Auditoria e Investigação Narrativa</h3>
            <p className="text-xs text-[#8C9B91]">Baseado exclusivamente em ocorrências reais registradas na campanha.</p>
          </div>
        </div>
        <div className="text-right text-xs font-mono">
          <div className="text-[#8C9B91]">Risco Narrativo</div>
          <div className={openCount >= 2 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
            {riskLabel} ({openCount} abertas)
          </div>
        </div>
      </div>

      {campaign.investigations.length === 0 ? (
        <div className="rounded-lg bg-[#111714] border border-[#202B24] p-8 text-center text-sm text-[#8C9B91]">
          Nenhuma ocorrência aberta no DarkTrace. Mantenha consistência nos atendimentos para evitar auditorias.
        </div>
      ) : (
        <div className="space-y-3">
          {campaign.investigations.map((inv) => (
            <div key={inv.id} className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs font-semibold text-amber-400">
                  {inv.investigationCode} · {inv.category} · Severidade {inv.severity}
                </div>
                <span className="text-xs font-mono text-[#E6EDE8]">{inv.status}</span>
              </div>
              <p className="text-sm text-[#E6EDE8]">{inv.description}</p>
              <div className="text-xs text-[#8C9B91]">
                Origem: {inv.origin} · Consequência: {inv.consequence}
              </div>

              {inv.evidence.length > 0 && (
                <div className="rounded bg-[#0A0E0C] border border-[#1E2822] p-2.5 text-xs text-[#9AA89F] space-y-1">
                  <div className="font-semibold text-[#C5D1C9]">Evidências registradas:</div>
                  {inv.evidence.map((ev, i) => (
                    <div key={i}>• {ev}</div>
                  ))}
                </div>
              )}

              <div className="text-xs text-[#8C9B91] space-y-1">
                {inv.updates.map((u, idx) => (
                  <div key={idx}>
                    [{new Date(u.date).toLocaleTimeString('pt-BR')}] {u.note}
                  </div>
                ))}
              </div>

              {inv.status !== 'ARQUIVADA' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = notesById[inv.id] || '';
                    if (!text.trim()) return;
                    void onAction('darktrace', 'respond_investigation', { investigationId: inv.id, note: text });
                    setNotesById((prev) => ({ ...prev, [inv.id]: '' }));
                  }}
                  className="flex gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={notesById[inv.id] || ''}
                    onChange={(e) => setNotesById((prev) => ({ ...prev, [inv.id]: e.target.value }))}
                    placeholder="Apresentar justificativa administrativa (min. 20 caracteres para arquivar)..."
                    className="flex-1 rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Responder
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VictimProfileApp({ campaign, busy, onAddNote }: Pick<IntelAppProps, 'campaign' | 'busy' | 'onAddNote'>) {
  const [noteDraft, setNoteDraft] = useState('');
  const target = campaign.activeCall ?? campaign.recentCalls[0] ?? null;

  if (!target) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-sm text-[#8C9B91] bg-[#0E1310]">
        Nenhum personagem em foco. Atenda uma ligação para visualizar o dossiê público e pistas descobertas.
      </div>
    );
  }

  const c = target.character;
  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <h3 className="text-base font-semibold text-[#E6EDE8]">{c.name}</h3>
          </div>
          <span className="text-xs font-mono text-[#8C9B91]">{c.originCategory} · {c.age} anos</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#8C9B91] block">Profissão</span>
            <span className="text-[#E6EDE8]">{c.profession}</span>
          </div>
          <div>
            <span className="text-[#8C9B91] block">Empresa Fictícia</span>
            <span className="text-[#E6EDE8]">{c.companyName}</span>
          </div>
          <div>
            <span className="text-[#8C9B91] block">Personalidade Observada</span>
            <span className="text-[#E6EDE8]">{c.personality}</span>
          </div>
          <div>
            <span className="text-[#8C9B91] block">Desconfiança</span>
            <span className="font-mono text-amber-400">
              {target.suspicion}/100 ({target.suspicionBand})
            </span>
          </div>
        </div>

        <div className="text-xs text-[#A7B5AC] pt-2 border-t border-[#1E2822]">
          <span className="font-semibold text-[#C5D1C9]">Histórico público: </span>
          {c.history}
        </div>
      </div>

      <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-2.5">
        <div className="text-xs font-semibold text-emerald-400">Informações Descobertas na Conversa / Ferramentas</div>
        {c.discoveredClues.filter((cl) => cl.discovered).length === 0 ? (
          <p className="text-xs text-[#8C9B91]">
            Nenhuma pista adicional desbloqueada ainda. Converse com o personagem ou consulte o módulo Identity.
          </p>
        ) : (
          <div className="space-y-2">
            {c.discoveredClues
              .filter((cl) => cl.discovered)
              .map((cl) => (
                <div key={cl.id} className="rounded bg-[#0A0E0C] border border-[#1E2822] p-2.5 text-xs">
                  <div className="font-semibold text-[#E6EDE8]">{cl.label} ({cl.source})</div>
                  <div className="text-[#9AA89F] mt-0.5">{cl.detail}</div>
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-3">
        <div className="text-xs font-semibold text-[#E6EDE8]">Observações Administrativas</div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!noteDraft.trim()) return;
            void onAddNote(noteDraft);
            setNoteDraft('');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Registrar nota sobre este atendimento..."
            className="flex-1 rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={busy || !noteDraft.trim()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" />
            Salvar
          </button>
        </form>
        {target.notes.length > 0 && (
          <div className="space-y-1.5 text-xs text-[#9AA89F]">
            {target.notes.map((n) => (
              <div key={n.id} className="p-2 rounded bg-[#0A0E0C] border border-[#1E2822]">
                {n.text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function MoneyFlowApp({ campaign }: Pick<IntelAppProps, 'campaign'>) {
  const recentTxs = [...campaign.transactions].slice(0, 10).reverse();
  const maxVal = Math.max(100, ...recentTxs.map((t) => Math.abs(t.amount)));

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3.5">
          <div className="text-xs text-[#8C9B91]">Saldo Atual</div>
          <div className="text-xl font-mono tabular-nums font-semibold text-[#E6EDE8] mt-1">
            {campaign.balance} cr
          </div>
        </div>
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3.5">
          <div className="text-xs text-[#8C9B91]">Ganhos Obtidos</div>
          <div className="text-xl font-mono tabular-nums font-semibold text-emerald-400 mt-1">
            +{campaign.totalEarned} cr
          </div>
        </div>
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3.5">
          <div className="text-xs text-[#8C9B91]">Perdas Registradas</div>
          <div className="text-xl font-mono tabular-nums font-semibold text-red-400 mt-1">
            -{campaign.totalLost} cr
          </div>
        </div>
      </div>

      {recentTxs.length > 0 && (
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E6EDE8]">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Movimentações Recentes
          </div>
          <svg viewBox="0 0 360 90" className="w-full h-24">
            {recentTxs.map((tx, i) => {
              const barH = Math.max(8, Math.round((tx.amount / maxVal) * 65));
              const x = i * 34 + 10;
              const isGain = tx.txType === 'GANHO' || tx.txType === 'BONUS';
              return (
                <g key={tx.id}>
                  <rect
                    x={x}
                    y={78 - barH}
                    width="22"
                    height={barH}
                    rx="3"
                    fill={isGain ? '#10B981' : '#EF4444'}
                    opacity="0.85"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#A7B5AC]">Extrato Oficial de Movimentações</div>
        {campaign.transactions.length === 0 ? (
          <div className="text-xs text-[#8C9B91] py-6 text-center">Nenhuma transação registrada ainda.</div>
        ) : (
          campaign.transactions.map((t) => {
            const isLoss = t.txType === 'PERDA' || t.txType === 'MULTA';
            return (
              <div key={t.id} className="rounded-lg bg-[#111714] border border-[#202B24] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#E6EDE8] truncate">{t.description}</div>
                  <div className="text-xs text-[#8C9B91] truncate">{t.justification}</div>
                  <div className="text-[11px] font-mono text-[#6E7D73] mt-0.5">
                    {new Date(t.createdAt).toLocaleString('pt-BR')} · Saldo: {t.balanceBefore} → {t.balanceAfter} cr
                  </div>
                </div>
                <div className={`text-sm font-mono tabular-nums font-semibold shrink-0 ${isLoss ? 'text-red-400' : 'text-emerald-400'}`}>
                  {isLoss ? '-' : '+'}{t.amount} cr
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function CallAnalyticsApp({ campaign }: Pick<IntelAppProps, 'campaign'>) {
  const calls = campaign.recentCalls;
  const avgDuration =
    calls.length > 0 ? Math.round(calls.reduce((acc, c) => acc + c.durationSeconds, 0) / calls.length) : 0;
  const avgSuspicion =
    calls.length > 0 ? Math.round(calls.reduce((acc, c) => acc + c.suspicion, 0) / calls.length) : 0;

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#0E1310]">
      <div className="flex items-center gap-2 pb-2 border-b border-[#202B24]">
        <BarChart3 className="w-4 h-4 text-emerald-400" />
        <h3 className="text-sm font-semibold">Call Analytics — Estatísticas Reais Registradas</h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3">
          <div className="text-[#8C9B91]">Total Atendimentos</div>
          <div className="text-lg font-mono tabular-nums font-semibold mt-1">{campaign.callsTotal}</div>
        </div>
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3">
          <div className="text-[#8C9B91]">Bem-sucedidos</div>
          <div className="text-lg font-mono tabular-nums font-semibold text-emerald-400 mt-1">
            {campaign.callsSuccess}
          </div>
        </div>
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3">
          <div className="text-[#8C9B91]">Malsucedidos</div>
          <div className="text-lg font-mono tabular-nums font-semibold text-red-400 mt-1">
            {campaign.callsFailed}
          </div>
        </div>
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3">
          <div className="text-[#8C9B91]">Recusadas</div>
          <div className="text-lg font-mono tabular-nums font-semibold text-amber-400 mt-1">
            {campaign.callsRefused}
          </div>
        </div>
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3">
          <div className="text-[#8C9B91]">Deslig. pelo Cliente</div>
          <div className="text-lg font-mono tabular-nums font-semibold text-red-400 mt-1">
            {campaign.callsClientHangup}
          </div>
        </div>
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-3">
          <div className="text-[#8C9B91]">Duração / Desconf. Média</div>
          <div className="text-lg font-mono tabular-nums font-semibold mt-1">
            {avgDuration}s · {avgSuspicion}/100
          </div>
        </div>
      </div>

      {calls.length > 0 && (
        <div className="rounded-lg bg-[#121814] border border-[#202B24] p-4 space-y-2">
          <div className="text-xs font-semibold text-[#E6EDE8]">Desconfiança por Atendimento Encerrado</div>
          <svg viewBox="0 0 360 80" className="w-full h-20">
            {[...calls]
              .slice(0, 10)
              .reverse()
              .map((c, idx) => {
                const h = Math.max(6, Math.round((c.suspicion / 100) * 60));
                return (
                  <rect
                    key={c.id}
                    x={idx * 34 + 10}
                    y={72 - h}
                    width="22"
                    height={h}
                    rx="3"
                    fill={c.suspicion >= 75 ? '#EF4444' : c.suspicion >= 40 ? '#F59E0B' : '#10B981'}
                  />
                );
              })}
          </svg>
        </div>
      )}

      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#A7B5AC]">Contradições e Ocorrências por Ligação</div>
        {calls.length === 0 ? (
          <div className="text-xs text-[#8C9B91] py-6 text-center">Nenhum dado encerrado disponível ainda.</div>
        ) : (
          calls.map((c) => (
            <div key={c.id} className="rounded-lg bg-[#111714] border border-[#202B24] p-3 text-xs space-y-1">
              <div className="flex justify-between font-medium text-[#E6EDE8]">
                <span>{c.character.name} ({c.situation.companyName})</span>
                <span className="font-mono text-amber-400">{c.outcome}</span>
              </div>
              <div className="text-[#8C9B91]">
                Contradições: {c.contradictions.length > 0 ? c.contradictions.join('; ') : 'Nenhuma registrada'}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
