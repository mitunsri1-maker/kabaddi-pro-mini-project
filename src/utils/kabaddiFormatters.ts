import { KabaddiEventType, Match, MatchEvent, StandingRow, Team } from '../types/kabaddi';

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatEventLabel(type: KabaddiEventType): string {
  switch (type) {
    case 'SUCCESSFUL_RAID':
      return 'Successful Raid';
    case 'BONUS_POINT':
      return 'Bonus Point';
    case 'SUCCESSFUL_TACKLE':
      return 'Successful Tackle';
    case 'ALL_OUT':
      return 'All-Out';
    case 'SUPER_RAID':
      return 'Super Raid';
    case 'EMPTY_RAID':
      return 'Empty Raid';
    case 'UNSUCCESSFUL_RAID':
      return 'Unsuccessful Raid';
  }
}

export function isRaidEvent(type: KabaddiEventType): boolean {
  return (
    type === 'SUCCESSFUL_RAID' ||
    type === 'BONUS_POINT' ||
    type === 'SUPER_RAID' ||
    type === 'EMPTY_RAID' ||
    type === 'UNSUCCESSFUL_RAID'
  );
}

export function isTackleEvent(type: KabaddiEventType): boolean {
  return type === 'SUCCESSFUL_TACKLE';
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function computeStandings(teams: Team[], matches: Match[]): StandingRow[] {
  const completedMatches = matches.filter((m) => m.status === 'COMPLETED');

  const rows: StandingRow[] = teams.map((team) => {
    const teamMatches = completedMatches
      .filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id)
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
      .slice(0, 5);

    const form: ('W' | 'L' | 'T')[] = teamMatches.map((m) => {
      const isHome = m.homeTeamId === team.id;
      const own = isHome ? m.homeScore : m.awayScore;
      const opp = isHome ? m.awayScore : m.homeScore;
      if (own > opp) return 'W';
      if (own < opp) return 'L';
      return 'T';
    });

    const scoreDiff = team.scoreFor - team.scoreAgainst;
    const winPct =
      team.matchesPlayed > 0
        ? Math.round((team.wins / team.matchesPlayed) * 100)
        : 0;

    return {
      rank: 0,
      team,
      played: team.matchesPlayed,
      won: team.wins,
      tied: team.ties,
      lost: team.losses,
      points: team.leaguePoints,
      scoreFor: team.scoreFor,
      scoreAgainst: team.scoreAgainst,
      scoreDiff,
      winPct,
      form,
    };
  });

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.scoreDiff !== a.scoreDiff) return b.scoreDiff - a.scoreDiff;
    if (b.won !== a.won) return b.won - a.won;
    return a.team.name.localeCompare(b.team.name);
  });

  return rows.map((row, index) => ({
    ...row,
    rank: index + 1,
  }));
}

export function summarizeMatchEvents(events: MatchEvent[], homeTeamId: string, awayTeamId: string) {
  const initial = () => ({
    raidPoints: 0,
    tacklePoints: 0,
    allOutPoints: 0,
    bonusPoints: 0,
    superRaids: 0,
  });

  const home = initial();
  const away = initial();

  for (const ev of events) {
    const bucket = ev.teamId === homeTeamId ? home : ev.teamId === awayTeamId ? away : null;
    if (!bucket) continue;
    if (ev.eventType === 'SUCCESSFUL_RAID') bucket.raidPoints += ev.points;
    if (ev.eventType === 'SUPER_RAID') {
      bucket.raidPoints += ev.points;
      bucket.superRaids += 1;
    }
    if (ev.eventType === 'BONUS_POINT') {
      bucket.raidPoints += ev.points;
      bucket.bonusPoints += ev.points;
    }
    if (ev.eventType === 'SUCCESSFUL_TACKLE') bucket.tacklePoints += ev.points;
    if (ev.eventType === 'ALL_OUT') bucket.allOutPoints += ev.points;
  }

  return { home, away };
}
