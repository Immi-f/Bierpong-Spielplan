import { Router, Request, Response } from 'express';
import * as service from '../services/tournamentService';

const router = Router();

// Create tournament
router.post('/tournaments', (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const tournament = service.createTournament(name);
  res.json(tournament);
});

// Get latest tournament
router.get('/tournaments/latest', (_req: Request, res: Response) => {
  const tournament = service.getLatestTournament();
  if (!tournament) return res.status(404).json({ error: 'No tournament found' });
  res.json(tournament);
});

// Get tournament by id
router.get('/tournaments/:id', (req: Request, res: Response) => {
  const tournament = service.getTournament(Number(req.params.id));
  if (!tournament) return res.status(404).json({ error: 'Tournament not found' });
  res.json(tournament);
});

// Delete tournament
router.delete('/tournaments/:id', (req: Request, res: Response) => {
  service.deleteTournament(Number(req.params.id));
  res.json({ success: true });
});

// Add teams
router.post('/tournaments/:id/teams', (req: Request, res: Response) => {
  const { names } = req.body;
  if (!names || !Array.isArray(names) || names.length !== 16) {
    return res.status(400).json({ error: 'Exactly 16 team names required' });
  }
  const teams = service.addTeams(Number(req.params.id), names);
  res.json(teams);
});

// Get teams
router.get('/tournaments/:id/teams', (req: Request, res: Response) => {
  const teams = service.getTeams(Number(req.params.id));
  res.json(teams);
});

// Update team name
router.patch('/teams/:id', (req: Request, res: Response) => {
  const { name } = req.body;
  service.updateTeam(Number(req.params.id), name);
  res.json({ success: true });
});

// Shuffle groups
router.post('/tournaments/:id/shuffle', (req: Request, res: Response) => {
  const teams = service.shuffleAndAssignGroups(Number(req.params.id));
  res.json(teams);
});

// Manual group assignment
router.patch('/teams/:id/group', (req: Request, res: Response) => {
  const { group_name } = req.body;
  service.manualAssignGroup(Number(req.params.id), group_name);
  res.json({ success: true });
});

// Swap two teams
router.post('/tournaments/:id/swap', (req: Request, res: Response) => {
  const { team1_id, team2_id } = req.body;
  service.swapTeams(team1_id, team2_id);
  res.json({ success: true });
});

// Generate group matches and start tournament
router.post('/tournaments/:id/start', (req: Request, res: Response) => {
  const matches = service.generateGroupMatches(Number(req.params.id));
  res.json(matches);
});

// Get matches
router.get('/tournaments/:id/matches', (req: Request, res: Response) => {
  const phase = req.query.phase as string | undefined;
  const matches = service.getMatches(Number(req.params.id), phase);
  res.json(matches);
});

// Submit match result
router.post('/matches/:id/result', (req: Request, res: Response) => {
  const { team1_cups_remaining, team2_cups_remaining } = req.body;
  if (team1_cups_remaining == null || team2_cups_remaining == null) {
    return res.status(400).json({ error: 'Both cup counts required' });
  }
  const match = service.submitMatchResult(
    Number(req.params.id),
    team1_cups_remaining,
    team2_cups_remaining
  );
  res.json(match);
});

// Get group standings
router.get('/tournaments/:id/standings', (req: Request, res: Response) => {
  const standings = service.getGroupStandings(Number(req.params.id));
  res.json(standings);
});

// Reset tournament
router.post('/tournaments/:id/reset', (req: Request, res: Response) => {
  service.resetTournament(Number(req.params.id));
  res.json({ success: true });
});

export default router;
