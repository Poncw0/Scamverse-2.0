import { useState } from 'react';
import { Wrench, Play, Plus, Sliders } from 'lucide-react';
import type { CampaignState, Difficulty } from '../types/game';

interface ExternalModeModalProps {
  campaign: CampaignState;
  busy: boolean;
  onAddRule: (label: string, value: string) => Promise<void>;
  onAddCommand: (name: string, description: string, output: string) => Promise<void>;
  onChangeDifficulty: (diff: Difficulty) => Promise<void>;
  onResume: () => Promise<void>;
}

export function ExternalModeModal({
  campaign,
  busy,
  onAddRule,
  onAddCommand,
  onChangeDifficulty,
  onResume,
}: ExternalModeModalProps) {
  const [ruleLabel, setRuleLabel] = useState('');
  const [ruleValue, setRuleValue] = useState('');
  const [cmdName, setCmdName] = useState('');
  const [cmdDesc, setCmdDesc] = useState('');
  const [cmdOut, setCmdOut] = useState('');

  if (campaign.status !== 'EXTERNAL_MODE') return null;

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-xl bg-[#101512] border border-[#2A3830] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2822] pb-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-semibold text-[#E6EDE8]">Modo Externo (/stop)</h2>
              <p className="text-xs text-[#8C9B91]">
                Simulação congelada. Ligações e eventos não avançam até você executar /start.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onResume()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Retomar (/start)
          </button>
        </div>

        {/* Authorized Difficulty Change */}
        <div className="rounded-lg bg-[#0C100D] border border-[#202B24] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E6EDE8]">
            <Sliders className="w-4 h-4 text-amber-400" />
            Ajuste Administrativo de Dificuldade (Autorizado via /stop)
          </div>
          <div className="flex flex-wrap gap-2">
            {(['FÁCIL', 'MÉDIO', 'DIFÍCIL', 'DESAFIO'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                disabled={busy}
                onClick={() => void onChangeDifficulty(d)}
                className={`px-3 py-1.5 rounded text-xs font-mono border cursor-pointer ${
                  campaign.difficulty === d
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
                    : 'bg-[#121814] border-[#243029] text-[#9AA89F] hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Add Rule */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!ruleLabel.trim() || !ruleValue.trim()) return;
            void onAddRule(ruleLabel, ruleValue);
            setRuleLabel('');
            setRuleValue('');
          }}
          className="rounded-lg bg-[#0C100D] border border-[#202B24] p-4 space-y-2.5"
        >
          <div className="text-xs font-semibold text-[#E6EDE8]">Adicionar Regra Interna</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Nome da regra"
              value={ruleLabel}
              onChange={(e) => setRuleLabel(e.target.value)}
              className="rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8]"
            />
            <input
              type="text"
              placeholder="Descrição ou parâmetro"
              value={ruleValue}
              onChange={(e) => setRuleValue(e.target.value)}
              className="rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8]"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !ruleLabel.trim() || !ruleValue.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#161E19] border border-[#2A3830] text-xs text-emerald-300 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            Salvar Regra
          </button>
          {campaign.customRules.length > 0 && (
            <div className="pt-2 space-y-1 text-xs text-[#9AA89F]">
              {campaign.customRules.map((r) => (
                <div key={r.id}>• <strong>{r.label}:</strong> {r.value}</div>
              ))}
            </div>
          )}
        </form>

        {/* Add Custom Command */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!cmdName.trim() || !cmdDesc.trim() || !cmdOut.trim()) return;
            void onAddCommand(cmdName, cmdDesc, cmdOut);
            setCmdName('');
            setCmdDesc('');
            setCmdOut('');
          }}
          className="rounded-lg bg-[#0C100D] border border-[#202B24] p-4 space-y-2.5"
        >
          <div className="text-xs font-semibold text-[#E6EDE8]">Criar Comando Personalizado</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="/meu_comando"
              value={cmdName}
              onChange={(e) => setCmdName(e.target.value)}
              className="rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs font-mono text-[#E6EDE8]"
            />
            <input
              type="text"
              placeholder="Descrição curta"
              value={cmdDesc}
              onChange={(e) => setCmdDesc(e.target.value)}
              className="rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8]"
            />
          </div>
          <input
            type="text"
            placeholder="Texto exibido ao executar o comando..."
            value={cmdOut}
            onChange={(e) => setCmdOut(e.target.value)}
            className="w-full rounded bg-[#090C0A] border border-[#243029] px-3 py-2 text-xs text-[#E6EDE8]"
          />
          <button
            type="submit"
            disabled={busy || !cmdName.trim() || !cmdDesc.trim() || !cmdOut.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#161E19] border border-[#2A3830] text-xs text-emerald-300 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            Registrar Comando
          </button>
        </form>
      </div>
    </div>
  );
}
