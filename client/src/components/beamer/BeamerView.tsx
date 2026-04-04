import { useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import { api } from '../../api';
import type { Tournament, Match, GroupStanding } from '../../types';
import { useSocket } from '../../hooks/useSocket';
import { CupIcon } from '../common/CupIcon';
import { GroupTable } from './GroupTable';
import { KnockoutBracket } from './KnockoutBracket';

export function BeamerView() {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [standings, setStandings] = useState<Record<string, GroupStanding[]>>({});
  const confettiFired = useRef(false);

  const loadData = useCallback(async () => {
    try {
      const t = await api.getLatestTournament();
      setTournament(t);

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
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useSocket(loadData);

  // Confetti when tournament is finished
  useEffect(() => {
    if (tournament?.phase === 'finished' && !confettiFired.current) {
      confettiFired.current = true;
      const duration = 5000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.7 },
          colors: ['#f59e0b', '#fbbf24', '#d97706', '#ffffff'],
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.7 },
          colors: ['#f59e0b', '#fbbf24', '#d97706', '#ffffff'],
        });
        if (Date.now() < end) requestAnimationFrame(frame);
      };
      frame();
    }
  }, [tournament?.phase]);

  // Waiting screen
  if (!tournament || tournament.phase === 'setup') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-dark">
        <div className="flex items-center gap-4 mb-6">
          <CupIcon size={64} />
          <h1 className="text-6xl font-bold text-gold-light">Bierpong Turnier</h1>
          <CupIcon size={64} />
        </div>
        <p className="text-2xl text-gold/50 animate-pulse">Turnier wird vorbereitet...</p>
      </div>
    );
  }

  const groups = ['A', 'B', 'C', 'D'];

  return (
    <div className="min-h-screen bg-dark p-8">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-4 mb-2">
          <CupIcon size={48} />
          <h1 className="text-5xl font-bold text-gold-light tracking-tight">
            {tournament.name}
          </h1>
          <CupIcon size={48} />
        </div>
        <div className="text-xl text-gold/40">
          {tournament.phase === 'group' && 'Gruppenphase'}
          {tournament.phase === 'knockout' && 'K.O.-Phase'}
          {tournament.phase === 'finished' && 'Turnier beendet'}
        </div>
      </div>

      {/* Gruppenphase */}
      {tournament.phase === 'group' && (
        <div className="grid grid-cols-2 gap-6 max-w-6xl mx-auto">
          {groups.map(group => (
            <GroupTable
              key={group}
              group={group}
              standings={standings[group] || []}
            />
          ))}
        </div>
      )}

      {/* K.O.-Phase */}
      {(tournament.phase === 'knockout' || tournament.phase === 'finished') && (
        <div className="max-w-7xl mx-auto">
          <KnockoutBracket matches={matches.filter(m => m.phase !== 'group')} />
        </div>
      )}
    </div>
  );
}
