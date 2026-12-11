import {
  CheckCircle2,
  Clock,
  Flag,
  Minus,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Undo2,
  User,
  Zap,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';
import { KabaddiEventType, MatchHalf } from '../types/kabaddi';
import {
  formatClock,
  formatDateTime,
  formatEventLabel,
  summarizeMatchEvents,
} from '../utils/kabaddiFormatters';

export const MatchCentrePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    matches,
    teams,
    players,
    events,
    dataset,
    startMatch,
    pauseMatch,
    resumeMatch,
    switchMatchHalf,
    adjustMatchClock,
    endMatch,
    recordMatchEvent,
    undoLastMatchEvent,
  } = useLeague();

  const sortedMatches = useMemo(() => {
    const rank = { LIVE: 0, PAUSED: 1, SCHEDULED: 2, COMPLETED: 3 };
    return [...matches].sort((a, b) => rank[a.status] - rank[b.status] || a.matchNumber - b.matchNumber);
  }, [matches]);

  const queryMatchId = searchParams.get('matchId');
  const activeMatch = useMemo(() => {
    if (queryMatchId) {
      const found = matches.find((m) => m.id === queryMatchId);
      if (found) return found;
    }
    return sortedMatches[0];
  }, [queryMatchId, matches, sortedMatches]);

  const homeTeam = activeMatch ? teams.find((t) => t.id === activeMatch.homeTeamId) : undefined;
  const awayTeam = activeMatch ? teams.find((t) => t.id === activeMatch.awayTeamId) : undefined;

  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [superRaidPoints, setSuperRaidPoints] = useState<number>(
    dataset.settings.defaultSuperRaidPoints || 3
  );

  // Confirmation dialog states for critical actions
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [confirmUndoOpen, setConfirmUndoOpen] = useState(false);
  const [pendingHalfSwitch, setPendingHalfSwitch] = useState<MatchHalf | null>(null);

  // Keep selected team synced when switching matches
  useEffect(() => {
    if (!activeMatch) return;
    if (selectedTeamId !== activeMatch.homeTeamId && selectedTeamId !== activeMatch.awayTeamId) {
      setSelectedTeamId(activeMatch.homeTeamId);
      setSelectedPlayerId(null);
    }
  }, [activeMatch, selectedTeamId]);

  const teamRoster = useMemo(
    () =>
      players
        .filter((p) => p.teamId === selectedTeamId)
        .sort((a, b) => a.jerseyNumber - b.jerseyNumber),
    [players, selectedTeamId]
  );

  // Auto-select first player when switching team
  useEffect(() => {
    if (teamRoster.length > 0 && !teamRoster.some((p) => p.id === selectedPlayerId)) {
      setSelectedPlayerId(teamRoster[0].id);
    }
  }, [teamRoster, selectedPlayerId]);

  const matchEvents = useMemo(
    () =>
      activeMatch
        ? events
            .filter((e) => e.matchId === activeMatch.id)
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        : [],
    [events, activeMatch]
  );

  const matchStats = useMemo(() => {
    if (!activeMatch) return null;
    return summarizeMatchEvents(matchEvents, activeMatch.homeTeamId, activeMatch.awayTeamId);
  }, [activeMatch, matchEvents]);

  if (!activeMatch || !homeTeam || !awayTeam) {
    return (
      <EmptyState
        icon={Radio}
        title="No matches available"
        description="Schedule a fixture first to operate the Live Match Scoring Centre."
        actionLabel="Go to Fixtures"
        onAction={() => navigate('/fixtures')}
      />
    );
  }

  const canScore = activeMatch.status === 'LIVE' || activeMatch.status === 'PAUSED';
  const isCompleted = activeMatch.status === 'COMPLETED';
  const isScheduled = activeMatch.status === 'SCHEDULED';

  const handleScoreAction = (eventType: KabaddiEventType) => {
    if (!canScore) return;
    const requiresPlayer = eventType !== 'ALL_OUT';
    const playerToUse = requiresPlayer ? selectedPlayerId : null;

    recordMatchEvent({
      matchId: activeMatch.id,
      teamId: selectedTeamId,
      playerId: playerToUse,
      eventType,
      customPoints: eventType === 'SUPER_RAID' ? superRaidPoints : undefined,
    });
  };

  return (
    <div className="space-y-6">
      {/* Match Selector & Broadcast Status Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#151E29] border border-white/[0.08] rounded-xl px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-semibold text-[#94A3B8] whitespace-nowrap">Active Match:</span>
          <select
            value={activeMatch.id}
            onChange={(e) => setSearchParams({ matchId: e.target.value })}
            aria-label="Select match for Match Centre"
            className="bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-1.5 text-sm font-medium text-[#F8FAFC] focus:outline-none max-w-full truncate"
          >
            {sortedMatches.map((m) => {
              const h = teams.find((t) => t.id === m.homeTeamId);
              const a = teams.find((t) => t.id === m.awayTeamId);
              return (
                <option key={m.id} value={m.id}>
                  #{m.matchNumber} · {h?.shortCode ?? 'HOM'} vs {a?.shortCode ?? 'AWY'} ({m.status})
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
          <span>{activeMatch.venue}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatDateTime(activeMatch.scheduledAt)}</span>
        </div>
      </div>

      {/* CENTRAL BROADCAST SCOREBOARD */}
      <section className="rounded-xl bg-[#151E29] border border-white/[0.1] overflow-hidden shadow-xl">
        {/* Top Broadcast Bar */}
        <div className="px-5 py-3 bg-[#101720] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {activeMatch.status === 'LIVE' ? (
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#22C55E]/15 text-[#22C55E] text-xs font-bold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" aria-hidden="true" />
                LIVE
              </span>
            ) : activeMatch.status === 'PAUSED' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F5A623]/15 text-[#F5A623] text-xs font-bold">
                PAUSED
              </span>
            ) : activeMatch.status === 'COMPLETED' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 text-[#F8FAFC] text-xs font-bold">
                FINAL
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FF7A1A]/15 text-[#FF7A1A] text-xs font-bold">
                SCHEDULED
              </span>
            )}

            <span className="text-xs font-semibold text-[#F8FAFC]">
              Match #{activeMatch.matchNumber}
            </span>
            <span className="text-xs text-[#94A3B8]">
              · {activeMatch.half === 'FIRST_HALF' ? 'First Half' : 'Second Half'}
            </span>
          </div>

          {/* Match Lifecycle Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {isScheduled && (
              <button
                type="button"
                onClick={() => startMatch(activeMatch.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0F14] transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Match</span>
              </button>
            )}

            {activeMatch.status === 'LIVE' && (
              <button
                type="button"
                onClick={() => pauseMatch(activeMatch.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#F5A623] hover:bg-[#D97706] text-[#0B0F14] transition-colors whitespace-nowrap"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pause Match</span>
              </button>
            )}

            {activeMatch.status === 'PAUSED' && (
              <button
                type="button"
                onClick={() => resumeMatch(activeMatch.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0F14] transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume Match</span>
              </button>
            )}

            {canScore && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setPendingHalfSwitch(
                      activeMatch.half === 'FIRST_HALF' ? 'SECOND_HALF' : 'FIRST_HALF'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1B2735] hover:bg-[#243447] text-[#F8FAFC] border border-white/10 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{activeMatch.half === 'FIRST_HALF' ? 'Start 2nd Half' : 'Reset 1st Half'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmUndoOpen(true)}
                  disabled={matchEvents.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1B2735] hover:bg-[#243447] disabled:opacity-40 text-[#F8FAFC] border border-white/10 transition-colors whitespace-nowrap"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Undo Last Event</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white transition-colors whitespace-nowrap"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>End Match</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Scoreboard Body */}
        <div className="px-6 py-8 sm:px-10 bg-gradient-to-b from-[#151E29] to-[#101720]">
          <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-8">
            {/* Home Franchise */}
            <div className="flex flex-col items-center text-center">
              <TeamCrest
                shortCode={homeTeam.shortCode}
                primaryColor={homeTeam.primaryColor}
                secondaryColor={homeTeam.secondaryColor}
                size="xl"
              />
              <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] mt-3">{homeTeam.name}</h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {homeTeam.city} · Home ({homeTeam.wins}W-{homeTeam.losses}L)
              </p>
            </div>

            {/* Center Score & Match Clock */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex items-center gap-5 sm:gap-8">
                <span className="font-scoreboard text-6xl sm:text-7xl font-extrabold text-[#F8FAFC] tabular-nums leading-none">
                  {activeMatch.homeScore}
                </span>
                <span className="font-scoreboard text-3xl font-bold text-[#64748B]">–</span>
                <span className="font-scoreboard text-6xl sm:text-7xl font-extrabold text-[#F8FAFC] tabular-nums leading-none">
                  {activeMatch.awayScore}
                </span>
              </div>

              {/* Digital Clock Housing */}
              <div className="mt-5 inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-[#0B0F14] border border-white/10">
                <Clock className="w-4 h-4 text-[#FF7A1A]" />
                <span className="font-mono text-2xl font-bold text-[#F8FAFC] tabular-nums tracking-wider">
                  {formatClock(activeMatch.clockSeconds)}
                </span>
                {canScore && (
                  <div className="flex items-center gap-1 pl-2 border-l border-white/10">
                    <button
                      type="button"
                      onClick={() => adjustMatchClock(activeMatch.id, -10)}
                      className="p-1 rounded text-[#94A3B8] hover:text-white hover:bg-white/10 text-[10px] font-mono"
                      title="Subtract 10 seconds"
                      aria-label="Subtract 10 seconds"
                    >
                      -10s
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustMatchClock(activeMatch.id, 10)}
                      className="p-1 rounded text-[#94A3B8] hover:text-white hover:bg-white/10 text-[10px] font-mono"
                      title="Add 10 seconds"
                      aria-label="Add 10 seconds"
                    >
                      +10s
                    </button>
                  </div>
                )}
              </div>
              <span className="mt-2 text-xs font-medium text-[#94A3B8]">
                {activeMatch.half === 'FIRST_HALF' ? 'FIRST HALF' : 'SECOND HALF'}
              </span>
            </div>

            {/* Away Franchise */}
            <div className="flex flex-col items-center text-center">
              <TeamCrest
                shortCode={awayTeam.shortCode}
                primaryColor={awayTeam.primaryColor}
                secondaryColor={awayTeam.secondaryColor}
                size="xl"
              />
              <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] mt-3">{awayTeam.name}</h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {awayTeam.city} · Away ({awayTeam.wins}W-{awayTeam.losses}L)
              </p>
            </div>
          </div>

          {/* Live Match Stat Breakdown Bar */}
          {matchStats && (
            <div className="mt-8 pt-5 border-t border-white/[0.08] grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              {[
                {
                  label: 'Raid Pts',
                  home: matchStats.home.raidPoints,
                  away: matchStats.away.raidPoints,
                },
                {
                  label: 'Tackle Pts',
                  home: matchStats.home.tacklePoints,
                  away: matchStats.away.tacklePoints,
                },
                {
                  label: 'Bonus Pts',
                  home: matchStats.home.bonusPoints,
                  away: matchStats.away.bonusPoints,
                },
                {
                  label: 'All-Out Pts',
                  home: matchStats.home.allOutPoints,
                  away: matchStats.away.allOutPoints,
                },
                {
                  label: 'Super Raids',
                  home: matchStats.home.superRaids,
                  away: matchStats.away.superRaids,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg bg-[#0B0F14]/60 border border-white/[0.06] px-3 py-2"
                >
                  <span className="block text-[11px] text-[#94A3B8]">{stat.label}</span>
                  <div className="mt-1 flex items-center justify-center gap-3 font-mono text-sm font-bold tabular-nums">
                    <span className="text-[#FF7A1A]">{stat.home}</span>
                    <span className="text-[#64748B] text-xs">/</span>
                    <span className="text-[#F5A623]">{stat.away}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SCORING WORKBENCH & LIVE BROADCAST FEED */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Official Scoring Console */}
        <div className="xl:col-span-7 rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Live Scoring Console</h3>
            {isScheduled && (
              <span className="text-xs text-[#F5A623]">Press &quot;Start Match&quot; above to enable scoring</span>
            )}
            {isCompleted && (
              <span className="text-xs text-[#22C55E] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Match Completed · Scoring Locked
              </span>
            )}
          </div>

          <div className="p-5 space-y-6">
            {/* Step 1: Select Scoring Team */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-[#94A3B8]">
                  1. Select Scoring Team
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { team: homeTeam, role: 'Home', score: activeMatch.homeScore },
                  { team: awayTeam, role: 'Away', score: activeMatch.awayScore },
                ].map(({ team, role, score }) => {
                  const active = selectedTeamId === team.id;
                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setSelectedTeamId(team.id)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'bg-[#FF7A1A]/15 border-[#FF7A1A] shadow-sm'
                          : 'bg-[#101720] border-white/[0.08] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <TeamCrest
                          shortCode={team.shortCode}
                          primaryColor={team.primaryColor}
                          secondaryColor={team.secondaryColor}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#F8FAFC] truncate">{team.name}</p>
                          <p className="text-xs text-[#94A3B8]">{role} Team</p>
                        </div>
                      </div>
                      <span className="font-scoreboard text-2xl font-bold text-[#F8FAFC] tabular-nums">
                        {score}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select Athlete */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-[#94A3B8]">
                  2. Select Athlete ({teams.find((t) => t.id === selectedTeamId)?.shortCode ?? 'Team'})
                </span>
                <span className="text-[11px] text-[#64748B]">
                  All-Out events credit the team automatically
                </span>
              </div>
              {teamRoster.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#101720] border border-white/[0.06] text-xs text-[#94A3B8]">
                  No players registered for this team yet. You can still log team-level All-Out points.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-52 overflow-y-auto pr-1">
                  {teamRoster.map((player) => {
                    const active = selectedPlayerId === player.id;
                    return (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => setSelectedPlayerId(player.id)}
                        className={`p-2.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'bg-[#1B2735] border-[#FF7A1A]'
                            : 'bg-[#101720] border-white/[0.07] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-[#FF7A1A] tabular-nums">
                            #{player.jerseyNumber}
                          </span>
                          <span className="text-[10px] text-[#94A3B8] truncate">{player.position}</span>
                        </div>
                        <p className="text-xs font-semibold text-[#F8FAFC] truncate mt-1">
                          {player.name}
                        </p>
                        <p className="text-[11px] text-[#64748B] font-mono tabular-nums mt-0.5">
                          {player.raidPoints + player.tacklePoints} pts
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 3: Scoring Event Controls */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-[#94A3B8]">3. Record Scoring Event</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Successful Raid +1 */}
                <button
                  type="button"
                  disabled={!canScore}
                  onClick={() => handleScoreAction('SUCCESSFUL_RAID')}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#22C55E]/15 hover:bg-[#22C55E]/25 border border-[#22C55E]/35 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <Swords className="w-4 h-4 text-[#22C55E]" />
                    <div>
                      <p className="text-sm font-semibold text-[#F8FAFC]">Successful Raid</p>
                      <p className="text-[11px] text-[#94A3B8]">Touch point scored</p>
                    </div>
                  </div>
                  <span className="font-scoreboard text-2xl font-bold text-[#22C55E] tabular-nums">
                    +1
                  </span>
                </button>

                {/* Bonus Point +1 */}
                <button
                  type="button"
                  disabled={!canScore}
                  onClick={() => handleScoreAction('BONUS_POINT')}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#FF7A1A]/15 hover:bg-[#FF7A1A]/25 border border-[#FF7A1A]/35 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <Zap className="w-4 h-4 text-[#FF7A1A]" />
                    <div>
                      <p className="text-sm font-semibold text-[#F8FAFC]">Bonus Point</p>
                      <p className="text-[11px] text-[#94A3B8]">Bonus line crossed</p>
                    </div>
                  </div>
                  <span className="font-scoreboard text-2xl font-bold text-[#FF7A1A] tabular-nums">
                    +1
                  </span>
                </button>

                {/* Successful Tackle +1 */}
                <button
                  type="button"
                  disabled={!canScore}
                  onClick={() => handleScoreAction('SUCCESSFUL_TACKLE')}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#F5A623]/15 hover:bg-[#F5A623]/25 border border-[#F5A623]/35 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <Shield className="w-4 h-4 text-[#F5A623]" />
                    <div>
                      <p className="text-sm font-semibold text-[#F8FAFC]">Successful Tackle</p>
                      <p className="text-[11px] text-[#94A3B8]">Raider pinned down</p>
                    </div>
                  </div>
                  <span className="font-scoreboard text-2xl font-bold text-[#F5A623] tabular-nums">
                    +1
                  </span>
                </button>

                {/* All-Out +2 */}
                <button
                  type="button"
                  disabled={!canScore}
                  onClick={() => handleScoreAction('ALL_OUT')}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/35 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <Flag className="w-4 h-4 text-[#EF4444]" />
                    <div>
                      <p className="text-sm font-semibold text-[#F8FAFC]">All-Out</p>
                      <p className="text-[11px] text-[#94A3B8]">Opponent wiped out</p>
                    </div>
                  </div>
                  <span className="font-scoreboard text-2xl font-bold text-[#EF4444] tabular-nums">
                    +2
                  </span>
                </button>
              </div>

              {/* Configurable Super Raid */}
              <div className="mt-3 p-3.5 rounded-xl bg-[#101720] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#FF7A1A]" />
                  <div>
                    <p className="text-sm font-semibold text-[#F8FAFC]">Super Raid (Configurable)</p>
                    <p className="text-[11px] text-[#94A3B8]">Multi-point raid (2 to 7 points)</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex items-center bg-[#151E29] border border-white/10 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setSuperRaidPoints((p) => Math.max(2, p - 1))}
                      className="p-2 text-[#94A3B8] hover:text-white"
                      aria-label="Decrease Super Raid points"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2.5 font-mono text-sm font-bold text-[#FF7A1A] tabular-nums">
                      +{superRaidPoints}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSuperRaidPoints((p) => Math.min(7, p + 1))}
                      className="p-2 text-[#94A3B8] hover:text-white"
                      aria-label="Increase Super Raid points"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!canScore}
                    onClick={() => handleScoreAction('SUPER_RAID')}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap"
                  >
                    Award Super Raid
                  </button>
                </div>
              </div>

              {/* Zero-point Raid Logs */}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!canScore}
                  onClick={() => handleScoreAction('EMPTY_RAID')}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#101720] hover:bg-[#1B2735] border border-white/[0.08] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-left"
                >
                  <span className="text-xs font-medium text-[#94A3B8]">Empty Raid</span>
                  <span className="font-mono text-xs text-[#64748B] tabular-nums">0 pts</span>
                </button>
                <button
                  type="button"
                  disabled={!canScore}
                  onClick={() => handleScoreAction('UNSUCCESSFUL_RAID')}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#101720] hover:bg-[#1B2735] border border-white/[0.08] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-left"
                >
                  <span className="text-xs font-medium text-[#94A3B8]">Unsuccessful Raid</span>
                  <span className="font-mono text-xs text-[#64748B] tabular-nums">0 pts</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Live Broadcast Match Timeline */}
        <div className="xl:col-span-5 rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Live Broadcast Feed</h3>
            <span className="text-xs text-[#94A3B8] tabular-nums">{matchEvents.length} events</span>
          </div>

          <div className="p-4 space-y-3 max-h-[620px] overflow-y-auto">
            {matchEvents.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#94A3B8]">
                No scoring events recorded yet. Use the Live Scoring Console to log raids and tackles.
              </div>
            ) : (
              matchEvents.map((ev) => {
                const evTeam = teams.find((t) => t.id === ev.teamId);
                const evPlayer = ev.playerId ? players.find((p) => p.id === ev.playerId) : null;
                return (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-xl bg-[#101720] border border-white/[0.06] flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {evTeam && (
                        <TeamCrest
                          shortCode={evTeam.shortCode}
                          primaryColor={evTeam.primaryColor}
                          secondaryColor={evTeam.secondaryColor}
                          size="xs"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-semibold text-[#F8FAFC]">
                            {formatEventLabel(ev.eventType)}
                          </span>
                          <span className="text-[#64748B]">·</span>
                          <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                            {ev.half === 'FIRST_HALF' ? '1H' : '2H'} {ev.matchClock}
                          </span>
                        </div>
                        <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                          {ev.description}
                        </p>
                        {evPlayer && (
                          <p className="text-[11px] text-[#64748B] mt-1 flex items-center gap-1">
                            <User className="w-3 h-3" />
                            <span>
                              #{evPlayer.jerseyNumber} {evPlayer.name}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    <span
                      className={`font-scoreboard text-xl font-bold tabular-nums shrink-0 ${
                        ev.points > 0 ? 'text-[#22C55E]' : 'text-[#64748B]'
                      }`}
                    >
                      {ev.points > 0 ? `+${ev.points}` : '0'}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Critical Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmEndOpen}
        onClose={() => setConfirmEndOpen(false)}
        onConfirm={() => endMatch(activeMatch.id)}
        title="Finalize & End Match"
        message={`End Match #${activeMatch.matchNumber} with score ${homeTeam.shortCode} ${activeMatch.homeScore} – ${activeMatch.awayScore} ${awayTeam.shortCode}? League standings and player match appearances will be updated immediately.`}
        confirmLabel="End Match & Update Standings"
      />

      <ConfirmDialog
        open={confirmUndoOpen}
        onClose={() => setConfirmUndoOpen(false)}
        onConfirm={() => undoLastMatchEvent(activeMatch.id)}
        title="Undo Last Scoring Event"
        message="Revert the most recent play from the match timeline, scoreboard, and player statistics?"
        confirmLabel="Undo Event"
        variant="primary"
      />

      <ConfirmDialog
        open={Boolean(pendingHalfSwitch)}
        onClose={() => setPendingHalfSwitch(null)}
        onConfirm={() => {
          if (pendingHalfSwitch) switchMatchHalf(activeMatch.id, pendingHalfSwitch);
        }}
        title={pendingHalfSwitch === 'SECOND_HALF' ? 'Proceed to Second Half' : 'Reset to First Half'}
        message="Switching half pauses the match timer and resets the half clock to 20:00. Continue?"
        confirmLabel="Switch Half"
        variant="primary"
      />
    </div>
  );
};
