import { useEffect, useState } from 'react';
import type { CampaignSettings, CampaignState, CommandResult, Difficulty } from './types/game';
import { api } from './utils/api';
import { soundFX } from './utils/sound';
import { TitleScreen } from './components/TitleScreen';
import { DesktopWorkspace } from './components/DesktopWorkspace';

export default function App() {
  const [screen, setScreen] = useState<'TITLE' | 'PLAYING'>('TITLE');
  const [campaign, setCampaign] = useState<CampaignState | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [commandOutputs, setCommandOutputs] = useState<CommandResult[]>([]);

  useEffect(() => {
    let active = true;
    api
      .getLatestCampaign()
      .then((res) => {
        if (!active) return;
        setCampaign(res.campaign);
        if (res.campaign) {
          soundFX.setMuted(!res.campaign.settings.soundEnabled);
        }
      })
      .catch((err) => {
        if (active) setErrorToast(err instanceof Error ? err.message : 'Erro ao carregar campanha.');
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErrorToast(null);
    try {
      await fn();
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : 'Erro na operação.');
    } finally {
      setBusy(false);
    }
  };

  const applyCampaignState = (next: CampaignState) => {
    setCampaign(next);
    soundFX.setMuted(!next.settings.soundEnabled);
  };

  const handleStartNew = async (difficulty: Difficulty, operatorName: string) => {
    await runAction(async () => {
      const res = await api.createCampaign(difficulty, operatorName);
      applyCampaignState(res.campaign);
      setCommandOutputs([]);
      setScreen('PLAYING');
      soundFX.playSuccess();
    });
  };

  const handleContinue = () => {
    if (!campaign) return;
    setScreen('PLAYING');
    soundFX.playAnswer();
  };

  const handleUpdateSettings = async (settings: Partial<CampaignSettings>) => {
    if (!campaign) return;
    await runAction(async () => {
      const res = await api.updateSettings(campaign.id, settings);
      applyCampaignState(res.campaign);
    });
  };

  if (loadingInit) {
    return (
      <div className="min-h-screen bg-[#090C0A] text-[#E6EDE8] flex items-center justify-center font-mono text-sm">
        Inicializando SCAMVERSE Central de Operações...
      </div>
    );
  }

  if (screen === 'TITLE' || !campaign) {
    return (
      <TitleScreen
        savedCampaign={campaign}
        loading={busy}
        onStartNew={handleStartNew}
        onContinue={handleContinue}
        onUpdateSettings={handleUpdateSettings}
      />
    );
  }

  return (
    <DesktopWorkspace
      campaign={campaign}
      busy={busy}
      errorToast={errorToast}
      commandOutputs={commandOutputs}
      onClearError={() => setErrorToast(null)}
      onReturnToTitle={() => setScreen('TITLE')}
      onUpdateSettings={handleUpdateSettings}
      onMarkNotificationsRead={() =>
        runAction(async () => {
          const res = await api.markNotificationsRead(campaign.id);
          applyCampaignState(res.campaign);
        })
      }
      onNextCall={() =>
        runAction(async () => {
          const res = await api.nextCall(campaign.id);
          applyCampaignState(res.campaign);
          soundFX.playRing();
        })
      }
      onAnswer={() =>
        runAction(async () => {
          const res = await api.answerCall(campaign.id);
          applyCampaignState(res.campaign);
          soundFX.playAnswer();
        })
      }
      onRefuse={() =>
        runAction(async () => {
          const res = await api.refuseCall(campaign.id);
          applyCampaignState(res.campaign);
          soundFX.playHangup();
        })
      }
      onSendMessage={(text) =>
        runAction(async () => {
          const prevSusp = campaign.activeCall?.suspicion ?? 0;
          const res = await api.sendMessage(campaign.id, text);
          applyCampaignState(res.campaign);
          if (!res.campaign.activeCall) {
            soundFX.playHangup();
          } else if (res.campaign.activeCall.suspicion > prevSusp + 8) {
            soundFX.playAlert();
          } else {
            soundFX.playMessage();
          }
        })
      }
      onEndCall={(outcome) =>
        runAction(async () => {
          const res = await api.endCall(campaign.id, outcome);
          applyCampaignState(res.campaign);
          const last = res.campaign.recentCalls[0];
          if (last && last.financialDelta > 0) {
            soundFX.playSuccess();
          } else {
            soundFX.playHangup();
          }
        })
      }
      onOpenProtocol={(reason, subject, description, sector) =>
        runAction(async () => {
          const res = await api.openProtocol(campaign.id, reason, subject, description, sector);
          applyCampaignState(res.campaign);
          soundFX.playSuccess();
        })
      }
      onRequestTransfer={(sector, justification) =>
        runAction(async () => {
          const res = await api.requestTransfer(campaign.id, sector, justification);
          applyCampaignState(res.campaign);
        })
      }
      onConfirmTransfer={(confirm) =>
        runAction(async () => {
          const res = await api.confirmTransfer(campaign.id, confirm);
          applyCampaignState(res.campaign);
          soundFX.playSuccess();
        })
      }
      onAddNote={(text) =>
        runAction(async () => {
          const res = await api.addNote(campaign.id, text);
          applyCampaignState(res.campaign);
          soundFX.playMessage();
        })
      }
      onAppAction={(appId, action, payload) =>
        runAction(async () => {
          const res = await api.appAction(campaign.id, appId, action, payload);
          applyCampaignState(res.campaign);
        })
      }
      onExecuteCommand={async (cmd) => {
        setBusy(true);
        setErrorToast(null);
        try {
          const res = await api.runCommand(campaign.id, cmd);
          applyCampaignState(res.state);
          setCommandOutputs((prev) => [res, ...prev.slice(0, 19)]);
          if (!res.ok) soundFX.playAlert();
          else soundFX.playMessage();
          return res;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Erro ao executar comando.';
          setErrorToast(msg);
          throw err;
        } finally {
          setBusy(false);
        }
      }}
      onAddExternalRule={(label, value) =>
        runAction(async () => {
          const res = await api.addExternalRule(campaign.id, label, value);
          applyCampaignState(res.campaign);
        })
      }
      onAddExternalCommand={(name, description, output) =>
        runAction(async () => {
          const res = await api.addExternalCommand(campaign.id, name, description, output);
          applyCampaignState(res.campaign);
        })
      }
    />
  );
}
