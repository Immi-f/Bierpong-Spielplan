import { useState } from 'react';
import { api } from '../../api';
import type { Tournament, Team } from '../../types';

interface Props {
  tournament: Tournament | null;
  teams: Team[];
  onUpdate: () => void;
}

const DEFAULT_TEAMS = Array.from({ length: 16 }, (_, i) => `Team ${i + 1}`);

export function SetupView({ tournament, teams, onUpdate }: Props) {
  const [tournamentName, setTournamentName] = useState('Bierpong Turnier');
  const [teamNames, setTeamNames] = useState<string[]>(DEFAULT_TEAMS);
  const [loading, setLoading] = useState(false);

  const hasTeams = teams.length === 16;
  const hasGroups = teams.some(t => t.group_name);

  async function handleCreate() {
    setLoading(true);
    try {
      const t = await api.createTournament(tournamentName);
      await api.addTeams(t.id, teamNames);
      onUpdate();
    } finally {
      setLoading(false);
    }
  }

  async function handleShuffle() {
    if (!tournament) return;
    await api.shuffleGroups(tournament.id);
    onUpdate();
  }

  async function handleStart() {
    if (!tournament) return;
    await api.startTournament(tournament.id);
    onUpdate();
  }

  async function handleSwap(team1Id: number, team2Id: number) {
    if (!tournament) return;
    await api.swapTeams(tournament.id, team1Id, team2Id);
    onUpdate();
  }

  // Phase 1: Turnier und Teams erstellen
  if (!tournament || teams.length === 0) {
    return (
      <div className="max-w-2xl mx-auto animate-slide-in">
        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 mb-6">
          <h2 className="text-2xl font-bold text-gold-light mb-4">Neues Turnier</h2>
          <input
            type="text"
            value={tournamentName}
            onChange={e => setTournamentName(e.target.value)}
            className="w-full bg-dark-lighter border border-dark-border rounded-lg px-4 py-3 text-white text-lg mb-6 focus:outline-none focus:border-gold"
            placeholder="Turniername..."
          />

          <h3 className="text-xl font-semibold text-gold mb-4">16 Teams eingeben</h3>
          <div className="grid grid-cols-2 gap-3">
            {teamNames.map((name, i) => (
              <input
                key={i}
                type="text"
                value={name}
                onChange={e => {
                  const next = [...teamNames];
                  next[i] = e.target.value;
                  setTeamNames(next);
                }}
                className="bg-dark-lighter border border-dark-border rounded-lg px-3 py-2 text-white focus:outline-none focus:border-gold"
                placeholder={`Team ${i + 1}`}
              />
            ))}
          </div>

          <button
            onClick={handleCreate}
            disabled={loading || teamNames.some(n => !n.trim())}
            className="mt-6 w-full bg-gold hover:bg-gold-light text-dark font-bold py-3 px-6 rounded-xl text-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Erstelle...' : 'Turnier erstellen'}
          </button>
        </div>
      </div>
    );
  }

  // Phase 2: Gruppen auslosen
  const groups = ['A', 'B', 'C', 'D'];

  return (
    <div className="max-w-4xl mx-auto animate-slide-in">
      <div className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gold-light">Gruppenauslosung</h2>
          <div className="flex gap-3">
            <button
              onClick={handleShuffle}
              className="bg-dark-lighter hover:bg-dark-border text-gold border border-gold/30 font-semibold py-2 px-4 rounded-xl transition-colors"
            >
              Neu auslosen
            </button>
            {hasGroups && (
              <button
                onClick={handleStart}
                className="bg-gold hover:bg-gold-light text-dark font-bold py-2 px-6 rounded-xl transition-colors animate-pulse-gold"
              >
                Turnier starten!
              </button>
            )}
          </div>
        </div>

        {!hasGroups ? (
          <p className="text-gray-400 text-center py-8">
            Klicke auf "Neu auslosen" um die Teams zuf&auml;llig in Gruppen einzuteilen.
          </p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {groups.map(group => {
              const groupTeams = teams.filter(t => t.group_name === group);
              return (
                <div key={group} className="bg-dark-lighter rounded-xl p-4 border border-dark-border">
                  <h3 className="text-xl font-bold text-gold mb-3 text-center">
                    Gruppe {group}
                  </h3>
                  <div className="space-y-2">
                    {groupTeams.map(team => (
                      <div
                        key={team.id}
                        draggable
                        onDragStart={e => e.dataTransfer.setData('teamId', String(team.id))}
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => {
                          e.preventDefault();
                          const draggedId = Number(e.dataTransfer.getData('teamId'));
                          if (draggedId !== team.id) handleSwap(draggedId, team.id);
                        }}
                        className="bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-center cursor-grab hover:border-gold/50 transition-colors"
                      >
                        {team.name}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {hasGroups && (
          <p className="text-gray-500 text-sm text-center mt-4">
            Tipp: Teams per Drag & Drop zwischen Gruppen tauschen
          </p>
        )}
      </div>
    </div>
  );
}
