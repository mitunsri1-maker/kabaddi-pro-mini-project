import {
  Activity,
  ArrowRight,
  Calendar,
  Flame,
  Play,
  Radio,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardSkeleton } from '../components/SkeletonLoader';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';
import {
  formatClock,
  formatDateTime,
  formatEventLabel,
  formatRelativeTime,
} from '../utils/kabaddiFormatters';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { isLoading, activeSeason, teams, players, matches, events, standings } = useLeague();

  const liveMatches = useMemo(() => matches.filter((m) => m.status === 'LIVE' || m.status === 'PAUSED'), [matches]);
  const upcomingMatches = useMemo(
    () =>
      matches
        .filter((m) => m.status === 'SCHEDULED')
        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
    [matches]
  );
  const completedMatches = useMemo(() => matches.filter((m) => m.status === 'COMPLETED'), [matches]);

  const spotlightMatch = liveMatches[0] ?? upcomingMatches[0] ?? completedMatches[0];
  const spotlightHome = spotlightMatch ? teams.find((t) => t.id === spotlightMatch.homeTeamId) : undefined;
  const spotlightAway = spotlightMatch ? teams.find((t) => t.id === spotlightMatch.awayTeamId) : undefined;

  const topRaiders = useMemo(
    () => [...players].sort((a, b) => b.raidPoints - a.raidPoints).slice(0, 3),
    [players]
  );
  const topDefenders = useMemo(
    () => [...players].sort((a, b) => b.tacklePoints - a.tacklePoints).slice(0, 3),
    [players]
  );

  const chartData = useMemo(() => {
    return standings.slice(0, 6).map((row) => {
      const teamPlayers = players.filter((p) => p.teamId === row.team.id);
      const raidTotal = teamPlayers.reduce((sum, p) => sum + p.raidPoints, 0);
      const tackleTotal = teamPlayers.reduce((sum, p) => sum + p.tacklePoints, 0);
      return {
        name: row.team.shortCode,
        fullName: row.team.name,
        Wins: row.won,
        Losses: row.lost,
        RaidPts: raidTotal,
        TacklePts: tackleTotal,
      };
    });
  }, [standings, players]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const kpis = [
    { label: 'Total Teams', value: teams.length, icon: Shield, sub: activeSeason.name },
    { label: 'Registered Players', value: players.length, icon: Users, sub: 'Active league roster' },
    { label: 'Matches Played', value: completedMatches.length, icon: Trophy, sub: 'Completed fixtures' },
    { label: 'Upcoming Matches', value: upcomingMatches.length, icon: Calendar, sub: 'Scheduled queue' },
    {
      label: 'Live Matches',
      value: matches.filter((m) => m.status === 'LIVE').length,
      icon: Radio,
      sub: liveMatches.length > 0 ? 'Broadcast active' : 'No active match',
      highlight: matches.some((m) => m.status === 'LIVE'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome Command Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#FF7A1A] uppercase">
            {activeSeason.name} · Command Centre
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight mt-1">
            Welcome back, Administrator
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Your league. Your command centre.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/fixtures"
            className="px-4 py-2 text-sm font-medium rounded-lg bg-[#151E29] border border-white/10 text-[#F8FAFC] hover:bg-[#1B2735] transition-colors whitespace-nowrap shrink-0"
          >
            Schedule Fixture
          </Link>
          <Link
            to="/match-centre"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Radio className="w-4 h-4" />
            <span>Open Match Centre</span>
          </Link>
        </div>
      </section>

      {/* 5 KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl bg-[#151E29] border border-white/[0.07] p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#94A3B8]">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.highlight ? 'text-[#22C55E]' : 'text-[#FF7A1A]'}`} />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-scoreboard text-3xl font-bold text-[#F8FAFC] tabular-nums leading-none">
                  {kpi.value}
                </span>
                <span className="text-[11px] text-[#64748B] truncate">{kpi.sub}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Spotlight + Standings Preview */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        {/* A. Live Match Spotlight */}
        <div className="xl:col-span-2 rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden flex flex-col justify-between">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {spotlightMatch?.status === 'LIVE' ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22C55E]">
                  <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" aria-hidden="true" />
                  LIVE MATCH SPOTLIGHT
                </span>
              ) : (
                <span className="text-xs font-semibold text-[#F5A623]">FEATURED MATCH</span>
              )}
              {spotlightMatch && (
                <span className="text-xs text-[#94A3B8] truncate">
                  · Match #{spotlightMatch.matchNumber} · {spotlightMatch.venue}
                </span>
              )}
            </div>
            {spotlightMatch && (
              <span className="font-mono text-xs text-[#F8FAFC] tabular-nums shrink-0">
                {spotlightMatch.half === 'FIRST_HALF' ? '1st Half' : '2nd Half'} ·{' '}
                {formatClock(spotlightMatch.clockSeconds)}
              </span>
            )}
          </div>

          {spotlightMatch && spotlightHome && spotlightAway ? (
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-center">
              <div className="grid grid-cols-3 items-center gap-4">
                {/* Home Team */}
                <div className="flex flex-col items-center text-center gap-2.5">
                  <TeamCrest
                    shortCode={spotlightHome.shortCode}
                    primaryColor={spotlightHome.primaryColor}
                    secondaryColor={spotlightHome.secondaryColor}
                    size="xl"
                  />
                  <div>
                    <p className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-tight">
                      {spotlightHome.name}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-0.5">{spotlightHome.city} · Home</p>
                  </div>
                </div>

                {/* Central Broadcast Score */}
                <div className="flex flex-col items-center justify-center">
                  <div className="flex items-center gap-3 sm:gap-5">
                    <span className="font-scoreboard text-5xl sm:text-6xl font-extrabold text-[#F8FAFC] tabular-nums leading-none">
                      {spotlightMatch.homeScore}
                    </span>
                    <span className="text-xl font-bold text-[#64748B]">:</span>
                    <span className="font-scoreboard text-5xl sm:text-6xl font-extrabold text-[#F8FAFC] tabular-nums leading-none">
                      {spotlightMatch.awayScore}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs text-[#94A3B8]">
                    <span>
                      {spotlightMatch.status === 'LIVE'
                        ? 'In Progress'
                        : spotlightMatch.status === 'PAUSED'
                        ? 'Clock Paused'
                        : spotlightMatch.status === 'SCHEDULED'
                        ? formatDateTime(spotlightMatch.scheduledAt)
                        : 'Final Score'}
                    </span>
                  </div>
                </div>

                {/* Away Team */}
                <div className="flex flex-col items-center text-center gap-2.5">
                  <TeamCrest
                    shortCode={spotlightAway.shortCode}
                    primaryColor={spotlightAway.primaryColor}
                    secondaryColor={spotlightAway.secondaryColor}
                    size="xl"
                  />
                  <div>
                    <p className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-tight">
                      {spotlightAway.name}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-0.5">{spotlightAway.city} · Away</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#94A3B8]">
                  {events.filter((e) => e.matchId === spotlightMatch.id)[0]?.description ??
                    'Live scoring feed and raid-by-raid broadcast telemetry ready.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/match-centre?matchId=${spotlightMatch.id}`)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>View Match</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-[#94A3B8]">
              No matches scheduled for this season yet.
            </div>
          )}
        </div>

        {/* C. League Standings Preview (Top 5) */}
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] flex flex-col">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">League Standings</h3>
            <Link
              to="/standings"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623] transition-colors"
            >
              <span>Full Table</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] font-medium text-[#94A3B8]">
                  <th className="py-2.5 pl-5 pr-2">#</th>
                  <th className="py-2.5 px-2">Team</th>
                  <th className="py-2.5 px-2 text-right">P</th>
                  <th className="py-2.5 px-2 text-right">W</th>
                  <th className="py-2.5 px-2 text-right">SD</th>
                  <th className="py-2.5 pl-2 pr-5 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {standings.slice(0, 5).map((row) => (
                  <tr
                    key={row.team.id}
                    onClick={() => navigate(`/teams/${row.team.id}`)}
                    className={`cursor-pointer hover:bg-white/[0.03] transition-colors ${
                      row.rank === 1 ? 'bg-[#FF7A1A]/[0.06]' : ''
                    }`}
                  >
                    <td className="py-3 pl-5 pr-2 font-mono text-xs font-semibold tabular-nums text-[#94A3B8]">
                      {row.rank}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2.5">
                        <TeamCrest
                          shortCode={row.team.shortCode}
                          primaryColor={row.team.primaryColor}
                          secondaryColor={row.team.secondaryColor}
                          size="xs"
                        />
                        <span className="font-medium text-[#F8FAFC] truncate max-w-[130px]">
                          {row.team.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                      {row.played}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs text-[#F8FAFC] tabular-nums">
                      {row.won}
                    </td>
                    <td
                      className={`py-3 px-2 text-right font-mono text-xs tabular-nums ${
                        row.scoreDiff >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                      }`}
                    >
                      {row.scoreDiff > 0 ? `+${row.scoreDiff}` : row.scoreDiff}
                    </td>
                    <td className="py-3 pl-2 pr-5 text-right font-mono text-xs font-bold text-[#FF7A1A] tabular-nums">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* F. Performance Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Team Win-Loss Record</h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">Top 6 franchises by standings</p>
            </div>
            <Link to="/analytics" className="text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623]">
              Deep Analytics
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#101720',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }} />
                <Bar dataKey="Wins" fill="#22C55E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Losses" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Raid vs Tackle Points Distribution</h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">Offensive vs defensive team output</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#101720',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }} />
                <Bar dataKey="RaidPts" name="Raid Points" fill="#FF7A1A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="TacklePts" name="Tackle Points" fill="#F5A623" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Bottom 3-Column Row: Upcoming Fixtures, Top Performers, Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* B. Upcoming Fixtures */}
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] flex flex-col">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Upcoming Fixtures</h3>
            <Link to="/fixtures" className="text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623]">
              All Fixtures
            </Link>
          </div>
          <div className="p-4 space-y-3 flex-1">
            {upcomingMatches.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-8 text-center">No upcoming matches scheduled.</p>
            ) : (
              upcomingMatches.slice(0, 4).map((m) => {
                const home = teams.find((t) => t.id === m.homeTeamId);
                const away = teams.find((t) => t.id === m.awayTeamId);
                if (!home || !away) return null;
                return (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-lg bg-[#1B2735]/70 border border-white/[0.06] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#94A3B8] tabular-nums">
                        Match #{m.matchNumber} · {formatDateTime(m.scheduledAt)}
                      </p>
                      <p className="text-sm font-semibold text-[#F8FAFC] mt-1 truncate">
                        {home.shortCode} vs {away.shortCode}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate mt-0.5">{m.venue}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/match-centre?matchId=${m.id}`)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#151E29] border border-white/10 text-[#F8FAFC] hover:border-[#FF7A1A] hover:text-[#FF7A1A] transition-colors whitespace-nowrap shrink-0"
                    >
                      Launch
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* D. Top Performers */}
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] flex flex-col">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Top Performers</h3>
            <Link to="/players" className="text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623]">
              All Athletes
            </Link>
          </div>
          <div className="p-4 space-y-5 flex-1">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FF7A1A] mb-2.5">
                <Flame className="w-3.5 h-3.5" />
                <span>Leading Raiders</span>
              </div>
              <div className="space-y-2">
                {topRaiders.map((p, i) => {
                  const team = teams.find((t) => t.id === p.teamId);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(`/players/${p.id}`)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1B2735]/60 hover:bg-[#1B2735] transition-colors text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs text-[#94A3B8] w-4 tabular-nums">
                          {i + 1}.
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F8FAFC] truncate">{p.name}</p>
                          <p className="text-[11px] text-[#94A3B8]">{team?.name ?? 'Free Agent'}</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#FF7A1A] tabular-nums shrink-0">
                        {p.raidPoints} Raid Pts
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5A623] mb-2.5">
                <Shield className="w-3.5 h-3.5" />
                <span>Leading Defenders</span>
              </div>
              <div className="space-y-2">
                {topDefenders.map((p, i) => {
                  const team = teams.find((t) => t.id === p.teamId);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(`/players/${p.id}`)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1B2735]/60 hover:bg-[#1B2735] transition-colors text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs text-[#94A3B8] w-4 tabular-nums">
                          {i + 1}.
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F8FAFC] truncate">{p.name}</p>
                          <p className="text-[11px] text-[#94A3B8]">{team?.name ?? 'Free Agent'}</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#F5A623] tabular-nums shrink-0">
                        {p.tacklePoints} Tackle Pts
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* E. Recent Activity */}
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] flex flex-col">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Recent Activity</h3>
            <Link to="/history" className="text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623]">
              Event Log
            </Link>
          </div>
          <div className="p-4 space-y-3 flex-1">
            {events.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-8 text-center">No recent scoring events logged.</p>
            ) : (
              events.slice(0, 6).map((ev) => {
                const team = teams.find((t) => t.id === ev.teamId);
                return (
                  <div
                    key={ev.id}
                    className="flex items-start gap-3 pb-3 border-b border-white/[0.05] last:border-b-0 last:pb-0"
                  >
                    <div className="mt-0.5 w-7 h-7 rounded-lg bg-[#1B2735] flex items-center justify-center shrink-0">
                      <Activity className="w-3.5 h-3.5 text-[#FF7A1A]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F8FAFC] truncate">
                          {formatEventLabel(ev.eventType)}
                          {ev.points > 0 ? ` (+${ev.points})` : ''}
                        </span>
                        <span className="text-[11px] text-[#64748B] tabular-nums shrink-0">
                          {formatRelativeTime(ev.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-[#94A3B8] mt-0.5 line-clamp-2">{ev.description}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {team?.shortCode ?? 'TEAM'} · Clock {ev.matchClock}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
