import type { Match } from '../../types';

interface Props {
  matches: Match[];
}

function MatchCard({ match, large = false }: { match: Match; large?: boolean }) {
  const baseClass = large ? 'text-2xl' : 'text-lg';
  const isCompleted = match.is_completed;
  const isTeam1Winner = match.winner_id === match.team1_id;

  return (
    <div className={`bg-dark-card border ${isCompleted ? 'border-gold/30' : 'border-dark-border'} rounded-xl overflow-hidden transition-all duration-500 ${large ? 'animate-pulse-gold' : ''}`}>
      {/* Team 1 */}
      <div className={`flex items-center justify-between px-4 py-3 ${isCompleted && isTeam1Winner ? 'bg-gold/15 text-gold-light' : ''}`}>
        <span className={`${baseClass} font-bold ${!match.team1_name ? 'text-gray-600 italic' : ''}`}>
          {match.team1_name || 'TBD'}
        </span>
        {isCompleted && (
          <span className={`${baseClass} font-bold ${isTeam1Winner ? 'text-gold' : 'text-gray-600'}`}>
            {match.team1_cups_remaining}
          </span>
        )}
      </div>
      {/* Divider */}
      <div className="border-t border-dark-border/50" />
      {/* Team 2 */}
      <div className={`flex items-center justify-between px-4 py-3 ${isCompleted && !isTeam1Winner ? 'bg-gold/15 text-gold-light' : ''}`}>
        <span className={`${baseClass} font-bold ${!match.team2_name ? 'text-gray-600 italic' : ''}`}>
          {match.team2_name || 'TBD'}
        </span>
        {isCompleted && (
          <span className={`${baseClass} font-bold ${!isTeam1Winner ? 'text-gold' : 'text-gray-600'}`}>
            {match.team2_cups_remaining}
          </span>
        )}
      </div>
    </div>
  );
}

export function KnockoutBracket({ matches }: Props) {
  const quarters = matches.filter(m => m.phase === 'quarter').sort((a, b) => a.match_order - b.match_order);
  const semis = matches.filter(m => m.phase === 'semi').sort((a, b) => a.match_order - b.match_order);
  const thirdPlace = matches.find(m => m.phase === 'third_place');
  const final_ = matches.find(m => m.phase === 'final');

  return (
    <div className="animate-slide-in">
      {/* Main bracket */}
      <div className="grid grid-cols-3 gap-8 items-center mb-8">
        {/* Quarter-finals */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-gold text-center mb-4">Viertelfinale</h3>
          {quarters.map(m => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>

        {/* Semi-finals */}
        <div className="space-y-8">
          <h3 className="text-xl font-bold text-gold text-center mb-4">Halbfinale</h3>
          {semis.map(m => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>

        {/* Final */}
        <div className="space-y-6">
          <div>
            <h3 className="text-2xl font-bold text-gold-light text-center mb-4">Finale</h3>
            {final_ && <MatchCard match={final_} large />}
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-400 text-center mb-3">Platz 3</h3>
            {thirdPlace && <MatchCard match={thirdPlace} />}
          </div>
        </div>
      </div>

      {/* Winner */}
      {final_?.is_completed && (
        <div className="text-center py-8 animate-slide-in">
          <div className="text-6xl mb-4">&#127942;</div>
          <h2 className="text-5xl font-bold text-gold-light mb-2">
            {final_.winner_name}
          </h2>
          <p className="text-2xl text-gold/60">Turniersieger!</p>
        </div>
      )}
    </div>
  );
}
