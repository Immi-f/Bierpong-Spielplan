import { useState, useEffect, useCallback } from 'react';
import { api } from '../../api';
import type { Tournament, Team, Match, GroupStanding } from '../../types';
import { useSocket } from '../../hooks/useSocket';
import { Header } from '../common/Header';
import { SetupView } from './SetupView';
import { MatchResultForm } from './MatchResultForm';

export function AdminView() {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [standings, setStandings] = useState<Record<string, GroupStanding[]>>({});

  const loadData = useCallback(async () => {
    try {
      const t = await api.getLatestTournament();
      setTournament(t);
      const teamData = await api.getTeams(t.id);
      setTeams(teamData);

      if (t.phase !== 'setup') {
        const [matchData, standingData] = await Promise.all([
          api.getMatches(t.id),
          api.getStandings(t.id),
        ]);
        setMatches(matchData);
        setStandings(standingData);
      }
    } catch {
      setTournament(null);
      setTeams([]);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useSocket(loadData);

  async function handleReset() {
    if (!tournament) return;
    if (!confirm('Turnier wirklich zur\u00fccksetzen?')) return;
    await api.resetTournament(tournament.id);
    loadData();
  }

  if (!tournament || tournament.phase === 'setup') {
    return (
      <div className="p-4">
        <Header title="Admin" subtitle="Turnier verwalten" />
        <SetupView tournament={tournament} teams={teams} onUpdate={loadData} />
      </div>
    );
  }

  const groupMatches = matches.filter(m => m.phase === 'group');
  const knockoutMatches = matches.filter(m => m.phase !== 'group');
  const groups = ['A', 'B', 'C', 'D'];

  const phaseLabels: Record<string, string> = {
    quarter: 'Viertelfinale',
    semi: 'Halbfinale',
    third_place: 'Spiel um Platz 3',
    final: 'Finale',
  };

  return (
    <div className="p-4">
      <Header title="Admin" subtitle={tournament.name} />

      <div className="max-w-5xl mx-auto">
        <div className="flex justify-end mb-4">
          <button
            onClick={handleReset}
            className="text-red-400 hover:text-red-300 text-sm border border-red-400/30 px-3 py-1 rounded-lg"
          >
            Turnier zur&uuml;cksetzen
          </button>
        </div>

        {/* Gruppenphase */}
        {tournament.phase === 'group' && (
          <>
            <h2 className="text-2xl font-bold text-gold-light mb-4">Gruppenphase</h2>
            {groups.map(group => (
              <div key={group} className="mb-8 animate-slide-in">
                <h3 className="text-xl font-bold text-gold mb-3">Gruppe {group}</h3>

                {/* Tabelle */}
                {standings[group] && (
                  <table className="w-full mb-4 text-sm">
                    <thead>
                      <tr className="text-gray-400 border-b border-dark-border">
                        <th className="text-left py-2 px-2">#</th>
                        <th className="text-left py-2">Team</th>
                        <th className="py-2">Sp</th>
                        <th className="py-2">S</th>
                        <th className="py-2">N</th>
                        <th className="py-2">BD</th>
                        <th className="py-2 text-gold">Pkt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {standings[group].map((s, i) => (
                        <tr key={s.team.id} className={`border-b border-dark-border/50 ${i < 2 ? 'bg-gold/5' : ''}`}>
                          <td className="py-2 px-2 text-gray-500">{i + 1}</td>
                          <td className="py-2 font-semibold">{s.team.name}</td>
                          <td className="py-2 text-center text-gray-400">{s.played}</td>
                          <td className="py-2 text-center text-green-400">{s.wins}</td>
                          <td className="py-2 text-center text-red-400">{s.losses}</td>
                          <td className="py-2 text-center">{s.cup_diff > 0 ? '+' : ''}{s.cup_diff}</td>
                          <td className="py-2 text-center font-bold text-gold">{s.points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {/* Spiele */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {groupMatches
                    .filter(m => m.group_name === group)
                    .map(match => (
                      <MatchResultForm key={match.id} match={match} onUpdate={loadData} />
                    ))}
                </div>
              </div>
            ))}
          </>
        )}

        {/* K.O.-Phase */}
        {(tournament.phase === 'knockout' || tournament.phase === 'finished') && (
          <>
            <h2 className="text-2xl font-bold text-gold-light mb-4">K.O.-Phase</h2>
            {['quarter', 'semi', 'third_place', 'final'].map(phase => {
              const phaseMatches = knockoutMatches.filter(m => m.phase === phase);
              if (phaseMatches.length === 0) return null;
              return (
                <div key={phase} className="mb-8 animate-slide-in">
                  <h3 className="text-xl font-bold text-gold mb-3">{phaseLabels[phase]}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {phaseMatches.map(match => (
                      <MatchResultForm key={match.id} match={match} onUpdate={loadData} />
                    ))}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
