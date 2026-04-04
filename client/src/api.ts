import type { Tournament, Team, Match, GroupStanding } from './types';

const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || res.statusText);
  }
  return res.json();
}

export const api = {
  // Tournaments
  createTournament: (name: string) =>
    request<Tournament>('/tournaments', { method: 'POST', body: JSON.stringify({ name }) }),

  getLatestTournament: () =>
    request<Tournament>('/tournaments/latest'),

  getTournament: (id: number) =>
    request<Tournament>(`/tournaments/${id}`),

  deleteTournament: (id: number) =>
    request<void>(`/tournaments/${id}`, { method: 'DELETE' }),

  // Teams
  addTeams: (tournamentId: number, names: string[]) =>
    request<Team[]>(`/tournaments/${tournamentId}/teams`, {
      method: 'POST', body: JSON.stringify({ names }),
    }),

  getTeams: (tournamentId: number) =>
    request<Team[]>(`/tournaments/${tournamentId}/teams`),

  updateTeam: (teamId: number, name: string) =>
    request<void>(`/teams/${teamId}`, { method: 'PATCH', body: JSON.stringify({ name }) }),

  // Groups
  shuffleGroups: (tournamentId: number) =>
    request<Team[]>(`/tournaments/${tournamentId}/shuffle`, { method: 'POST' }),

  swapTeams: (tournamentId: number, team1Id: number, team2Id: number) =>
    request<void>(`/tournaments/${tournamentId}/swap`, {
      method: 'POST', body: JSON.stringify({ team1_id: team1Id, team2_id: team2Id }),
    }),

  // Tournament flow
  startTournament: (tournamentId: number) =>
    request<Match[]>(`/tournaments/${tournamentId}/start`, { method: 'POST' }),

  resetTournament: (tournamentId: number) =>
    request<void>(`/tournaments/${tournamentId}/reset`, { method: 'POST' }),

  // Matches
  getMatches: (tournamentId: number, phase?: string) =>
    request<Match[]>(`/tournaments/${tournamentId}/matches${phase ? `?phase=${phase}` : ''}`),

  submitResult: (matchId: number, team1Cups: number, team2Cups: number) =>
    request<Match>(`/matches/${matchId}/result`, {
      method: 'POST',
      body: JSON.stringify({ team1_cups_remaining: team1Cups, team2_cups_remaining: team2Cups }),
    }),

  // Standings
  getStandings: (tournamentId: number) =>
    request<Record<string, GroupStanding[]>>(`/tournaments/${tournamentId}/standings`),
};
