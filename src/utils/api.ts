import type { CampaignSettings, CampaignState, CommandResult, Difficulty } from '../types/game';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Erro na requisição (${res.status})`);
  }
  return data;
}

export const api = {
  getLatestCampaign: () => requestJson<{ campaign: CampaignState | null }>('/api/campaign/latest'),
  getCampaign: (id: string) => requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}`),
  createCampaign: (difficulty: Difficulty, operatorName: string) =>
    requestJson<{ campaign: CampaignState }>('/api/campaign/new', {
      method: 'POST',
      body: JSON.stringify({ difficulty, operatorName }),
    }),
  updateSettings: (id: string, settings: Partial<CampaignSettings>) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/settings`, {
      method: 'POST',
      body: JSON.stringify(settings),
    }),
  markNotificationsRead: (id: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/notifications/read`, {
      method: 'POST',
    }),
  nextCall: (id: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/call/next`, { method: 'POST' }),
  answerCall: (id: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/call/answer`, { method: 'POST' }),
  refuseCall: (id: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/call/refuse`, { method: 'POST' }),
  sendMessage: (id: string, message: string) =>
    requestJson<{ campaign: CampaignState; engineSource: 'GEMINI' | 'LOCAL'; apiWarning?: string }>(
      `/api/campaign/${id}/call/message`,
      {
        method: 'POST',
        body: JSON.stringify({ message }),
      }
    ),
  endCall: (id: string, outcome?: 'SUCESSO' | 'PARCIAL' | 'FRACASSO') =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/call/end`, {
      method: 'POST',
      body: JSON.stringify({ outcome }),
    }),
  addNote: (id: string, text: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/call/note`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  openProtocol: (id: string, reason: string, subject: string, description: string, sector?: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/protocol`, {
      method: 'POST',
      body: JSON.stringify({ reason, subject, description, sector }),
    }),
  requestTransfer: (id: string, sector: string, justification: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/transfer/request`, {
      method: 'POST',
      body: JSON.stringify({ sector, justification }),
    }),
  confirmTransfer: (id: string, confirm: boolean) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/transfer/confirm`, {
      method: 'POST',
      body: JSON.stringify({ confirm }),
    }),
  runCommand: (id: string, command: string) =>
    requestJson<CommandResult>(`/api/campaign/${id}/command`, {
      method: 'POST',
      body: JSON.stringify({ command }),
    }),
  appAction: (id: string, appId: string, action: string, payload: Record<string, unknown> = {}) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/app-action`, {
      method: 'POST',
      body: JSON.stringify({ appId, action, payload }),
    }),
  addExternalRule: (id: string, label: string, value: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/external/rule`, {
      method: 'POST',
      body: JSON.stringify({ label, value }),
    }),
  addExternalCommand: (id: string, name: string, description: string, output: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/external/command`, {
      method: 'POST',
      body: JSON.stringify({ name, description, output }),
    }),
  resetCampaign: (id: string) =>
    requestJson<{ campaign: CampaignState }>(`/api/campaign/${id}/reset`, {
      method: 'POST',
      body: JSON.stringify({ confirm: 'SIM' }),
    }),
};
