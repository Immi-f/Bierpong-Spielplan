export interface Tournament {
  id: number;
  name: string;
  phase: 'setup' | 'group' | 'knockout' | 'finished';
  created_at: string;
}

export interface Team {
  id: number;
  tournament_id: number;
  name: string;
  group_name: string | null;
}

export interface Match {
  id: number;
  tournament_id: number;
  phase: 'group' | 'quarter' | 'semi' | 'third_place' | 'final';
  group_name: string | null;
  round: string | null;
  match_order: number;
  team1_id: number | null;
  team2_id: number | null;
  team1_name: string | null;
  team2_name: string | null;
  team1_cups_remaining: number | null;
  team2_cups_remaining: number | null;
  winner_id: number | null;
  winner_name: string | null;
  is_completed: number;
}

export interface GroupStanding {
  team: Team;
  played: number;
  wins: number;
  losses: number;
  cups_remaining: number;
  cups_conceded: number;
  cup_diff: number;
  points: number;
}
