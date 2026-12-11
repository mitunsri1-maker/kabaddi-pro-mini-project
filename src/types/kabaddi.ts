/**
 * Domain types for KABADDI PRO
 * Designed with clean relational IDs and normalized structures so a
 * Java + JDBC + MySQL REST backend can replace localStorage seamlessly.
 */

export type PlayerRole = 'Raider' | 'Defender' | 'All-Rounder';

export type MatchStatus = 'SCHEDULED' | 'LIVE' | 'PAUSED' | 'COMPLETED';

export type MatchHalf = 'FIRST_HALF' | 'SECOND_HALF';

export type KabaddiEventType =
  | 'SUCCESSFUL_RAID'
  | 'BONUS_POINT'
  | 'SUCCESSFUL_TACKLE'
  | 'ALL_OUT'
  | 'SUPER_RAID'
  | 'EMPTY_RAID'
  | 'UNSUCCESSFUL_RAID';

export interface Season {
  id: string;
  name: string;
  year: number;
  isCurrent: boolean;
}

export interface Team {
  id: string;
  seasonId: string;
  name: string;
  shortCode: string; // e.g., "BLR", "PAT", "JAI"
  city: string;
  coach: string;
  primaryColor: string;
  secondaryColor: string;
  foundedYear: number;
  homeArena: string;
  /** Manually maintained or synchronized match stats */
  matchesPlayed: number;
  wins: number;
  losses: number;
  ties: number;
  leaguePoints: number;
  scoreFor: number;
  scoreAgainst: number;
}

export interface Player {
  id: string;
  seasonId: string;
  teamId: string;
  name: string;
  jerseyNumber: number;
  position: PlayerRole;
  nationality: string;
  age: number;
  matchesPlayed: number;
  raidPoints: number;
  tacklePoints: number;
  superRaids: number;
  superTackles: number;
  highFives: number;
  superTens: number;
}

export interface Match {
  id: string;
  seasonId: string;
  matchNumber: number;
  homeTeamId: string;
  awayTeamId: string;
  venue: string;
  scheduledAt: string; // ISO string
  status: MatchStatus;
  half: MatchHalf;
  /** Remaining seconds in the current half (default 1200 = 20:00) */
  clockSeconds: number;
  homeScore: number;
  awayScore: number;
  /** Track whether league standings have already been credited upon completion */
  standingsApplied: boolean;
}

export interface MatchEvent {
  id: string;
  seasonId: string;
  matchId: string;
  teamId: string;
  playerId: string | null;
  eventType: KabaddiEventType;
  points: number;
  half: MatchHalf;
  matchClock: string; // e.g., "14:22"
  timestamp: string; // ISO string
  description: string;
}

export interface LeagueNotification {
  id: string;
  title: string;
  message: string;
  category: 'match' | 'registration' | 'standings' | 'system';
  createdAt: string;
  read: boolean;
}

export interface LeagueSettings {
  leagueName: string;
  tagline: string;
  halfDurationSeconds: number;
  pointsForWin: number;
  pointsForTie: number;
  pointsForLossUnderSeven: number;
  defaultSuperRaidPoints: number;
  autoApplyStandingsOnEnd: boolean;
}

export interface LeagueDataset {
  seasons: Season[];
  activeSeasonId: string;
  teams: Team[];
  players: Player[];
  matches: Match[];
  events: MatchEvent[];
  notifications: LeagueNotification[];
  settings: LeagueSettings;
  lastUpdatedAt: string;
}

export interface StandingRow {
  rank: number;
  team: Team;
  played: number;
  won: number;
  tied: number;
  lost: number;
  points: number;
  scoreFor: number;
  scoreAgainst: number;
  scoreDiff: number;
  winPct: number;
  form: ('W' | 'L' | 'T')[];
}

export interface CreateTeamInput {
  name: string;
  shortCode: string;
  city: string;
  coach: string;
  primaryColor: string;
  secondaryColor: string;
  homeArena: string;
  foundedYear: number;
}

export interface CreatePlayerInput {
  teamId: string;
  name: string;
  jerseyNumber: number;
  position: PlayerRole;
  nationality: string;
  age: number;
  matchesPlayed?: number;
  raidPoints?: number;
  tacklePoints?: number;
}

export interface ScheduleMatchInput {
  homeTeamId: string;
  awayTeamId: string;
  venue: string;
  scheduledAt: string;
}
