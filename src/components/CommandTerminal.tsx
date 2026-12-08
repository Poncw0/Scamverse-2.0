import { useState } from 'react';
import { Terminal, ChevronUp, ChevronDown, Send } from 'lucide-react';
import type { CommandResult } from '../types/game';

interface CommandTerminalProps {
  pendingResetConfirm: boolean;
  pendingTransfer: { sector: string; justification: string } | null;
  busy: boolean;
  historyOutputs: CommandResult[];
  onExecute: (cmd: string) => Promise<void>;
}

const QUICK_COMMANDS = ['/status', '/próximo', '/perfil', '/extrato', '/comandos', '/metas', '/stop', '/start'];

export function CommandTerminal({
  pendingResetConfirm,
  pendingTransfer,
  busy,
  historyOutputs,
  onExecute,
}: CommandTerminalProps) {
  const [input, setInput] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [histIndex, setHistIndex] = useState(-1);

  const submitCommand = async (raw: string) => {
    const clean = raw.trim();
    if (!clean || busy) return;
    setCmdHistory((prev) => [clean, ...prev.slice(0, 29)]);
    setHistIndex(-1);
    setInput('');
    setExpanded(true);
    await onExecute(clean);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
      e.preventDefault();
      const nextIdx = Math.min(cmdHistory.length - 1, histIndex + 1);
      setHistIndex(nextIdx);
      setInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIndex <= 0) {
        setHistIndex(-1);
        setInput('');
      } else {
        const nextIdx = histIndex - 1;
        setHistIndex(nextIdx);
        setInput(cmdHistory[nextIdx]);
      }
    }
  };

  const latest = historyOutputs[0];

  return (
    <div className="border-t border-[#202B24] bg-[#0B0F0C] shrink-0">
      {/* Expandable Terminal Log Drawer */}
      {expanded && (
        <div className="border-b border-[#1E2822] bg-[#090C0A] max-h-56 overflow-y-auto p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#8C9B91]">
            <span className="font-mono">Saída do Interpretador de Comandos</span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="inline-flex items-center gap-1 hover:text-[#E6EDE8] cursor-pointer"
            >
              Recolher
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
          {historyOutputs.length === 0 ? (
            <div className="text-xs font-mono text-[#6E7D73]">
              Nenhum comando executado ainda. Digite /comandos ou /ajuda para iniciar.
            </div>
          ) : (
            historyOutputs.map((res, idx) => (
              <div
                key={`${res.command}-${idx}`}
                className={`rounded border p-2.5 text-xs font-mono space-y-1 ${
                  res.ok
                    ? 'bg-[#0E1410] border-[#202B24] text-[#C5D1C9]'
                    : 'bg-[#191112] border-red-900/40 text-red-300'
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-emerald-400 font-semibold">
                    {res.command} — {res.title}
                  </span>
                </div>
                {res.lines.map((line, i) => (
                  <div key={i} className="leading-relaxed whitespace-pre-wrap">
                    {line}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      )}

      {/* Quick Chips + Input Bar */}
      <div className="px-3 py-2 space-y-2">
        <div className="flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            {QUICK_COMMANDS.map((c) => (
              <button
                key={c}
                type="button"
                disabled={busy}
                onClick={() => void submitCommand(c)}
                className="px-2 py-1 rounded bg-[#131A16] hover:bg-[#1B251F] border border-[#222E26] text-[11px] font-mono text-[#9AA89F] hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {c}
              </button>
            ))}
          </div>
          {historyOutputs.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-[#8C9B91] hover:text-[#E6EDE8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {latest ? `Último: ${latest.command}` : 'Terminal'}
              {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {(pendingResetConfirm || pendingTransfer) && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded bg-amber-950/50 border border-amber-700/50 text-xs text-amber-200">
            <span>
              {pendingResetConfirm
                ? 'Confirmação de reset pendente: responda SIM ou NÃO.'
                : `Confirmação de transferência (${pendingTransfer?.sector}) pendente: responda SIM ou NÃO.`}
            </span>
            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void submitCommand('SIM')}
                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
              >
                SIM
              </button>
              <button
                type="button"
                onClick={() => void submitCommand('NÃO')}
                className="px-2.5 py-1 rounded bg-[#1A221D] border border-[#2C3A31] text-[#C5D1C9] cursor-pointer"
              >
                NÃO
              </button>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitCommand(input);
          }}
          className="flex items-center gap-2"
        >
          <div className="flex items-center gap-2 flex-1 rounded-lg bg-[#090C0A] border border-[#243029] px-3 py-2 focus-within:border-emerald-500">
            <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={input}
              onKeyDown={handleKeyDown}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                pendingResetConfirm || pendingTransfer
                  ? 'Digite SIM ou NÃO...'
                  : 'Digite um comando (ex: /status, /próximo, /consultar_cliente, /comandos)...'
              }
              className="w-full bg-transparent text-xs font-mono text-[#E6EDE8] placeholder:text-[#65756B] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" />
            Executar
          </button>
        </form>
      </div>
    </div>
  );
}
