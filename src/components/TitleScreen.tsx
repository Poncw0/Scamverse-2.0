import { useState } from 'react';
import { Play, RotateCcw, Settings, History, Info, ArrowLeft, Volume2, VolumeX, Cpu } from 'lucide-react';
import type { CampaignSettings, CampaignState, Difficulty } from '../types/game';

interface TitleScreenProps {
  savedCampaign: CampaignState | null;
  loading: boolean;
  onStartNew: (difficulty: Difficulty, operatorName: string) => Promise<void>;
  onContinue: () => void;
  onUpdateSettings: (settings: Partial<CampaignSettings>) => Promise<void>;
}

type ScreenView = 'MAIN' | 'NEW_CAMPAIGN' | 'SETTINGS' | 'HISTORY' | 'ABOUT';

const DIFFICULTIES: Array<{
  id: Difficulty;
  title: string;
  desc: string;
  impact: string;
}> = [
  {
    id: 'FÁCIL',
    title: 'Fácil',
    desc: 'Personagens distraídos, menor resistência narrativa e tolerância maior a deslizes.',
    impact: 'Desconfiança inicial baixa · Investigações raras',
  },
  {
    id: 'MÉDIO',
    title: 'Médio',
    desc: 'Clientes atentos, questionamentos moderados e checagens ocasionais de protocolo.',
    impact: 'Desconfiança equilibrada · Auditorias pontuais',
  },
  {
    id: 'DIFÍCIL',
    title: 'Difícil',
    desc: 'Personagens exigentes e desconfiados que percebem contradições rapidamente.',
    impact: 'Risco de desligamento antecipado · Auditoria ativa',
  },
  {
    id: 'DESAFIO',
    title: 'Desafio',
    desc: 'Investigadores, especialistas em segurança e céticos implacáveis.',
    impact: 'Desconfiança elevada · Desligamento rápido · Alto risco DarkTrace',
  },
];

export function TitleScreen({
  savedCampaign,
  loading,
  onStartNew,
  onContinue,
  onUpdateSettings,
}: TitleScreenProps) {
  const [view, setView] = useState<ScreenView>('MAIN');
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>('MÉDIO');
  const [operatorName, setOperatorName] = useState('Operador Padrão');
  const [imgError, setImgError] = useState(false);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#090C0A] text-[#E6EDE8] flex flex-col justify-between">
      {/* Key-art backdrop with controlled scrim and clean fallback */}
      <div className="absolute inset-0 pointer-events-none">
        {!imgError ? (
          <img
            src="/src/assets/images/scamverse_ops_backdrop_1796735010509.jpg"
            alt="Central de Operações SCAMVERSE"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover opacity-35"
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_70%_30%,#14291E_0%,#090C0A_65%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#090C0A] via-[#090C0A]/85 to-[#090C0A]/55" />
      </div>

      {/* Main Content Container */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 flex items-center px-6 py-10 md:px-12">
        {view === 'MAIN' && (
          <div className="grid w-full grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <img
                    src="/src/assets/images/scamverse_corp_emblem_1796735009611.jpg"
                    alt="Emblema SCAMVERSE"
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-lg border border-[#243029] object-cover shrink-0"
                  />
                  <div className="text-xs font-mono text-emerald-400 tracking-wide">
                    SCAMVERSE · VERSÃO 2.0 · CENTRAL DE OPERAÇÕES
                  </div>
                </div>

                {/* Bespoke SVG Title Lockup */}
                <div className="pt-1">
                  <svg viewBox="0 0 540 72" className="w-full max-w-md h-auto" aria-label="SCAMVERSE">
                    <text
                      x="0"
                      y="54"
                      fill="#E6EDE8"
                      fontFamily="Outfit, sans-serif"
                      fontWeight="700"
                      fontSize="58"
                      letterSpacing="4"
                    >
                      SCAM<tspan fill="#10B981">VERSE</tspan>
                    </text>
                  </svg>
                </div>

                <p className="max-w-xl text-base leading-relaxed text-[#A7B5AC]">
                  Assuma o posto em uma central de atendimento fictícia. Gerencie ligações imprevisíveis,
                  opere doze aplicativos corporativos cenográficos, controle a desconfiança do cliente e
                  construa sua carreira sob vigilância do módulo DarkTrace.
                </p>
              </div>

              {/* 5 Official Menu Options */}
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setView('NEW_CAMPAIGN')}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  Nova campanha
                </button>

                <button
                  type="button"
                  onClick={onContinue}
                  disabled={!savedCampaign || loading}
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg bg-[#121814] hover:bg-[#19221C] border border-[#243029] text-[#E6EDE8] font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-4 h-4 text-emerald-400" />
                  Continuar campanha
                </button>

                <button
                  type="button"
                  onClick={() => setView('SETTINGS')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg bg-[#101512] hover:bg-[#18201B] border border-[#243029] text-[#C5D1C9] text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  Configurações
                </button>

                <button
                  type="button"
                  onClick={() => setView('HISTORY')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg bg-[#101512] hover:bg-[#18201B] border border-[#243029] text-[#C5D1C9] text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <History className="w-4 h-4" />
                  Histórico
                </button>

                <button
                  type="button"
                  onClick={() => setView('ABOUT')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg bg-[#101512] hover:bg-[#18201B] border border-[#243029] text-[#C5D1C9] text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                  Sobre o jogo
                </button>
              </div>
            </div>

            {/* Saved Campaign Preview Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-xl bg-[#101512]/90 border border-[#243029] p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[#1E2822] pb-3">
                  <span className="text-sm font-semibold text-[#E6EDE8]">Registro Salvo no Banco</span>
                  <span className="text-xs font-mono text-[#8C9B91]">SQLite Persistente</span>
                </div>

                {savedCampaign ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-[#8C9B91]">Operador</div>
                        <div className="font-medium text-[#E6EDE8] truncate">{savedCampaign.operatorName}</div>
                      </div>
                      <div>
                        <div className="text-xs text-[#8C9B91]">Cargo Atual</div>
                        <div className="font-medium text-emerald-400 truncate">{savedCampaign.role}</div>
                      </div>
                      <div>
                        <div className="text-xs text-[#8C9B91]">Saldo Fictício</div>
                        <div className="font-mono tabular-nums font-semibold text-[#E6EDE8]">
                          {savedCampaign.balance} cr
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#8C9B91]">Dificuldade</div>
                        <div className="font-mono font-semibold text-amber-400">{savedCampaign.difficulty}</div>
                      </div>
                      <div>
                        <div className="text-xs text-[#8C9B91]">Atendimentos</div>
                        <div className="font-mono tabular-nums text-[#E6EDE8]">
                          {savedCampaign.callsTotal} ({savedCampaign.callsSuccess} êxito)
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#8C9B91]">Reputação</div>
                        <div className="font-mono tabular-nums text-[#E6EDE8]">{savedCampaign.reputation}</div>
                      </div>
                    </div>
                    <div className="text-xs text-[#8C9B91] pt-2 border-t border-[#1E2822]">
                      Estado da campanha: {savedCampaign.status}
                      {savedCampaign.activeCall ? ` · Ligação preservada (${savedCampaign.activeCall.character.name})` : ''}
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-sm text-[#8C9B91]">
                    Nenhuma campanha salva ainda. Selecione "Nova campanha" para iniciar sua jornada na central.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {view === 'NEW_CAMPAIGN' && (
          <div className="w-full max-w-3xl mx-auto rounded-xl bg-[#101512]/95 border border-[#243029] p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[#1E2822] pb-4">
              <div>
                <h2 className="text-xl font-semibold text-[#E6EDE8]">Configurar Nova Campanha</h2>
                <p className="text-sm text-[#8C9B91] mt-1">
                  A dificuldade escolhida permanece fixa durante toda a campanha.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('MAIN')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#243029] text-xs text-[#C5D1C9] hover:bg-[#18201B] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar
              </button>
            </div>

            <div className="space-y-2">
              <label htmlFor="operatorName" className="block text-sm font-medium text-[#C5D1C9]">
                Identificação do Funcionário
              </label>
              <input
                id="operatorName"
                type="text"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                maxLength={40}
                placeholder="Ex: Operador Silva"
                className="w-full rounded-lg bg-[#090C0A] border border-[#243029] px-4 py-2.5 text-sm text-[#E6EDE8] focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-3">
              <div className="text-sm font-medium text-[#C5D1C9]">Escolha a Dificuldade Oficial</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {DIFFICULTIES.map((d) => {
                  const active = selectedDiff === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDiff(d.id)}
                      className={`text-left rounded-lg p-4 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-950/40 border-emerald-500 text-[#E6EDE8]'
                          : 'bg-[#0C100D] border-[#243029] text-[#A7B5AC] hover:border-[#35483D]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-base text-[#E6EDE8]">{d.title}</span>
                        <span className="text-xs font-mono text-emerald-400">{active ? 'Selecionado' : d.id}</span>
                      </div>
                      <p className="text-xs leading-relaxed mt-1.5 text-[#9AA89F]">{d.desc}</p>
                      <p className="text-xs font-mono mt-2 text-[#7B8B81]">{d.impact}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg bg-[#0C100D] border border-[#1E2822] p-4 text-xs text-[#8C9B91] space-y-1">
              <div>Cargo inicial: Funcionário iniciante · Saldo: 0 créditos fictícios · Reputação: 0</div>
              <div>Atendimentos concluídos: 0 · Ganhos: 0 · Perdas: 0</div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setView('MAIN')}
                className="px-4 py-2.5 rounded-lg border border-[#243029] text-sm text-[#C5D1C9] hover:bg-[#18201B] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void onStartNew(selectedDiff, operatorName)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                {loading ? 'Iniciando...' : 'Iniciar Expediente'}
              </button>
            </div>
          </div>
        )}

        {view === 'SETTINGS' && (
          <div className="w-full max-w-2xl mx-auto rounded-xl bg-[#101512]/95 border border-[#243029] p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[#1E2822] pb-4">
              <h2 className="text-xl font-semibold">Configurações</h2>
              <button
                type="button"
                onClick={() => setView('MAIN')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#243029] text-xs text-[#C5D1C9] hover:bg-[#18201B] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar
              </button>
            </div>

            {savedCampaign ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-[#0C100D] border border-[#243029]">
                  <div className="flex items-center gap-3">
                    {savedCampaign.settings.soundEnabled ? (
                      <Volume2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <VolumeX className="w-5 h-5 text-[#8C9B91]" />
                    )}
                    <div>
                      <div className="text-sm font-medium">Efeitos sonoros sintetizados</div>
                      <div className="text-xs text-[#8C9B91]">Toques de chamada, alertas de desconfiança e confirmações</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateSettings({ soundEnabled: !savedCampaign.settings.soundEnabled })
                    }
                    className={`px-4 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                      savedCampaign.settings.soundEnabled
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
                        : 'bg-[#121814] border-[#243029] text-[#8C9B91]'
                    }`}
                  >
                    {savedCampaign.settings.soundEnabled ? 'Ativado' : 'Mudo'}
                  </button>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-[#0C100D] border border-[#243029]">
                  <div className="flex items-center gap-3">
                    <Cpu className="w-5 h-5 text-emerald-400" />
                    <div>
                      <div className="text-sm font-medium">Motor narrativo com IA</div>
                      <div className="text-xs text-[#8C9B91]">Usa inteligência narrativa no servidor com fallback local automático</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateSettings({ aiNarrativeEnabled: !savedCampaign.settings.aiNarrativeEnabled })
                    }
                    className={`px-4 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                      savedCampaign.settings.aiNarrativeEnabled
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
                        : 'bg-[#121814] border-[#243029] text-[#8C9B91]'
                    }`}
                  >
                    {savedCampaign.settings.aiNarrativeEnabled ? 'Ativado' : 'Local apenas'}
                  </button>
                </div>

                <div className="p-4 rounded-lg bg-[#0C100D] border border-[#1E2822] text-xs text-[#8C9B91]">
                  Dificuldade da campanha atual: <span className="font-mono text-amber-400">{savedCampaign.difficulty}</span>.
                  A dificuldade permanece fixa até o início de uma nova campanha ou autorização no Modo Externo (/stop).
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#8C9B91]">
                Inicie uma campanha primeiro para personalizar as preferências salvas no banco de dados.
              </p>
            )}
          </div>
        )}

        {view === 'HISTORY' && (
          <div className="w-full max-w-3xl mx-auto rounded-xl bg-[#101512]/95 border border-[#243029] p-6 md:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-[#1E2822] pb-4">
              <h2 className="text-xl font-semibold">Histórico da Campanha</h2>
              <button
                type="button"
                onClick={() => setView('MAIN')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#243029] text-xs text-[#C5D1C9] hover:bg-[#18201B] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar
              </button>
            </div>
            {savedCampaign && savedCampaign.recentCalls.length > 0 ? (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {savedCampaign.recentCalls.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-lg bg-[#0C100D] border border-[#243029]"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#E6EDE8]">
                        {c.character.name} · {c.situation.companyName}
                      </div>
                      <div className="text-xs text-[#8C9B91]">
                        {c.situation.title} · {c.classification || c.outcome}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
                      <span className="text-amber-400">Desconfiança: {c.suspicion}/100</span>
                      <span className={c.financialDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {c.financialDelta >= 0 ? `+${c.financialDelta}` : c.financialDelta} cr
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#8C9B91]">Nenhum atendimento encerrado registrado até o momento.</p>
            )}
          </div>
        )}

        {view === 'ABOUT' && (
          <div className="w-full max-w-2xl mx-auto rounded-xl bg-[#101512]/95 border border-[#243029] p-6 md:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-[#1E2822] pb-4">
              <h2 className="text-xl font-semibold">Sobre o SCAMVERSE 2.0</h2>
              <button
                type="button"
                onClick={() => setView('MAIN')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#243029] text-xs text-[#C5D1C9] hover:bg-[#18201B] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar
              </button>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-[#A7B5AC]">
              <p>
                <strong className="text-[#E6EDE8]">Regra Fundamental:</strong> O simulador liga. Você atende.
                Você controla exclusivamente seu próprio personagem e escreve livremente suas falas.
              </p>
              <p>
                <strong className="text-[#E6EDE8]">Universo 100% Fictício:</strong> Todos os personagens,
                empresas (Nexora, Vértice, Cromos, Solstice), protocolos, cartões e créditos são cenográficos,
                sem qualquer dado real ou instrução operacional real de fraude.
              </p>
              <p>
                <strong className="text-[#E6EDE8]">12 Aplicativos Integrados:</strong> AnyViewer, Identity,
                Credit Card, Gift Cards, Phone, Bank Access, Browser, Script, DarkTrace, Victim Profile,
                MoneyFlow e Call Analytics — todos persistidos em SQLite no servidor.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Flat single control-hint line */}
      <footer className="relative z-10 border-t border-[#18201B] bg-[#090C0A]/80 px-6 py-3 text-center text-xs font-mono text-[#7B8B81]">
        Enter Iniciar · /comandos Terminal · 12 Aplicativos Integrados · Persistência Automática SQLite
      </footer>
    </div>
  );
}
