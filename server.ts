import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import type { CampaignSettings, Difficulty } from './src/types/game.ts';
import {
  addCallNote,
  answerIncomingCall,
  closeActiveCallByPlayer,
  confirmTransfer,
  createCampaign,
  generateIncomingCall,
  getCampaignState,
  getLatestCampaignId,
  openProtocol,
  performAppAction,
  refuseIncomingCall,
  requestTransfer,
  resetCampaign,
  sendPlayerMessage,
} from './server/engine.ts';
import { addExternalCommand, addExternalRule, executeCommand } from './server/commands.ts';
import { getDb } from './server/db.ts';

const VALID_DIFFICULTIES = new Set<Difficulty>(['FÁCIL', 'MÉDIO', 'DIFÍCIL', 'DESAFIO']);

async function startServer() {
  const app = express();
  const db = getDb();

  app.use(express.json({ limit: '1mb' }));

  // Load latest campaign or list campaigns
  app.get('/api/campaign/latest', (_req, res) => {
    try {
      const latestId = getLatestCampaignId(db);
      if (!latestId) {
        res.json({ campaign: null });
        return;
      }
      const campaign = getCampaignState(db, latestId);
      res.json({ campaign });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao carregar campanha.' });
    }
  });

  app.get('/api/campaign/:id', (req, res) => {
    try {
      const campaign = getCampaignState(db, req.params.id);
      if (!campaign) {
        res.status(404).json({ error: 'Campanha não encontrada.' });
        return;
      }
      res.json({ campaign });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro interno.' });
    }
  });

  app.post('/api/campaign/new', (req, res) => {
    try {
      const difficulty = String(req.body?.difficulty || '') as Difficulty;
      const operatorName = String(req.body?.operatorName || 'Operador Padrão').trim() || 'Operador Padrão';
      if (!VALID_DIFFICULTIES.has(difficulty)) {
        res.status(400).json({ error: 'Selecione uma dificuldade válida: FÁCIL, MÉDIO, DIFÍCIL ou DESAFIO.' });
        return;
      }
      const campaign = createCampaign(db, difficulty, operatorName.slice(0, 40));
      res.status(201).json({ campaign });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao criar campanha.' });
    }
  });

  app.post('/api/campaign/:id/settings', (req, res) => {
    try {
      const state = getCampaignState(db, req.params.id);
      if (!state) {
        res.status(404).json({ error: 'Campanha não encontrada.' });
        return;
      }
      const nextSettings: CampaignSettings = {
        soundEnabled: typeof req.body?.soundEnabled === 'boolean' ? req.body.soundEnabled : state.settings.soundEnabled,
        aiNarrativeEnabled:
          typeof req.body?.aiNarrativeEnabled === 'boolean'
            ? req.body.aiNarrativeEnabled
            : state.settings.aiNarrativeEnabled,
        autoRingNextCall:
          typeof req.body?.autoRingNextCall === 'boolean'
            ? req.body.autoRingNextCall
            : state.settings.autoRingNextCall,
        compactPanels:
          typeof req.body?.compactPanels === 'boolean' ? req.body.compactPanels : state.settings.compactPanels,
      };
      db.prepare('UPDATE campaigns SET settings_json = ?, updated_at = ? WHERE id = ?').run(
        JSON.stringify(nextSettings),
        new Date().toISOString(),
        req.params.id
      );
      res.json({ campaign: getCampaignState(db, req.params.id) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao salvar configurações.' });
    }
  });

  app.post('/api/campaign/:id/notifications/read', (req, res) => {
    try {
      db.prepare('UPDATE notifications SET is_read = 1 WHERE campaign_id = ?').run(req.params.id);
      res.json({ campaign: getCampaignState(db, req.params.id) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao marcar notificações.' });
    }
  });

  app.post('/api/campaign/:id/call/next', (req, res) => {
    try {
      generateIncomingCall(db, req.params.id);
      res.json({ campaign: getCampaignState(db, req.params.id) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Não foi possível gerar chamada.' });
    }
  });

  app.post('/api/campaign/:id/call/answer', (req, res) => {
    try {
      const campaign = answerIncomingCall(db, req.params.id);
      res.json({ campaign });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao atender chamada.' });
    }
  });

  app.post('/api/campaign/:id/call/refuse', (req, res) => {
    try {
      const campaign = refuseIncomingCall(db, req.params.id);
      res.json({ campaign });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao recusar chamada.' });
    }
  });

  app.post('/api/campaign/:id/call/message', async (req, res) => {
    try {
      const message = String(req.body?.message || '');
      const result = await sendPlayerMessage(db, req.params.id, message);
      res.json({
        campaign: result.state,
        engineSource: result.engineSource,
        apiWarning: result.apiWarning,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao processar fala.' });
    }
  });

  app.post('/api/campaign/:id/call/end', (req, res) => {
    try {
      const requestedOutcome = req.body?.outcome as 'SUCESSO' | 'PARCIAL' | 'FRACASSO' | undefined;
      const campaign = closeActiveCallByPlayer(db, req.params.id, requestedOutcome);
      res.json({ campaign });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao encerrar ligação.' });
    }
  });

  app.post('/api/campaign/:id/call/note', (req, res) => {
    try {
      const campaign = addCallNote(db, req.params.id, String(req.body?.text || ''));
      res.json({ campaign });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao registrar nota.' });
    }
  });

  app.post('/api/campaign/:id/protocol', (req, res) => {
    try {
      const reason = String(req.body?.reason || '');
      const subject = String(req.body?.subject || '');
      const description = String(req.body?.description || '');
      const sector = String(req.body?.sector || 'Atendimento Central');
      openProtocol(db, req.params.id, reason, subject, description, sector);
      res.json({ campaign: getCampaignState(db, req.params.id) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao abrir protocolo.' });
    }
  });

  app.post('/api/campaign/:id/transfer/request', (req, res) => {
    try {
      const campaign = requestTransfer(
        db,
        req.params.id,
        String(req.body?.sector || ''),
        String(req.body?.justification || '')
      );
      res.json({ campaign });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro na solicitação de transferência.' });
    }
  });

  app.post('/api/campaign/:id/transfer/confirm', (req, res) => {
    try {
      const confirm = Boolean(req.body?.confirm);
      const campaign = confirmTransfer(db, req.params.id, confirm);
      res.json({ campaign });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao confirmar transferência.' });
    }
  });

  app.post('/api/campaign/:id/command', (req, res) => {
    try {
      const commandText = String(req.body?.command || '');
      const result = executeCommand(db, req.params.id, commandText);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao executar comando.' });
    }
  });

  app.post('/api/campaign/:id/app-action', (req, res) => {
    try {
      const appId = String(req.body?.appId || '');
      const action = String(req.body?.action || '');
      const payload = (req.body?.payload || {}) as Record<string, unknown>;
      const campaign = performAppAction(db, req.params.id, appId, action, payload);
      res.json({ campaign });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao executar ação no aplicativo.' });
    }
  });

  app.post('/api/campaign/:id/external/rule', (req, res) => {
    try {
      addExternalRule(db, req.params.id, String(req.body?.label || ''), String(req.body?.value || ''));
      res.json({ campaign: getCampaignState(db, req.params.id) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao adicionar regra.' });
    }
  });

  app.post('/api/campaign/:id/external/command', (req, res) => {
    try {
      addExternalCommand(
        db,
        req.params.id,
        String(req.body?.name || ''),
        String(req.body?.description || ''),
        String(req.body?.output || '')
      );
      res.json({ campaign: getCampaignState(db, req.params.id) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao criar comando personalizado.' });
    }
  });

  app.post('/api/campaign/:id/reset', (req, res) => {
    try {
      if (req.body?.confirm !== 'SIM') {
        res.status(400).json({ error: 'Confirmação explícita "SIM" obrigatória para reiniciar.' });
        return;
      }
      const campaign = resetCampaign(db, req.params.id);
      res.json({ campaign });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao reiniciar campanha.' });
    }
  });

  // Vite integration in development; static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SCAMVERSE 2.0 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SCAMVERSE server:', err);
  process.exit(1);
});
