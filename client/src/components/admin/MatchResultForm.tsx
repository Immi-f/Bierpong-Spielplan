import { useState } from 'react';
import type { Match } from '../../types';
import { api } from '../../api';
import { CupIcon } from '../common/CupIcon';

interface Props {
  match: Match;
  onUpdate: () => void;
}

export function MatchResultForm({ match, onUpdate }: Props) {
  const [team1Cups, setTeam1Cups] = useState<number>(0);
  const [team2Cups, setTeam2Cups] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  if (match.is_completed) {
    const isTeam1Winner = match.winner_id === match.team1_id;
    return (
      <div className="bg-dark-card border border-dark-border rounded-xl p-4 animate-slide-in">
        <div className="flex items-center justify-between">
          <div className={`flex-1 text-center ${isTeam1Winner ? 'text-gold-light font-bold' : 'text-gray-400'}`}>
            <div className="text-sm mb-1">{match.team1_name}</div>
            <div className="flex items-center justify-center gap-1">
              <CupIcon size={16} filled={isTeam1Winner} />
              <span className="text-lg">{match.team1_cups_remaining}</span>
            </div>
          </div>
          <div className="px-3 text-gray-600 text-sm">vs</div>
          <div className={`flex-1 text-center ${!isTeam1Winner ? 'text-gold-light font-bold' : 'text-gray-400'}`}>
            <div className="text-sm mb-1">{match.team2_name}</div>
            <div className="flex items-center justify-center gap-1">
              <CupIcon size={16} filled={!isTeam1Winner} />
              <span className="text-lg">{match.team2_cups_remaining}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  async function handleSubmit() {
    if (team1Cups === team2Cups) return;
    setSubmitting(true);
    try {
      await api.submitResult(match.id, team1Cups, team2Cups);
      onUpdate();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-dark-card border border-gold/20 rounded-xl p-4 animate-slide-in">
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 text-center">
          <div className="text-sm font-semibold text-white mb-2">{match.team1_name}</div>
          <input
            type="number"
            min={0}
            max={10}
            value={team1Cups}
            onChange={e => setTeam1Cups(Number(e.target.value))}
            className="w-16 bg-dark-lighter border border-dark-border rounded-lg px-2 py-2 text-center text-white text-xl focus:outline-none focus:border-gold"
          />
          <div className="text-xs text-gray-500 mt-1">Becher</div>
        </div>

        <div className="text-gray-600 font-bold">vs</div>

        <div className="flex-1 text-center">
          <div className="text-sm font-semibold text-white mb-2">{match.team2_name}</div>
          <input
            type="number"
            min={0}
            max={10}
            value={team2Cups}
            onChange={e => setTeam2Cups(Number(e.target.value))}
            className="w-16 bg-dark-lighter border border-dark-border rounded-lg px-2 py-2 text-center text-white text-xl focus:outline-none focus:border-gold"
          />
          <div className="text-xs text-gray-500 mt-1">Becher</div>
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={submitting || team1Cups === team2Cups}
        className="mt-3 w-full bg-gold/20 hover:bg-gold/30 text-gold border border-gold/30 font-semibold py-2 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-sm"
      >
        {team1Cups === team2Cups ? 'Unentschieden nicht erlaubt' : 'Ergebnis eintragen'}
      </button>
    </div>
  );
}
