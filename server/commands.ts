import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { CommandResult, CustomCommand, CustomRule, Difficulty } from '../src/types/game.ts';
import {
  addCallNote,
  answerIncomingCall,
  closeActiveCallByPlayer,
  confirmTransfer,
  generateIncomingCall,
  getCampaignState,
  openProtocol,
  refuseIncomingCall,
  requestTransfer,
  resetCampaign,
  VALID_TRANSFER_SECTORS,
} from './engine.ts';

function parseDifficultyToken(token: string): Difficulty | null {
  const norm = token.trim().toUpperCase();
  if (norm === '1' || norm === 'FÁCIL' || norm === 'FACIL') return 'FÁCIL';
  if (norm === '2' || norm === 'MÉDIO' || norm === 'MEDIO') return 'MÉDIO';
  if (norm === '3' || norm === 'DIFÍCIL' || norm === 'DIFICIL') return 'DIFÍCIL';
  if (norm === '4' || norm === 'DESAFIO') return 'DESAFIO';
  return null;
}

export const COMMAND_CATALOG = [
  { cmd: '/start', group: 'Principais', desc: 'Inicia ou retoma a simulação preservando ligações pausadas.' },
  { cmd: '/difficulty <nível>', group: 'Principais', desc: 'Define dificuldade inicial (FÁCIL, MÉDIO, DIFÍCIL, DESAFIO ou 1-4).' },
  { cmd: '/stop', group: 'Principais', desc: 'Ativa o Modo Externo para ajustes administrativos sem avançar ligações.' },
  { cmd: '/status', group: 'Principais', desc: 'Exibe cargo, saldo, ganhos, perdas, reputação, dificuldade e estado.' },
  { cmd: '/perfil', group: 'Principais', desc: 'Exibe informações públicas e descobertas do cliente atual.' },
  { cmd: '/extrato', group: 'Principais', desc: 'Lista movimentações financeiras fictícias registradas.' },
  { cmd: '/próximo', group: 'Principais', desc: 'Inicia próxima ligação quando não houver atendimento ativo.' },
  { cmd: '/reset', group: 'Principais', desc: 'Solicita confirmação (SIM/NÃO) para reiniciar a campanha.' },
  { cmd: '/ferramentas', group: 'Principais', desc: 'Lista e libera acesso aos 12 aplicativos oficiais.' },
  { cmd: '/comandos', group: 'Principais', desc: 'Apresenta o catálogo completo de comandos executáveis.' },
  { cmd: '/consultar_cliente', group: 'Operacionais', desc: 'Consulta ficha administrativa pública do cliente atual.' },
  { cmd: '/consultar_protocolo [num]', group: 'Operacionais', desc: 'Consulta protocolos fictícios registrados.' },
  { cmd: '/consultar_cobranca', group: 'Operacionais', desc: 'Consulta cobranças demonstrativas do cliente atual.' },
  { cmd: '/consultar_assinaturas', group: 'Operacionais', desc: 'Consulta planos e renovação fictícia do cliente atual.' },
  { cmd: '/abrir_protocolo <motivo> | <assunto> | <descrição>', group: 'Operacionais', desc: 'Abre protocolo administrativo fictício.' },
  { cmd: '/transferir <setor> | <justificativa>', group: 'Operacionais', desc: 'Solicita transferência com confirmação do jogador.' },
  { cmd: '/registrar_nota <texto>', group: 'Operacionais', desc: 'Registra nota administrativa no histórico do atendimento.' },
  { cmd: '/encerrar_atendimento', group: 'Operacionais', desc: 'Encerra a ligação atual preservando estatísticas.' },
  { cmd: '/atender', group: 'Adicionais', desc: 'Aceita a chamada recebida.' },
  { cmd: '/recusar', group: 'Adicionais', desc: 'Recusa a chamada recebida.' },
  { cmd: '/historico', group: 'Adicionais', desc: 'Exibe histórico completo de atendimentos.' },
  { cmd: '/investigacoes', group: 'Adicionais', desc: 'Consulta investigações registradas no DarkTrace.' },
  { cmd: '/reputacao', group: 'Adicionais', desc: 'Mostra reputação, advertências e avaliações.' },
  { cmd: '/funcionarios', group: 'Adicionais', desc: 'Lista colegas, supervisores e gerentes da central.' },
  { cmd: '/metas', group: 'Adicionais', desc: 'Mostra metas necessárias para próxima promoção.' },
  { cmd: '/empresa', group: 'Adicionais', desc: 'Informações institucionais da central fictícia.' },
  { cmd: '/ajuda', group: 'Adicionais', desc: 'Instruções rápidas de operação.' },
  { cmd: '/config', group: 'Adicionais', desc: 'Exibe configurações atuais da campanha.' },
  { cmd: '/salvar', group: 'Adicionais', desc: 'Executa salvamento manual confirmado no banco SQLite.' },
  { cmd: '/retomar', group: 'Adicionais', desc: 'Retoma campanha pausada.' },
  { cmd: '/pausar', group: 'Adicionais', desc: 'Pausa a simulação preservando todos os estados.' },
];

export function executeCommand(db: DatabaseSync, campaignId: string, rawInput: string): CommandResult {
  const input = rawInput.trim();
  const state = getCampaignState(db, campaignId);
  if (!state) {
    throw new Error('Campanha não encontrada.');
  }

  // Handle pending reset confirmation
  if (state.pendingResetConfirm) {
    const answer = input.toUpperCase();
    if (answer === 'SIM') {
      const resetState = resetCampaign(db, campaignId);
      return {
        ok: true,
        command: input,
        title: 'SCAMVERSE reiniciado',
        lines: [
          'Confirmação SIM recebida.',
          'Saldo, reputação, históricos e progressão foram reiniciados.',
          'Regras, configurações, ferramentas e estrutura do universo foram preservadas.',
        ],
        state: resetState,
      };
    }
    db.prepare('UPDATE campaigns SET pending_reset_confirm = 0, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      campaignId
    );
    return {
      ok: true,
      command: input,
      title: 'Reset cancelado',
      lines: [
        answer === 'NÃO' || answer === 'NAO'
          ? 'Reinicialização cancelada pelo operador (NÃO).'
          : 'Resposta diferente de SIM recebida. Reinicialização cancelada por segurança.',
      ],
      state: getCampaignState(db, campaignId)!,
    };
  }

  // Handle pending transfer confirmation
  if (state.pendingTransfer) {
    const answer = input.toUpperCase();
    if (answer === 'SIM' || answer === 'CONFIRMAR') {
      const nextState = confirmTransfer(db, campaignId, true);
      return {
        ok: true,
        command: input,
        title: 'Transferência confirmada',
        lines: [`Atendimento encaminhado para o setor ${state.pendingTransfer.sector}.`],
        state: nextState,
      };
    }
    if (answer === 'NÃO' || answer === 'NAO' || answer === 'CANCELAR') {
      const nextState = confirmTransfer(db, campaignId, false);
      return {
        ok: true,
        command: input,
        title: 'Transferência cancelada',
        lines: ['O atendimento continua com você.'],
        state: nextState,
      };
    }
  }

  if (!input.startsWith('/')) {
    return {
      ok: false,
      command: input,
      title: 'Comando inválido',
      lines: ['Comandos devem começar com "/". Digite /comandos para ver a lista completa.'],
      state,
    };
  }

  const spaceIdx = input.indexOf(' ');
  const cmd = (spaceIdx === -1 ? input : input.slice(0, spaceIdx)).toLowerCase();
  const arg = spaceIdx === -1 ? '' : input.slice(spaceIdx + 1).trim();
  const now = new Date().toISOString();

  // Check custom commands created in External Mode
  const matchedCustom = state.customCommands.find((c) => c.name.toLowerCase() === cmd);
  if (matchedCustom) {
    return {
      ok: true,
      command: cmd,
      title: `Comando personalizado: ${matchedCustom.name}`,
      lines: [matchedCustom.description, matchedCustom.output],
      state,
    };
  }

  switch (cmd) {
    case '/start': {
      if (state.status === 'FIRED') {
        return {
          ok: false,
          command: cmd,
          title: 'Campanha encerrada por demissão',
          lines: ['Esta campanha sofreu desligamento. Execute /reset ou inicie nova campanha.'],
          state,
        };
      }
      db.prepare("UPDATE campaigns SET status = 'ACTIVE', updated_at = ? WHERE id = ?").run(now, campaignId);
      const nextState = getCampaignState(db, campaignId)!;
      return {
        ok: true,
        command: cmd,
        title: 'Simulação ativa',
        lines: [
          `Modo operacional retomado na dificuldade ${nextState.difficulty}.`,
          nextState.activeCall
            ? `Ligação preservada: ${nextState.activeCall.character.name} (${nextState.activeCall.status}).`
            : 'Nenhuma ligação pendente. Use /próximo ou o botão no Phone para receber chamada.',
        ],
        state: nextState,
      };
    }

    case '/stop': {
      db.prepare("UPDATE campaigns SET status = 'EXTERNAL_MODE', updated_at = ? WHERE id = ?").run(now, campaignId);
      const nextState = getCampaignState(db, campaignId)!;
      return {
        ok: true,
        command: cmd,
        title: 'Modo Externo ativado (/stop)',
        lines: [
          'Interpretação narrativa pausada. Nenhuma ligação avançará neste modo.',
          'Use comandos administrativos ou o painel de Modo Externo para ajustar regras, criar comandos ou inspecionar registros.',
          'Digite /start quando desejar retomar a simulação.',
        ],
        state: nextState,
      };
    }

    case '/pausar': {
      db.prepare("UPDATE campaigns SET status = 'PAUSED', updated_at = ? WHERE id = ?").run(now, campaignId);
      return {
        ok: true,
        command: cmd,
        title: 'Simulação pausada',
        lines: ['Estado completo preservado. Execute /retomar ou /start para continuar.'],
        state: getCampaignState(db, campaignId)!,
      };
    }

    case '/retomar': {
      if (state.status === 'EXTERNAL_MODE') {
        return {
          ok: false,
          command: cmd,
          title: 'Modo Externo ativo',
          lines: ['Somente /start pode encerrar o Modo Externo e retomar a simulação.'],
          state,
        };
      }
      db.prepare("UPDATE campaigns SET status = 'ACTIVE', updated_at = ? WHERE id = ?").run(now, campaignId);
      return {
        ok: true,
        command: cmd,
        title: 'Campanha retomada',
        lines: ['Simulação retomada exatamente do ponto salvo.'],
        state: getCampaignState(db, campaignId)!,
      };
    }

    case '/difficulty': {
      const parsed = parseDifficultyToken(arg);
      if (!parsed) {
        return {
          ok: false,
          command: cmd,
          title: 'Nível inválido',
          lines: ['Informe: /difficulty FÁCIL | MÉDIO | DIFÍCIL | DESAFIO (ou 1, 2, 3, 4).'],
          state,
        };
      }
      if (state.callsTotal > 0 || state.activeCall) {
        if (state.status !== 'EXTERNAL_MODE') {
          return {
            ok: false,
            command: cmd,
            title: 'Dificuldade bloqueada durante campanha',
            lines: [
              `A dificuldade atual (${state.difficulty}) permanece fixa durante a campanha em andamento.`,
              'Para alterar, inicie uma nova campanha, execute /reset ou entre em Modo Externo (/stop) para autorização administrativa.',
            ],
            state,
          };
        }
      }
      db.prepare('UPDATE campaigns SET difficulty = ?, updated_at = ? WHERE id = ?').run(parsed, now, campaignId);
      return {
        ok: true,
        command: cmd,
        title: `Dificuldade definida: ${parsed}`,
        lines: [
          state.status === 'EXTERNAL_MODE'
            ? `Alteração administrativa autorizada no Modo Externo para ${parsed}.`
            : `Dificuldade configurada para ${parsed}.`,
        ],
        state: getCampaignState(db, campaignId)!,
      };
    }

    case '/status': {
      return {
        ok: true,
        command: cmd,
        title: 'Status do Operador',
        lines: [
          `Cargo: ${state.role}`,
          `Saldo: ${state.balance} créditos fictícios`,
          `Dinheiro obtido: ${state.totalEarned} | Dinheiro perdido: ${state.totalLost}`,
          `Reputação: ${state.reputation} | Advertências: ${state.warnings}`,
          `Atendimentos: ${state.callsTotal} concluídos (${state.callsSuccess} êxito / ${state.callsFailed} falha / ${state.callsRefused} recusadas)`,
          `Situação profissional: ${state.status === 'FIRED' ? 'Demitido' : state.warnings >= 3 ? 'Em observação' : 'Regular'}`,
          `Dificuldade: ${state.difficulty} | Simulação: ${state.status}`,
        ],
        state,
      };
    }

    case '/perfil': {
      if (!state.activeCall) {
        return {
          ok: false,
          command: cmd,
          title: 'Sem atendimento ativo',
          lines: ['Nenhum personagem em atendimento no momento.'],
          state,
        };
      }
      const c = state.activeCall.character;
      const discovered = c.discoveredClues.filter((cl) => cl.discovered).map((cl) => `• ${cl.label}: ${cl.detail}`);
      return {
        ok: true,
        command: cmd,
        title: `Perfil público — ${c.name}`,
        lines: [
          `Nome: ${c.name} (${c.age} anos) | Origem: ${c.originCategory}`,
          `Profissão: ${c.profession} | Empresa: ${c.companyName}`,
          `Motivo do contato: ${c.contactReason}`,
          `Desconfiança atual: ${state.activeCall.suspicion}/100 (${state.activeCall.suspicionBand})`,
          ...(discovered.length > 0 ? ['Informações descobertas:', ...discovered] : ['Nenhuma pista adicional descoberta ainda.']),
        ],
        openApp: 'victim_profile',
        state,
      };
    }

    case '/extrato': {
      if (state.transactions.length === 0) {
        return {
          ok: true,
          command: cmd,
          title: 'Extrato Financeiro',
          lines: ['Nenhuma movimentação financeira registrada até o momento.'],
          openApp: 'moneyflow',
          state,
        };
      }
      const lines = state.transactions.slice(0, 12).map(
        (t) =>
          `[${t.txType}] ${t.txType === 'PERDA' || t.txType === 'MULTA' ? '-' : '+'}${t.amount} cr | ${t.description} | Pós: ${t.balanceAfter} cr`
      );
      return {
        ok: true,
        command: cmd,
        title: `Extrato Financeiro (Saldo: ${state.balance} cr)`,
        lines,
        openApp: 'moneyflow',
        state,
      };
    }

    case '/próximo':
    case '/proximo': {
      if (state.activeCall) {
        return {
          ok: false,
          command: cmd,
          title: 'Atendimento ativo em andamento',
          lines: ['Encerre ou conclua a ligação atual antes de iniciar a próxima.'],
          state,
        };
      }
      const newCall = generateIncomingCall(db, campaignId);
      return {
        ok: true,
        command: cmd,
        title: 'Nova chamada recebida',
        lines: [
          `Chamada de ${newCall.character.name} (${newCall.character.companyName}).`,
          `Assunto: ${newCall.situation.title}.`,
          'Execute /atender ou clique em Atender no módulo Phone.',
        ],
        openApp: 'phone',
        state: getCampaignState(db, campaignId)!,
      };
    }

    case '/atender': {
      const nextState = answerIncomingCall(db, campaignId);
      return {
        ok: true,
        command: cmd,
        title: 'Chamada atendida',
        lines: [`Ligação com ${nextState.activeCall?.character.name} iniciada.`],
        openApp: 'phone',
        state: nextState,
      };
    }

    case '/recusar': {
      const nextState = refuseIncomingCall(db, campaignId);
      return {
        ok: true,
        command: cmd,
        title: 'Chamada recusada',
        lines: ['A chamada foi recusada e registrada no histórico do Phone.'],
        openApp: 'phone',
        state: nextState,
      };
    }

    case '/reset': {
      db.prepare('UPDATE campaigns SET pending_reset_confirm = 1, updated_at = ? WHERE id = ?').run(now, campaignId);
      return {
        ok: true,
        command: cmd,
        title: 'Confirmação de reinicialização',
        lines: ['Tem certeza de que deseja reiniciar completamente o SCAMVERSE? Responda SIM ou NÃO.'],
        requiresConfirmation: true,
        state: getCampaignState(db, campaignId)!,
      };
    }

    case '/ferramentas': {
      return {
        ok: true,
        command: cmd,
        title: 'Inventário Oficial (12 Aplicativos)',
        lines: [
          '1. AnyViewer (Acesso remoto demo) | 2. Identity (Identidades fictícias)',
          '3. Credit Card (Cartões demo) | 4. Gift Cards (Vales demo)',
          '5. Phone (Central telefônica) | 6. Bank Access (Banco demo)',
          '7. Browser (Navegador fictício) | 8. Script (Biblioteca de referência)',
          '9. DarkTrace (Investigação narrativa) | 10. Victim Profile (Dossiê)',
          '11. MoneyFlow (Simulador financeiro) | 12. Call Analytics (Análise)',
        ],
        state,
      };
    }

    case '/comandos': {
      const lines = COMMAND_CATALOG.map((c) => `${c.cmd} [${c.group}] — ${c.desc}`);
      if (state.customCommands.length > 0) {
        lines.push('--- Comandos personalizados ---');
        for (const cc of state.customCommands) {
          lines.push(`${cc.name} [Externo] — ${cc.description}`);
        }
      }
      return {
        ok: true,
        command: cmd,
        title: 'Catálogo Completo de Comandos',
        lines,
        state,
      };
    }

    case '/consultar_cliente': {
      if (!state.activeCall) {
        return { ok: false, command: cmd, title: 'Sem cliente ativo', lines: ['Atenda uma ligação para consultar.'], state };
      }
      const c = state.activeCall.character;
      return {
        ok: true,
        command: cmd,
        title: `Cadastro Administrativo — ${c.name}`,
        lines: [
          `Identificação: ${c.fictionalAccountCode} | Empresa: ${c.companyName}`,
          `Profissão: ${c.profession} | Idade: ${c.age}`,
          `Situação financeira fictícia: ${c.financialSituation}`,
          `Histórico: ${c.history}`,
        ],
        openApp: 'identity',
        state,
      };
    }

    case '/consultar_protocolo': {
      const list = arg
        ? state.protocols.filter((p) => p.protocolNumber.toLowerCase().includes(arg.toLowerCase()))
        : state.protocols;
      if (list.length === 0) {
        const ref = state.activeCall?.character.fictionalProtocolRef;
        return {
          ok: true,
          command: cmd,
          title: 'Consulta de Protocolo',
          lines: ref
            ? [`Protocolo de referência informado pelo cliente: ${ref} (em triagem na ${state.activeCall?.character.companyName}).`]
            : ['Nenhum protocolo registrado correspondente.'],
          state,
        };
      }
      return {
        ok: true,
        command: cmd,
        title: 'Protocolos Registrados',
        lines: list.slice(0, 8).map((p) => `${p.protocolNumber} | ${p.status} | ${p.subject} (${p.characterName})`),
        state,
      };
    }

    case '/consultar_cobranca': {
      if (!state.activeCall) {
        return { ok: false, command: cmd, title: 'Sem atendimento ativo', lines: ['Nenhuma cobrança ativa para consulta.'], state };
      }
      const c = state.activeCall.character;
      return {
        ok: true,
        command: cmd,
        title: 'Cobrança Demonstrativa',
        lines: [
          `Empresa responsável: ${c.companyName}`,
          `Descrição: ${c.fictionalSubscription}`,
          `Valor contestado: ${c.fictionalBillingAmount} créditos fictícios`,
          `Estado: Em análise administrativa · Referência ${c.fictionalProtocolRef}`,
        ],
        openApp: 'bank_access',
        state,
      };
    }

    case '/consultar_assinaturas': {
      if (!state.activeCall) {
        return { ok: false, command: cmd, title: 'Sem atendimento ativo', lines: ['Atenda uma chamada para consultar assinaturas.'], state };
      }
      const c = state.activeCall.character;
      return {
        ok: true,
        command: cmd,
        title: 'Assinaturas Fictícias',
        lines: [
          `Serviço: ${c.fictionalSubscription}`,
          `Plano: Corporativo/Pessoal Padrão | Valor: ${c.fictionalBillingAmount} créditos/ciclo`,
          `Situação: Ativa (sob revisão de fatura) | Renovação: Próximo ciclo de 30 dias`,
        ],
        openApp: 'browser',
        state,
      };
    }

    case '/abrir_protocolo': {
      const parts = arg.split('|').map((s) => s.trim());
      if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) {
        return {
          ok: false,
          command: cmd,
          title: 'Parâmetros obrigatórios',
          lines: ['Uso: /abrir_protocolo <motivo> | <assunto> | <descrição>'],
          state,
        };
      }
      const proto = openProtocol(db, campaignId, parts[0], parts[1], parts[2]);
      return {
        ok: true,
        command: cmd,
        title: `Protocolo ${proto.protocolNumber} criado`,
        lines: [`Motivo: ${proto.reason}`, `Assunto: ${proto.subject}`, `Cliente: ${proto.characterName}`],
        state: getCampaignState(db, campaignId)!,
      };
    }

    case '/transferir': {
      const parts = arg.split('|').map((s) => s.trim());
      if (parts.length < 2) {
        return {
          ok: false,
          command: cmd,
          title: 'Uso de /transferir',
          lines: [
            'Uso: /transferir <setor> | <justificativa>',
            `Setores válidos: ${VALID_TRANSFER_SECTORS.join(', ')}.`,
          ],
          state,
        };
      }
      const nextState = requestTransfer(db, campaignId, parts[0], parts[1]);
      return {
        ok: true,
        command: cmd,
        title: 'Confirmação de transferência necessária',
        lines: [
          `Deseja confirmar a transferência para ${nextState.pendingTransfer?.sector}?`,
          `Justificativa: ${nextState.pendingTransfer?.justification}`,
          'Responda SIM para confirmar ou NÃO para cancelar.',
        ],
        requiresConfirmation: true,
        state: nextState,
      };
    }

    case '/registrar_nota': {
      if (!arg) {
        return { ok: false, command: cmd, title: 'Nota vazia', lines: ['Uso: /registrar_nota <observação>'], state };
      }
      const nextState = addCallNote(db, campaignId, arg);
      return {
        ok: true,
        command: cmd,
        title: 'Nota administrativa registrada',
        lines: [`Observação salva no histórico: "${arg}"`],
        openApp: 'victim_profile',
        state: nextState,
      };
    }

    case '/encerrar_atendimento': {
      const nextState = closeActiveCallByPlayer(db, campaignId);
      return {
        ok: true,
        command: cmd,
        title: 'Atendimento encerrado',
        lines: ['Ligação encerrada, estatísticas atualizadas e histórico preservado.'],
        openApp: 'phone',
        state: nextState,
      };
    }

    case '/historico': {
      const lines =
        state.recentCalls.length === 0
          ? ['Nenhum atendimento encerrado registrado ainda.']
          : state.recentCalls.slice(0, 10).map(
              (c) =>
                `${c.character.name} (${c.situation.companyName}) | ${c.outcome} | Desconfiança: ${c.suspicion}/100 | Saldo: ${c.financialDelta >= 0 ? '+' : ''}${c.financialDelta} cr`
            );
      return {
        ok: true,
        command: cmd,
        title: 'Histórico de Atendimentos',
        lines,
        openApp: 'call_analytics',
        state,
      };
    }

    case '/investigacoes': {
      const lines =
        state.investigations.length === 0
          ? ['Nenhuma investigação registrada no DarkTrace até o momento.']
          : state.investigations.slice(0, 8).map(
              (i) => `${i.investigationCode} [${i.severity}] ${i.status} — ${i.description}`
            );
      return {
        ok: true,
        command: cmd,
        title: 'Investigações — DarkTrace',
        lines,
        openApp: 'darktrace',
        state,
      };
    }

    case '/reputacao': {
      return {
        ok: true,
        command: cmd,
        title: 'Reputação e Avaliações',
        lines: [
          `Reputação atual: ${state.reputation}`,
          `Advertências acumuladas: ${state.warnings}/5`,
          `Cargo: ${state.role}`,
          ...state.staffMembers.map((s) => `${s.name} (${s.role}): ${s.opinion}`),
        ],
        state,
      };
    }

    case '/funcionarios': {
      return {
        ok: true,
        command: cmd,
        title: 'Equipe Interna da Central',
        lines: state.staffMembers.map(
          (s) => `${s.name} — ${s.role} (Relação: ${s.relationship}) | "${s.lastMessage}"`
        ),
        state,
      };
    }

    case '/metas': {
      if (!state.goals.nextRole) {
        return {
          ok: true,
          command: cmd,
          title: 'Carreira no Topo',
          lines: ['Você alcançou o cargo máximo: Gerente da Central SCAMVERSE.'],
          state,
        };
      }
      return {
        ok: true,
        command: cmd,
        title: `Metas para ${state.goals.nextRole}`,
        lines: [
          `Atendimentos bem-sucedidos: ${state.callsSuccess}/${state.goals.requiredSuccessCalls}`,
          `Reputação: ${state.reputation}/${state.goals.requiredReputation}`,
          `Saldo mínimo: ${state.balance}/${state.goals.requiredMinBalance} créditos`,
          `Investigações ativas permitidas: máx ${state.goals.maxActiveInvestigations}`,
        ],
        state,
      };
    }

    case '/empresa': {
      return {
        ok: true,
        command: cmd,
        title: 'Central de Operações SCAMVERSE (Universo Fictício)',
        lines: [
          'Operadora de simulação narrativa de atendimento multiempresas.',
          'Empresas atendidas no simulador: Nexora Serviços, Vértice Telecom, Solstice Energia, Cromos Pagamentos, Aether Cloud, Horizonte Seguros, Lumen Entretenimento e Krypton Logística.',
          'Todos os créditos, documentos, cartões e contas são puramente cenográficos.',
        ],
        openApp: 'script',
        state,
      };
    }

    case '/ajuda': {
      return {
        ok: true,
        command: cmd,
        title: 'Ajuda Rápida',
        lines: [
          '1. Use /próximo ou o botão no Phone para receber uma ligação.',
          '2. Use /atender para iniciar o diálogo e escreva suas falas livremente.',
          '3. Use os 12 apps na barra lateral para consultar dados e abrir protocolos.',
          '4. Monitore a DESCONFIANÇA DO CLIENTE — se chegar a 100, o cliente desliga.',
          '5. Digite /comandos para a lista completa ou /stop para o Modo Externo.',
        ],
        state,
      };
    }

    case '/config': {
      return {
        ok: true,
        command: cmd,
        title: 'Configurações da Campanha',
        lines: [
          `Dificuldade fixa: ${state.difficulty}`,
          `Áudio sintetizado: ${state.settings.soundEnabled ? 'Ativado' : 'Mudo'}`,
          `Motor IA narrativo: ${state.settings.aiNarrativeEnabled ? 'Ativado (com fallback local)' : 'Apenas motor local'}`,
          `Regras personalizadas: ${state.customRules.length} | Comandos personalizados: ${state.customCommands.length}`,
        ],
        state,
      };
    }

    case '/salvar': {
      db.prepare('UPDATE campaigns SET updated_at = ? WHERE id = ?').run(now, campaignId);
      return {
        ok: true,
        command: cmd,
        title: 'Salvamento manual concluído',
        lines: [`Campanha ${state.id.slice(0, 8)} persistida no banco SQLite às ${new Date(now).toLocaleTimeString('pt-BR')}.`],
        state: getCampaignState(db, campaignId)!,
      };
    }

    default:
      return {
        ok: false,
        command: cmd,
        title: 'Comando não reconhecido',
        lines: [`O comando "${cmd}" não existe. Digite /comandos para consultar os comandos disponíveis.`],
        state,
      };
  }
}

export function addExternalRule(
  db: DatabaseSync,
  campaignId: string,
  label: string,
  value: string
): void {
  const state = getCampaignState(db, campaignId);
  if (!state) throw new Error('Campanha não encontrada.');
  if (state.status !== 'EXTERNAL_MODE') throw new Error('Ative o Modo Externo (/stop) para editar regras.');
  const rules: CustomRule[] = [
    ...state.customRules,
    { id: crypto.randomUUID(), label: label.trim(), value: value.trim(), createdAt: new Date().toISOString() },
  ];
  db.prepare('UPDATE campaigns SET custom_rules_json = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(rules),
    new Date().toISOString(),
    campaignId
  );
}

export function addExternalCommand(
  db: DatabaseSync,
  campaignId: string,
  name: string,
  description: string,
  output: string
): void {
  const state = getCampaignState(db, campaignId);
  if (!state) throw new Error('Campanha não encontrada.');
  if (state.status !== 'EXTERNAL_MODE') throw new Error('Ative o Modo Externo (/stop) para criar comandos.');
  const cleanName = name.trim().startsWith('/') ? name.trim().toLowerCase() : `/${name.trim().toLowerCase()}`;
  const commands: CustomCommand[] = [
    ...state.customCommands.filter((c) => c.name.toLowerCase() !== cleanName),
    { name: cleanName, description: description.trim(), output: output.trim(), createdAt: new Date().toISOString() },
  ];
  db.prepare('UPDATE campaigns SET custom_commands_json = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(commands),
    new Date().toISOString(),
    campaignId
  );
}
