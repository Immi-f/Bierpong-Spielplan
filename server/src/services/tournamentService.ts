import db from '../db/database';
import { Tournament, Team, Match, GroupStanding, MatchWithTeams } from '../types';

const GROUPS = ['A', 'B', 'C', 'D'];
const CUPS_PER_GAME = 10;

export function createTournament(name: string): Tournament {
  const stmt = db.prepare('INSERT INTO tournaments (name) VALUES (?)');
  const result = stmt.run(name);
  return getTournament(result.lastInsertRowid as number)!;
}

export function getTournament(id: number): Tournament | undefined {
  return db.prepare('SELECT * FROM tournaments WHERE id = ?').get(id) as Tournament | undefined;
}

export function getLatestTournament(): Tournament | undefined {
  return db.prepare('SELECT * FROM tournaments ORDER BY id DESC LIMIT 1').get() as Tournament | undefined;
}

export function addTeams(tournamentId: number, teamNames: string[]): Team[] {
  const stmt = db.prepare('INSERT INTO teams (tournament_id, name) VALUES (?, ?)');
  const insertMany = db.transaction((names: string[]) => {
    for (const name of names) {
      stmt.run(tournamentId, name);
    }
  });
  insertMany(teamNames);
  return getTeams(tournamentId);
}

export function getTeams(tournamentId: number): Team[] {
  return db.prepare('SELECT * FROM teams WHERE tournament_id = ? ORDER BY id').all(tournamentId) as Team[];
}

export function updateTeam(teamId: number, name: string): void {
  db.prepare('UPDATE teams SET name = ? WHERE id = ?').run(name, teamId);
}

export function shuffleAndAssignGroups(tournamentId: number): Team[] {
  const teams = getTeams(tournamentId);
  // Fisher-Yates shuffle
  const shuffled = [...teams];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const stmt = db.prepare('UPDATE teams SET group_name = ? WHERE id = ?');
  const assignGroups = db.transaction(() => {
    shuffled.forEach((team, index) => {
      const groupIndex = Math.floor(index / 4);
      stmt.run(GROUPS[groupIndex], team.id);
    });
  });
  assignGroups();

  return getTeams(tournamentId);
}

export function manualAssignGroup(teamId: number, groupName: string): void {
  db.prepare('UPDATE teams SET group_name = ? WHERE id = ?').run(groupName, teamId);
}

export function swapTeams(team1Id: number, team2Id: number): void {
  const team1 = db.prepare('SELECT * FROM teams WHERE id = ?').get(team1Id) as Team;
  const team2 = db.prepare('SELECT * FROM teams WHERE id = ?').get(team2Id) as Team;
  const swap = db.transaction(() => {
    db.prepare('UPDATE teams SET group_name = ? WHERE id = ?').run(team2.group_name, team1Id);
    db.prepare('UPDATE teams SET group_name = ? WHERE id = ?').run(team1.group_name, team2Id);
  });
  swap();
}

export function generateGroupMatches(tournamentId: number): Match[] {
  // Clear existing group matches
  db.prepare('DELETE FROM matches WHERE tournament_id = ? AND phase = ?').run(tournamentId, 'group');

  const teams = getTeams(tournamentId);
  const stmt = db.prepare(
    'INSERT INTO matches (tournament_id, phase, group_name, match_order, team1_id, team2_id) VALUES (?, ?, ?, ?, ?, ?)'
  );

  let matchOrder = 0;
  const generateForGroup = db.transaction(() => {
    for (const group of GROUPS) {
      const groupTeams = teams.filter(t => t.group_name === group);
      // Round-robin: each team plays every other team
      for (let i = 0; i < groupTeams.length; i++) {
        for (let j = i + 1; j < groupTeams.length; j++) {
          stmt.run(tournamentId, 'group', group, matchOrder++, groupTeams[i].id, groupTeams[j].id);
        }
      }
    }
  });
  generateForGroup();

  // Update tournament phase
  db.prepare('UPDATE tournaments SET phase = ? WHERE id = ?').run('group', tournamentId);

  return getMatches(tournamentId);
}

export function getMatches(tournamentId: number, phase?: string): MatchWithTeams[] {
  let query = `
    SELECT m.*,
      t1.name as team1_name,
      t2.name as team2_name,
      tw.name as winner_name
    FROM matches m
    LEFT JOIN teams t1 ON m.team1_id = t1.id
    LEFT JOIN teams t2 ON m.team2_id = t2.id
    LEFT JOIN teams tw ON m.winner_id = tw.id
    WHERE m.tournament_id = ?
  `;
  const params: any[] = [tournamentId];

  if (phase) {
    query += ' AND m.phase = ?';
    params.push(phase);
  }

  query += ' ORDER BY m.phase, m.group_name, m.match_order';
  return db.prepare(query).all(...params) as MatchWithTeams[];
}

export function submitMatchResult(
  matchId: number,
  team1CupsRemaining: number,
  team2CupsRemaining: number
): MatchWithTeams {
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId) as Match;
  if (!match) throw new Error('Match not found');

  const winnerId = team1CupsRemaining > team2CupsRemaining ? match.team1_id : match.team2_id;

  db.prepare(`
    UPDATE matches
    SET team1_cups_remaining = ?, team2_cups_remaining = ?, winner_id = ?, is_completed = 1
    WHERE id = ?
  `).run(team1CupsRemaining, team2CupsRemaining, winnerId, matchId);

  // Check if all group matches are done
  if (match.phase === 'group') {
    const remaining = db.prepare(
      'SELECT COUNT(*) as count FROM matches WHERE tournament_id = ? AND phase = ? AND is_completed = 0'
    ).get(match.tournament_id, 'group') as { count: number };

    if (remaining.count === 0) {
      generateKnockoutMatches(match.tournament_id);
    }
  }

  // Check if knockout match completed and advance winner
  if (['quarter', 'semi', 'third_place', 'final'].includes(match.phase)) {
    advanceKnockoutWinner(match.tournament_id, matchId);
  }

  return getMatchById(matchId)!;
}

function getMatchById(matchId: number): MatchWithTeams | undefined {
  return db.prepare(`
    SELECT m.*,
      t1.name as team1_name,
      t2.name as team2_name,
      tw.name as winner_name
    FROM matches m
    LEFT JOIN teams t1 ON m.team1_id = t1.id
    LEFT JOIN teams t2 ON m.team2_id = t2.id
    LEFT JOIN teams tw ON m.winner_id = tw.id
    WHERE m.id = ?
  `).get(matchId) as MatchWithTeams | undefined;
}

export function getGroupStandings(tournamentId: number): Record<string, GroupStanding[]> {
  const teams = getTeams(tournamentId);
  const matches = getMatches(tournamentId, 'group');

  const standings: Record<string, GroupStanding[]> = {};

  for (const group of GROUPS) {
    const groupTeams = teams.filter(t => t.group_name === group);
    const groupStandings: GroupStanding[] = groupTeams.map(team => {
      const teamMatches = matches.filter(
        m => (m.team1_id === team.id || m.team2_id === team.id) && m.is_completed
      );

      let wins = 0, losses = 0, cupsRemaining = 0, cupsConceded = 0;

      for (const m of teamMatches) {
        if (m.winner_id === team.id) {
          wins++;
        } else {
          losses++;
        }

        if (m.team1_id === team.id) {
          cupsRemaining += m.team1_cups_remaining || 0;
          cupsConceded += m.team2_cups_remaining || 0;
        } else {
          cupsRemaining += m.team2_cups_remaining || 0;
          cupsConceded += m.team1_cups_remaining || 0;
        }
      }

      return {
        team,
        played: teamMatches.length,
        wins,
        losses,
        cups_remaining: cupsRemaining,
        cups_conceded: cupsConceded,
        cup_diff: cupsRemaining - cupsConceded,
        points: wins * 3,
      };
    });

    // Sort by points, then cup diff
    groupStandings.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.cup_diff - a.cup_diff;
    });

    standings[group] = groupStandings;
  }

  return standings;
}

function generateKnockoutMatches(tournamentId: number): void {
  const standings = getGroupStandings(tournamentId);

  // Quarter-finals: 1A vs 2B, 1B vs 2A, 1C vs 2D, 1D vs 2C
  const qf = [
    { team1: standings['A'][0], team2: standings['B'][1], order: 0 },
    { team1: standings['C'][0], team2: standings['D'][1], order: 1 },
    { team1: standings['B'][0], team2: standings['A'][1], order: 2 },
    { team1: standings['D'][0], team2: standings['C'][1], order: 3 },
  ];

  const stmt = db.prepare(
    'INSERT INTO matches (tournament_id, phase, round, match_order, team1_id, team2_id) VALUES (?, ?, ?, ?, ?, ?)'
  );

  const generate = db.transaction(() => {
    // Quarter-finals
    for (const match of qf) {
      stmt.run(tournamentId, 'quarter', 'QF', match.order, match.team1.team.id, match.team2.team.id);
    }

    // Semi-finals (teams TBD)
    stmt.run(tournamentId, 'semi', 'SF', 0, null, null);
    stmt.run(tournamentId, 'semi', 'SF', 1, null, null);

    // Third place
    stmt.run(tournamentId, 'third_place', '3rd', 0, null, null);

    // Final
    stmt.run(tournamentId, 'final', 'F', 0, null, null);
  });
  generate();

  db.prepare('UPDATE tournaments SET phase = ? WHERE id = ?').run('knockout', tournamentId);
}

function advanceKnockoutWinner(tournamentId: number, completedMatchId: number): void {
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(completedMatchId) as Match;
  if (!match.winner_id) return;

  const loserId = match.team1_id === match.winner_id ? match.team2_id : match.team1_id;

  if (match.phase === 'quarter') {
    // QF0 winner → SF0 team1, QF1 winner → SF0 team2
    // QF2 winner → SF1 team1, QF3 winner → SF1 team2
    const sfOrder = Math.floor(match.match_order / 2);
    const isTeam1 = match.match_order % 2 === 0;
    const field = isTeam1 ? 'team1_id' : 'team2_id';

    db.prepare(`UPDATE matches SET ${field} = ? WHERE tournament_id = ? AND phase = 'semi' AND match_order = ?`)
      .run(match.winner_id, tournamentId, sfOrder);
  }

  if (match.phase === 'semi') {
    // Semi winners → Final
    const field = match.match_order === 0 ? 'team1_id' : 'team2_id';
    db.prepare(`UPDATE matches SET ${field} = ? WHERE tournament_id = ? AND phase = 'final'`)
      .run(match.winner_id, tournamentId);

    // Semi losers → Third place
    const thirdField = match.match_order === 0 ? 'team1_id' : 'team2_id';
    db.prepare(`UPDATE matches SET ${thirdField} = ? WHERE tournament_id = ? AND phase = 'third_place'`)
      .run(loserId, tournamentId);
  }

  if (match.phase === 'final') {
    // Check if third place is also done
    const thirdPlace = db.prepare(
      "SELECT * FROM matches WHERE tournament_id = ? AND phase = 'third_place'"
    ).get(tournamentId) as Match;

    if (thirdPlace?.is_completed) {
      db.prepare('UPDATE tournaments SET phase = ? WHERE id = ?').run('finished', tournamentId);
    }
  }

  if (match.phase === 'third_place') {
    const final = db.prepare(
      "SELECT * FROM matches WHERE tournament_id = ? AND phase = 'final'"
    ).get(tournamentId) as Match;

    if (final?.is_completed) {
      db.prepare('UPDATE tournaments SET phase = ? WHERE id = ?').run('finished', tournamentId);
    }
  }
}

export function resetTournament(tournamentId: number): void {
  const reset = db.transaction(() => {
    db.prepare('DELETE FROM matches WHERE tournament_id = ?').run(tournamentId);
    db.prepare('UPDATE teams SET group_name = NULL WHERE tournament_id = ?').run(tournamentId);
    db.prepare('UPDATE tournaments SET phase = ? WHERE id = ?').run('setup', tournamentId);
  });
  reset();
}

export function deleteTournament(tournamentId: number): void {
  const del = db.transaction(() => {
    db.prepare('DELETE FROM matches WHERE tournament_id = ?').run(tournamentId);
    db.prepare('DELETE FROM teams WHERE tournament_id = ?').run(tournamentId);
    db.prepare('DELETE FROM tournaments WHERE id = ?').run(tournamentId);
  });
  del();
}
