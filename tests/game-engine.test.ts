import assert from 'node:assert/strict';
import test from 'node:test';
import { createDatabase } from '../server/db.ts';
import {
  answerIncomingCall,
  closeActiveCallByPlayer,
  confirmTransfer,
  createCampaign,
  generateIncomingCall,
  getCampaignState,
  recordTransaction,
  requestTransfer,
  sendPlayerMessage,
} from '../server/engine.ts';
import { executeCommand } from '../server/commands.ts';

test('SCAMVERSE Engine & Command Suite', async (t) => {
  await t.test('1. Aumento de desconfiança em contradição e pedido suspeito', async () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'MÉDIO', 'Teste');
    // Disable AI so local deterministic engine runs predictably in unit tests
    db.prepare('UPDATE campaigns SET settings_json = ? WHERE id = ?').run(
      JSON.stringify({ soundEnabled: false, aiNarrativeEnabled: false, autoRingNextCall: false, compactPanels: false }),
      camp.id
    );
    generateIncomingCall(db, camp.id);
    const afterAnswer = answerIncomingCall(db, camp.id);
    const initialSusp = afterAnswer.activeCall!.suspicion;

    const res = await sendPlayerMessage(
      db,
      camp.id,
      'Preciso que você instale o AnyViewer e me passe um gift card com a senha agora.'
    );
    const nextSusp = res.state.activeCall ? res.state.activeCall.suspicion : res.state.recentCalls[0].suspicion;
    assert.ok(nextSusp > initialSusp, `Esperava aumento de desconfiança: ${initialSusp} -> ${nextSusp}`);
    db.close();
  });

  await t.test('2. Desligamento automático ao atingir 100 de desconfiança', async () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'FÁCIL', 'Teste');
    db.prepare('UPDATE campaigns SET settings_json = ? WHERE id = ?').run(
      JSON.stringify({ soundEnabled: false, aiNarrativeEnabled: false, autoRingNextCall: false, compactPanels: false }),
      camp.id
    );
    const call = generateIncomingCall(db, camp.id);
    answerIncomingCall(db, camp.id);
    // Set suspicion close to 100
    db.prepare('UPDATE calls SET suspicion = 95 WHERE id = ?').run(call.id);

    const res = await sendPlayerMessage(
      db,
      camp.id,
      'Instale o AnyViewer e pague a taxa urgente no gift card agora.'
    );
    assert.equal(res.state.activeCall, null);
    assert.equal(res.state.recentCalls[0].outcome, 'ENCERRAMENTO_CLIENTE');
    assert.equal(res.state.recentCalls[0].classification, 'ENCERRAMENTO POR INICIATIVA DO CLIENTE');
    assert.equal(res.state.callsClientHangup, 1);
    db.close();
  });

  await t.test('3. Desligamento antecipado antes de 100 em perfil investigador/desconfiado', async () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'DESAFIO', 'Teste');
    db.prepare('UPDATE campaigns SET settings_json = ? WHERE id = ?').run(
      JSON.stringify({ soundEnabled: false, aiNarrativeEnabled: false, autoRingNextCall: false, compactPanels: false }),
      camp.id
    );
    const call = generateIncomingCall(db, camp.id);
    answerIncomingCall(db, camp.id);

    // Force earlyHangupProfile on the generated character record
    const row = db.prepare('SELECT character_json FROM calls WHERE id = ?').get(call.id) as { character_json: string };
    const charObj = JSON.parse(row.character_json);
    charObj.secretInfo.earlyHangupProfile = true;
    charObj.secretInfo.hangupThreshold = 70;
    db.prepare('UPDATE calls SET character_json = ?, suspicion = 65 WHERE id = ?').run(
      JSON.stringify(charObj),
      call.id
    );

    const res = await sendPlayerMessage(
      db,
      camp.id,
      'Passe acesso remoto via AnyViewer e senha imediatamente.'
    );
    assert.equal(res.state.activeCall, null);
    assert.equal(res.state.recentCalls[0].outcome, 'ENCERRAMENTO_CLIENTE');
    assert.ok(res.state.recentCalls[0].suspicion < 100, 'Desligamento deve ocorrer antes de 100');
    db.close();
  });

  await t.test('4. Preservação de histórico e sigilo de informações secretas', async () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'MÉDIO', 'Operador Persistente');
    db.prepare('UPDATE campaigns SET settings_json = ? WHERE id = ?').run(
      JSON.stringify({ soundEnabled: false, aiNarrativeEnabled: false, autoRingNextCall: false, compactPanels: false }),
      camp.id
    );
    generateIncomingCall(db, camp.id);
    answerIncomingCall(db, camp.id);
    await sendPlayerMessage(db, camp.id, 'Boa tarde, vou verificar seu protocolo com atenção.');

    const reloaded = getCampaignState(db, camp.id)!;
    assert.ok(reloaded.activeCall);
    assert.equal(reloaded.activeCall.messages.length >= 3, true);
    assert.equal('secretInfo' in reloaded.activeCall.character, false);
    db.close();
  });

  await t.test('5 e 6. Atualização de saldo e proteção contra duplicação de transações', () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'MÉDIO', 'Economia');

    const first = recordTransaction(db, {
      campaignId: camp.id,
      callId: null,
      idempotencyKey: 'tx_unique_001',
      amount: 250,
      txType: 'GANHO',
      description: 'Bônus de teste',
      justification: 'Teste unitário',
    });
    assert.equal(first.applied, true);
    assert.equal(first.newBalance, 250);

    const duplicate = recordTransaction(db, {
      campaignId: camp.id,
      callId: null,
      idempotencyKey: 'tx_unique_001',
      amount: 250,
      txType: 'GANHO',
      description: 'Bônus de teste duplicado',
      justification: 'Tentativa duplicada',
    });
    assert.equal(duplicate.applied, false);
    assert.equal(duplicate.newBalance, 250);

    const reloaded = getCampaignState(db, camp.id)!;
    assert.equal(reloaded.transactions.length, 1);
    assert.equal(reloaded.balance, 250);
    db.close();
  });

  await t.test('7. Reset exige confirmação explícita SIM', () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'FÁCIL', 'Reset');
    recordTransaction(db, {
      campaignId: camp.id,
      callId: null,
      idempotencyKey: 'tx_before_reset',
      amount: 300,
      txType: 'GANHO',
      description: 'Saldo antes do reset',
      justification: 'Teste',
    });

    const ask = executeCommand(db, camp.id, '/RESET');
    assert.equal(ask.requiresConfirmation, true);
    assert.equal(ask.state.pendingResetConfirm, true);

    const cancel = executeCommand(db, camp.id, 'NÃO');
    assert.equal(cancel.state.pendingResetConfirm, false);
    assert.equal(cancel.state.balance, 300);

    executeCommand(db, camp.id, '/reset');
    const confirm = executeCommand(db, camp.id, 'SIM');
    assert.equal(confirm.state.balance, 0);
    assert.equal(confirm.state.transactions.length, 0);
    db.close();
  });

  await t.test('8. Retomada de campanha preservando ligação pausada e Modo Externo (/stop)', () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'MÉDIO', 'Pausa');
    generateIncomingCall(db, camp.id);
    answerIncomingCall(db, camp.id);

    const stopRes = executeCommand(db, camp.id, '/stop');
    assert.equal(stopRes.state.status, 'EXTERNAL_MODE');
    assert.throws(() => generateIncomingCall(db, camp.id));

    const startRes = executeCommand(db, camp.id, '/START');
    assert.equal(startRes.state.status, 'ACTIVE');
    assert.ok(startRes.state.activeCall);
    db.close();
  });

  await t.test('9. Comandos inválidos e bloqueio de alteração silenciosa de dificuldade', () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'MÉDIO', 'Comandos');
    generateIncomingCall(db, camp.id);

    const invalid = executeCommand(db, camp.id, '/nao_existe_teste');
    assert.equal(invalid.ok, false);

    const diffBlocked = executeCommand(db, camp.id, '/difficulty DESAFIO');
    assert.equal(diffBlocked.ok, false);
    assert.equal(diffBlocked.state.difficulty, 'MÉDIO');
    db.close();
  });

  await t.test('10 e 11. Transferência com confirmação e encerramento bloqueado quando pendente', () => {
    const db = createDatabase(':memory:');
    const camp = createCampaign(db, 'MÉDIO', 'Transfer');
    generateIncomingCall(db, camp.id);
    answerIncomingCall(db, camp.id);

    const pendingState = requestTransfer(db, camp.id, 'Financeiro', 'Estorno de fatura duplicada');
    assert.ok(pendingState.pendingTransfer);
    assert.equal(pendingState.pendingTransfer.sector, 'Financeiro');

    // Closing should fail while transfer confirmation is pending
    assert.throws(() => closeActiveCallByPlayer(db, camp.id));

    const finalized = confirmTransfer(db, camp.id, true);
    assert.equal(finalized.activeCall, null);
    assert.equal(finalized.recentCalls[0].outcome, 'TRANSFERIDA');
    db.close();
  });
});
