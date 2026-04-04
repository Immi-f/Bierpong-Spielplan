import type { GroupStanding } from '../../types';
import { CupIcon } from '../common/CupIcon';

interface Props {
  group: string;
  standings: GroupStanding[];
}

export function GroupTable({ group, standings }: Props) {
  return (
    <div className="bg-dark-card border border-dark-border rounded-2xl p-5 animate-slide-in">
      <h3 className="text-2xl font-bold text-gold-light mb-4 text-center flex items-center justify-center gap-2">
        <CupIcon size={24} />
        Gruppe {group}
        <CupIcon size={24} />
      </h3>
      <table className="w-full text-lg">
        <thead>
          <tr className="text-gray-400 border-b-2 border-gold/20">
            <th className="text-left py-2 px-2 w-8">#</th>
            <th className="text-left py-2">Team</th>
            <th className="py-2 w-12">S</th>
            <th className="py-2 w-12">N</th>
            <th className="py-2 w-14">BD</th>
            <th className="py-2 w-14 text-gold">Pkt</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => (
            <tr
              key={s.team.id}
              className={`border-b border-dark-border/50 transition-all duration-500 ${
                i < 2
                  ? 'bg-gold/10 text-white'
                  : 'text-gray-400'
              }`}
            >
              <td className="py-3 px-2 font-bold text-gold/60">{i + 1}</td>
              <td className="py-3 font-bold text-xl">{s.team.name}</td>
              <td className="py-3 text-center text-green-400 font-semibold">{s.wins}</td>
              <td className="py-3 text-center text-red-400 font-semibold">{s.losses}</td>
              <td className="py-3 text-center font-semibold">
                {s.cup_diff > 0 ? '+' : ''}{s.cup_diff}
              </td>
              <td className="py-3 text-center font-bold text-2xl text-gold">{s.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {standings.length > 0 && (
        <div className="mt-2 text-xs text-gray-600 text-center">
          Top 2 qualifizieren sich
        </div>
      )}
    </div>
  );
}
