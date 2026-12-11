import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialSeedDataset } from '../data/seedData';
import { kabaddiRepository } from '../services/kabaddiRepository';
import {
  CreatePlayerInput,
  CreateTeamInput,
  KabaddiEventType,
  LeagueDataset,
  LeagueNotification,
  LeagueSettings,
  Match,
  MatchEvent,
  MatchHalf,
  Player,
  ScheduleMatchInput,
  Season,
  StandingRow,
  Team,
} from '../types/kabaddi';
import { computeStandings, formatClock, formatEventLabel, isRaidEvent, isTackleEvent } from '../utils/kabaddiFormatters';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

export interface RecordEventInput {
  matchId: string;
  teamId: string;
  playerId: string | null;
  eventType: KabaddiEventType;
  customPoints?: number;
  description?: string;
}

interface LeagueContextValue {
  isLoading: boolean;
  dataset: LeagueDataset;
  seasons: Season[];
  activeSeason: Season;
  activeSeasonId: string;
  teams: Team[];
  players: Player[];
  matches: Match[];
  events: MatchEvent[];
  standings: StandingRow[];
  notifications: LeagueNotification[];
  unreadNotificationCount: number;
  toasts: ToastMessage[];
  storageKind: string;

  setActiveSeasonId: (seasonId: string) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  // Team CRUD
  addTeam: (input: CreateTeamInput) => Team;
  updateTeam: (teamId: string, updates: Partial<Team>) => void;
  deleteTeam: (teamId: string) => void;

  // Player CRUD
  addPlayer: (input: CreatePlayerInput) => Player;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;
  deletePlayer: (playerId: string) => void;

  // Match & Live Scoring
  scheduleMatch: (input: ScheduleMatchInput) => Match;
  startMatch: (matchId: string) => void;
  pauseMatch: (matchId: string) => void;
  resumeMatch: (matchId: string) => void;
  switchMatchHalf: (matchId: string, half: MatchHalf) => void;
  adjustMatchClock: (matchId: string, deltaSeconds: number) => void;
  endMatch: (matchId: string) => void;
  recordMatchEvent: (input: RecordEventInput) => void;
  undoLastMatchEvent: (matchId: string) => boolean;

  // Settings & Data management
  updateSettings: (updates: Partial<LeagueSettings>) => void;
  resetToDemoData: () => Promise<void>;
  importDatasetJson: (rawJson: string) => boolean;
}

const LeagueContext = createContext<LeagueContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const LeagueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataset, setDataset] = useState<LeagueDataset>(() => createInitialSeedDataset());
  const [isLoading, setIsLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Initial load from persistence layer
  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await kabaddiRepository.loadDataset();
      if (mounted && saved) {
        setDataset(saved);
      }
      if (mounted) {
        setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Persist changes
  useEffect(() => {
    if (!isLoading) {
      void kabaddiRepository.saveDataset(dataset);
    }
  }, [dataset, isLoading]);

  // Live Match Clock Ticker (ticks every 1 second for LIVE matches)
  useEffect(() => {
    const hasLive = dataset.matches.some((m) => m.status === 'LIVE' && m.clockSeconds > 0);
    if (!hasLive) return;

    const timer = window.setInterval(() => {
      setDataset((prev) => {
        let changed = false;
        const nextMatches = prev.matches.map((m) => {
          if (m.status === 'LIVE' && m.clockSeconds > 0) {
            changed = true;
            const nextClock = m.clockSeconds - 1;
            return {
              ...m,
              clockSeconds: nextClock,
              status: nextClock === 0 ? ('PAUSED' as const) : m.status,
            };
          }
          return m;
        });
        if (!changed) return prev;
        return { ...prev, matches: nextMatches };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [dataset.matches]);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setActiveSeasonId = useCallback(
    (seasonId: string) => {
      setDataset((prev) => ({
        ...prev,
        activeSeasonId: seasonId,
      }));
      const found = dataset.seasons.find((s) => s.id === seasonId);
      if (found) {
        addToast({ title: `Switched to ${found.name}`, variant: 'info' });
      }
    },
    [dataset.seasons, addToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setDataset((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setDataset((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const addTeam = useCallback(
    (input: CreateTeamInput): Team => {
      const newTeam: Team = {
        id: makeId('t'),
        seasonId: dataset.activeSeasonId,
        name: input.name.trim(),
        shortCode: input.shortCode.trim().toUpperCase().slice(0, 4),
        city: input.city.trim(),
        coach: input.coach.trim(),
        primaryColor: input.primaryColor,
        secondaryColor: input.secondaryColor,
        homeArena: input.homeArena.trim(),
        foundedYear: input.foundedYear,
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
        ties: 0,
        leaguePoints: 0,
        scoreFor: 0,
        scoreAgainst: 0,
      };
      const notif: LeagueNotification = {
        id: makeId('n'),
        title: 'New Franchise Registered',
        message: `${newTeam.name} (${newTeam.city}) joined the league.`,
        category: 'registration',
        createdAt: new Date().toISOString(),
        read: false,
      };
      setDataset((prev) => ({
        ...prev,
        teams: [...prev.teams, newTeam],
        notifications: [notif, ...prev.notifications],
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({ title: 'Team created', description: `${newTeam.name} added to league.`, variant: 'success' });
      return newTeam;
    },
    [dataset.activeSeasonId, addToast]
  );

  const updateTeam = useCallback(
    (teamId: string, updates: Partial<Team>) => {
      setDataset((prev) => ({
        ...prev,
        teams: prev.teams.map((t) => (t.id === teamId ? { ...t, ...updates } : t)),
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({ title: 'Team updated', variant: 'success' });
    },
    [addToast]
  );

  const deleteTeam = useCallback(
    (teamId: string) => {
      const target = dataset.teams.find((t) => t.id === teamId);
      setDataset((prev) => ({
        ...prev,
        teams: prev.teams.filter((t) => t.id !== teamId),
        players: prev.players.filter((p) => p.teamId !== teamId),
        matches: prev.matches.filter((m) => m.homeTeamId !== teamId && m.awayTeamId !== teamId),
        events: prev.events.filter((e) => e.teamId !== teamId),
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({
        title: 'Team removed',
        description: target ? `${target.name} and its roster were deleted.` : undefined,
        variant: 'warning',
      });
    },
    [dataset.teams, addToast]
  );

  const addPlayer = useCallback(
    (input: CreatePlayerInput): Player => {
      const newPlayer: Player = {
        id: makeId('p'),
        seasonId: dataset.activeSeasonId,
        teamId: input.teamId,
        name: input.name.trim(),
        jerseyNumber: input.jerseyNumber,
        position: input.position,
        nationality: input.nationality.trim() || 'India',
        age: input.age || 24,
        matchesPlayed: input.matchesPlayed ?? 0,
        raidPoints: input.raidPoints ?? 0,
        tacklePoints: input.tacklePoints ?? 0,
        superRaids: 0,
        superTackles: 0,
        highFives: 0,
        superTens: 0,
      };
      const teamName = dataset.teams.find((t) => t.id === input.teamId)?.name ?? 'Squad';
      const notif: LeagueNotification = {
        id: makeId('n'),
        title: 'Player Registered',
        message: `#${newPlayer.jerseyNumber} ${newPlayer.name} (${newPlayer.position}) signed with ${teamName}.`,
        category: 'registration',
        createdAt: new Date().toISOString(),
        read: false,
      };
      setDataset((prev) => ({
        ...prev,
        players: [...prev.players, newPlayer],
        notifications: [notif, ...prev.notifications],
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({ title: 'Player registered', description: `${newPlayer.name} added to ${teamName}.`, variant: 'success' });
      return newPlayer;
    },
    [dataset.activeSeasonId, dataset.teams, addToast]
  );

  const updatePlayer = useCallback(
    (playerId: string, updates: Partial<Player>) => {
      setDataset((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === playerId ? { ...p, ...updates } : p)),
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({ title: 'Player profile updated', variant: 'success' });
    },
    [addToast]
  );

  const deletePlayer = useCallback(
    (playerId: string) => {
      const target = dataset.players.find((p) => p.id === playerId);
      setDataset((prev) => ({
        ...prev,
        players: prev.players.filter((p) => p.id !== playerId),
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({
        title: 'Player removed',
        description: target ? `${target.name} removed from roster.` : undefined,
        variant: 'warning',
      });
    },
    [dataset.players, addToast]
  );

  const scheduleMatch = useCallback(
    (input: ScheduleMatchInput): Match => {
      const seasonMatches = dataset.matches.filter((m) => m.seasonId === dataset.activeSeasonId);
      const maxNo = seasonMatches.reduce((max, m) => Math.max(max, m.matchNumber), 0);
      const newMatch: Match = {
        id: makeId('m'),
        seasonId: dataset.activeSeasonId,
        matchNumber: maxNo + 1,
        homeTeamId: input.homeTeamId,
        awayTeamId: input.awayTeamId,
        venue: input.venue.trim(),
        scheduledAt: input.scheduledAt,
        status: 'SCHEDULED',
        half: 'FIRST_HALF',
        clockSeconds: dataset.settings.halfDurationSeconds,
        homeScore: 0,
        awayScore: 0,
        standingsApplied: false,
      };
      const home = dataset.teams.find((t) => t.id === input.homeTeamId)?.shortCode ?? 'HOME';
      const away = dataset.teams.find((t) => t.id === input.awayTeamId)?.shortCode ?? 'AWAY';
      setDataset((prev) => ({
        ...prev,
        matches: [newMatch, ...prev.matches],
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({
        title: `Match #${newMatch.matchNumber} Scheduled`,
        description: `${home} vs ${away}`,
        variant: 'success',
      });
      return newMatch;
    },
    [dataset.activeSeasonId, dataset.matches, dataset.settings.halfDurationSeconds, dataset.teams, addToast]
  );

  const startMatch = useCallback(
    (matchId: string) => {
      setDataset((prev) => ({
        ...prev,
        matches: prev.matches.map((m) =>
          m.id === matchId
            ? {
                ...m,
                status: 'LIVE',
                clockSeconds: m.clockSeconds > 0 ? m.clockSeconds : prev.settings.halfDurationSeconds,
              }
            : m
        ),
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({ title: 'Match is now LIVE', variant: 'success' });
    },
    [addToast]
  );

  const pauseMatch = useCallback(
    (matchId: string) => {
      setDataset((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => (m.id === matchId ? { ...m, status: 'PAUSED' } : m)),
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({ title: 'Match clock paused', variant: 'info' });
    },
    [addToast]
  );

  const resumeMatch = useCallback(
    (matchId: string) => {
      setDataset((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => (m.id === matchId ? { ...m, status: 'LIVE' } : m)),
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({ title: 'Match resumed', variant: 'success' });
    },
    [addToast]
  );

  const switchMatchHalf = useCallback(
    (matchId: string, half: MatchHalf) => {
      setDataset((prev) => ({
        ...prev,
        matches: prev.matches.map((m) =>
          m.id === matchId
            ? {
                ...m,
                half,
                clockSeconds: prev.settings.halfDurationSeconds,
                status: m.status === 'LIVE' ? 'PAUSED' : m.status,
              }
            : m
        ),
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({
        title: half === 'SECOND_HALF' ? 'Second Half Ready' : 'Reset to First Half',
        description: 'Clock reset to 20:00. Press Resume to start timer.',
        variant: 'info',
      });
    },
    [addToast]
  );

  const adjustMatchClock = useCallback((matchId: string, deltaSeconds: number) => {
    setDataset((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        const clamped = Math.max(0, Math.min(prev.settings.halfDurationSeconds, m.clockSeconds + deltaSeconds));
        return { ...m, clockSeconds: clamped };
      }),
    }));
  }, []);

  const endMatch = useCallback(
    (matchId: string) => {
      setDataset((prev) => {
        const match = prev.matches.find((m) => m.id === matchId);
        if (!match) return prev;

        let nextTeams = prev.teams;
        let nextPlayers = prev.players;
        const shouldApply = prev.settings.autoApplyStandingsOnEnd && !match.standingsApplied;

        if (shouldApply) {
          const homeWon = match.homeScore > match.awayScore;
          const awayWon = match.awayScore > match.homeScore;
          const isTie = match.homeScore === match.awayScore;
          const margin = Math.abs(match.homeScore - match.awayScore);

          const homePts = homeWon
            ? prev.settings.pointsForWin
            : isTie
            ? prev.settings.pointsForTie
            : margin <= 7
            ? prev.settings.pointsForLossUnderSeven
            : 0;

          const awayPts = awayWon
            ? prev.settings.pointsForWin
            : isTie
            ? prev.settings.pointsForTie
            : margin <= 7
            ? prev.settings.pointsForLossUnderSeven
            : 0;

          nextTeams = prev.teams.map((t) => {
            if (t.id === match.homeTeamId) {
              return {
                ...t,
                matchesPlayed: t.matchesPlayed + 1,
                wins: t.wins + (homeWon ? 1 : 0),
                losses: t.losses + (awayWon ? 1 : 0),
                ties: t.ties + (isTie ? 1 : 0),
                leaguePoints: t.leaguePoints + homePts,
                scoreFor: t.scoreFor + match.homeScore,
                scoreAgainst: t.scoreAgainst + match.awayScore,
              };
            }
            if (t.id === match.awayTeamId) {
              return {
                ...t,
                matchesPlayed: t.matchesPlayed + 1,
                wins: t.wins + (awayWon ? 1 : 0),
                losses: t.losses + (homeWon ? 1 : 0),
                ties: t.ties + (isTie ? 1 : 0),
                leaguePoints: t.leaguePoints + awayPts,
                scoreFor: t.scoreFor + match.awayScore,
                scoreAgainst: t.scoreAgainst + match.homeScore,
              };
            }
            return t;
          });

          nextPlayers = prev.players.map((p) =>
            p.teamId === match.homeTeamId || p.teamId === match.awayTeamId
              ? { ...p, matchesPlayed: p.matchesPlayed + 1 }
              : p
          );
        }

        const homeTeam = prev.teams.find((t) => t.id === match.homeTeamId);
        const awayTeam = prev.teams.find((t) => t.id === match.awayTeamId);
        const notif: LeagueNotification = {
          id: makeId('n'),
          title: `Match #${match.matchNumber} Final`,
          message: `${homeTeam?.name ?? 'Home'} ${match.homeScore} – ${match.awayScore} ${awayTeam?.name ?? 'Away'}. Standings updated.`,
          category: 'match',
          createdAt: new Date().toISOString(),
          read: false,
        };

        return {
          ...prev,
          teams: nextTeams,
          players: nextPlayers,
          matches: prev.matches.map((m) =>
            m.id === matchId
              ? { ...m, status: 'COMPLETED', clockSeconds: 0, standingsApplied: shouldApply || m.standingsApplied }
              : m
          ),
          notifications: [notif, ...prev.notifications],
          lastUpdatedAt: new Date().toISOString(),
        };
      });
      addToast({
        title: 'Match Completed',
        description: 'Final score recorded and league standings updated.',
        variant: 'success',
      });
    },
    [addToast]
  );

  const recordMatchEvent = useCallback(
    (input: RecordEventInput) => {
      setDataset((prev) => {
        const match = prev.matches.find((m) => m.id === input.matchId);
        if (!match) return prev;

        const pointsMap: Record<KabaddiEventType, number> = {
          SUCCESSFUL_RAID: 1,
          BONUS_POINT: 1,
          SUCCESSFUL_TACKLE: 1,
          ALL_OUT: 2,
          SUPER_RAID: input.customPoints ?? prev.settings.defaultSuperRaidPoints,
          EMPTY_RAID: 0,
          UNSUCCESSFUL_RAID: 0,
        };

        const pts = Math.max(0, pointsMap[input.eventType]);
        const team = prev.teams.find((t) => t.id === input.teamId);
        const player = input.playerId ? prev.players.find((p) => p.id === input.playerId) : null;

        const defaultDesc = player
          ? `${player.name} (${team?.shortCode ?? ''}) — ${formatEventLabel(input.eventType)}${pts > 0 ? ` (+${pts})` : ''}.`
          : `${team?.name ?? 'Team'} — ${formatEventLabel(input.eventType)}${pts > 0 ? ` (+${pts})` : ''}.`;

        const newEvent: MatchEvent = {
          id: makeId('ev'),
          seasonId: match.seasonId,
          matchId: match.id,
          teamId: input.teamId,
          playerId: input.playerId,
          eventType: input.eventType,
          points: pts,
          half: match.half,
          matchClock: formatClock(match.clockSeconds),
          timestamp: new Date().toISOString(),
          description: input.description?.trim() || defaultDesc,
        };

        const isHome = match.homeTeamId === input.teamId;
        const nextMatches = prev.matches.map((m) => {
          if (m.id !== match.id) return m;
          return {
            ...m,
            homeScore: isHome ? m.homeScore + pts : m.homeScore,
            awayScore: !isHome ? m.awayScore + pts : m.awayScore,
          };
        });

        const nextPlayers = prev.players.map((p) => {
          if (p.id !== input.playerId) return p;
          const raidDelta = isRaidEvent(input.eventType) ? pts : 0;
          const tackleDelta = isTackleEvent(input.eventType) ? pts : 0;
          return {
            ...p,
            raidPoints: p.raidPoints + raidDelta,
            tacklePoints: p.tacklePoints + tackleDelta,
            superRaids: p.superRaids + (input.eventType === 'SUPER_RAID' ? 1 : 0),
          };
        });

        const nextNotifications =
          input.eventType === 'SUPER_RAID' || input.eventType === 'ALL_OUT'
            ? [
                {
                  id: makeId('n'),
                  title: `${formatEventLabel(input.eventType)} (+${pts})`,
                  message: newEvent.description,
                  category: 'match' as const,
                  createdAt: new Date().toISOString(),
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications;

        return {
          ...prev,
          matches: nextMatches,
          players: nextPlayers,
          events: [newEvent, ...prev.events],
          notifications: nextNotifications.slice(0, 30),
          lastUpdatedAt: new Date().toISOString(),
        };
      });

      addToast({
        title: formatEventLabel(input.eventType),
        variant: input.eventType === 'EMPTY_RAID' || input.eventType === 'UNSUCCESSFUL_RAID' ? 'info' : 'success',
      });
    },
    [addToast]
  );

  const undoLastMatchEvent = useCallback(
    (matchId: string): boolean => {
      const targetEvent = dataset.events
        .filter((e) => e.matchId === matchId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

      if (!targetEvent) {
        addToast({ title: 'Nothing to undo', description: 'No events logged for this match yet.', variant: 'warning' });
        return false;
      }

      setDataset((prev) => {
        const match = prev.matches.find((m) => m.id === matchId);
        if (!match) return prev;

        const isHome = match.homeTeamId === targetEvent.teamId;
        const nextMatches = prev.matches.map((m) => {
          if (m.id !== matchId) return m;
          return {
            ...m,
            homeScore: isHome ? Math.max(0, m.homeScore - targetEvent.points) : m.homeScore,
            awayScore: !isHome ? Math.max(0, m.awayScore - targetEvent.points) : m.awayScore,
          };
        });

        const nextPlayers = prev.players.map((p) => {
          if (p.id !== targetEvent.playerId) return p;
          const raidDelta = isRaidEvent(targetEvent.eventType) ? targetEvent.points : 0;
          const tackleDelta = isTackleEvent(targetEvent.eventType) ? targetEvent.points : 0;
          return {
            ...p,
            raidPoints: Math.max(0, p.raidPoints - raidDelta),
            tacklePoints: Math.max(0, p.tacklePoints - tackleDelta),
            superRaids: Math.max(0, p.superRaids - (targetEvent.eventType === 'SUPER_RAID' ? 1 : 0)),
          };
        });

        return {
          ...prev,
          matches: nextMatches,
          players: nextPlayers,
          events: prev.events.filter((e) => e.id !== targetEvent.id),
          lastUpdatedAt: new Date().toISOString(),
        };
      });

      addToast({
        title: 'Last event undone',
        description: `Removed ${formatEventLabel(targetEvent.eventType)} (${targetEvent.matchClock}).`,
        variant: 'info',
      });
      return true;
    },
    [dataset.events, addToast]
  );

  const updateSettings = useCallback(
    (updates: Partial<LeagueSettings>) => {
      setDataset((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...updates },
        lastUpdatedAt: new Date().toISOString(),
      }));
      addToast({ title: 'League settings saved', variant: 'success' });
    },
    [addToast]
  );

  const resetToDemoData = useCallback(async () => {
    await kabaddiRepository.clearDataset();
    const fresh = createInitialSeedDataset();
    setDataset(fresh);
    addToast({ title: 'Demo dataset restored', description: 'All teams, players, and matches reset.', variant: 'info' });
  }, [addToast]);

  const importDatasetJson = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson) as LeagueDataset;
        if (!parsed || !Array.isArray(parsed.teams) || !Array.isArray(parsed.players) || !Array.isArray(parsed.matches)) {
          addToast({ title: 'Invalid dataset file', description: 'Missing required league arrays.', variant: 'error' });
          return false;
        }
        setDataset(parsed);
        addToast({ title: 'League data imported', variant: 'success' });
        return true;
      } catch {
        addToast({ title: 'JSON parse error', description: 'Could not read the imported file.', variant: 'error' });
        return false;
      }
    },
    [addToast]
  );

  // Active season scoped collections
  const activeSeason = useMemo(
    () => dataset.seasons.find((s) => s.id === dataset.activeSeasonId) ?? dataset.seasons[0],
    [dataset.seasons, dataset.activeSeasonId]
  );

  const teams = useMemo(
    () => dataset.teams.filter((t) => t.seasonId === dataset.activeSeasonId),
    [dataset.teams, dataset.activeSeasonId]
  );

  const players = useMemo(
    () => dataset.players.filter((p) => p.seasonId === dataset.activeSeasonId),
    [dataset.players, dataset.activeSeasonId]
  );

  const matches = useMemo(
    () => dataset.matches.filter((m) => m.seasonId === dataset.activeSeasonId),
    [dataset.matches, dataset.activeSeasonId]
  );

  const events = useMemo(
    () =>
      dataset.events
        .filter((e) => e.seasonId === dataset.activeSeasonId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [dataset.events, dataset.activeSeasonId]
  );

  const standings = useMemo(() => computeStandings(teams, matches), [teams, matches]);

  const unreadNotificationCount = useMemo(
    () => dataset.notifications.filter((n) => !n.read).length,
    [dataset.notifications]
  );

  const value: LeagueContextValue = {
    isLoading,
    dataset,
    seasons: dataset.seasons,
    activeSeason,
    activeSeasonId: dataset.activeSeasonId,
    teams,
    players,
    matches,
    events,
    standings,
    notifications: dataset.notifications,
    unreadNotificationCount,
    toasts,
    storageKind: kabaddiRepository.storageKind,
    setActiveSeasonId,
    addToast,
    dismissToast,
    markAllNotificationsRead,
    markNotificationRead,
    addTeam,
    updateTeam,
    deleteTeam,
    addPlayer,
    updatePlayer,
    deletePlayer,
    scheduleMatch,
    startMatch,
    pauseMatch,
    resumeMatch,
    switchMatchHalf,
    adjustMatchClock,
    endMatch,
    recordMatchEvent,
    undoLastMatchEvent,
    updateSettings,
    resetToDemoData,
    importDatasetJson,
  };

  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
};

export function useLeague(): LeagueContextValue {
  const ctx = useContext(LeagueContext);
  if (!ctx) throw new Error('useLeague must be used inside LeagueProvider');
  return ctx;
}
