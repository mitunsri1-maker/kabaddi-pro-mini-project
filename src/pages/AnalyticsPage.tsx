import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';

const TOOLTIP_STYLE = {
  backgroundColor: '#101720',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export const AnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const { teams, players, matches, standings, activeSeason } = useLeague();

  const topRaiders = useMemo(
    () =>
      [...players]
        .sort((a, b) => b.raidPoints - a.raidPoints)
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          name: p.name.split(' ')[0],
          fullName: p.name,
          teamCode: teams.find((t) => t.id === p.teamId)?.shortCode ?? '',
          raidPoints: p.raidPoints,
        })),
    [players, teams]
  );

  const topDefenders = useMemo(
    () =>
      [...players]
        .sort((a, b) => b.tacklePoints - a.tacklePoints)
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          name: p.name.split(' ')[0],
          fullName: p.name,
          teamCode: teams.find((t) => t.id === p.teamId)?.shortCode ?? '',
          tacklePoints: p.tacklePoints,
        })),
    [players, teams]
  );

  const bestAllRounders = useMemo(
    () =>
      [...players]
        .filter((p) => p.position === 'All-Rounder' || (p.raidPoints >= 15 && p.tacklePoints >= 10))
        .sort((a, b) => b.raidPoints + b.tacklePoints - (a.raidPoints + a.tacklePoints))
        .slice(0, 5),
    [players]
  );

  const teamComparison = useMemo(() => {
    return standings.map((s) => {
      const squad = players.filter((p) => p.teamId === s.team.id);
      const raidPts = squad.reduce((sum, p) => sum + p.raidPoints, 0);
      const tacklePts = squad.reduce((sum, p) => sum + p.tacklePoints, 0);
      return {
        name: s.team.shortCode,
        fullName: s.team.name,
        winPct: s.winPct,
        raidPts,
        tacklePts,
      };
    });
  }, [standings, players]);

  const resultsDistribution = useMemo(() => {
    const completed = matches.filter((m) => m.status === 'COMPLETED');
    let homeWins = 0;
    let awayWins = 0;
    let ties = 0;
    for (const m of completed) {
      if (m.homeScore > m.awayScore) homeWins += 1;
      else if (m.awayScore > m.homeScore) awayWins += 1;
      else ties += 1;
    }
    return [
      { name: 'Home Wins', value: homeWins, color: '#FF7A1A' },
      { name: 'Away Wins', value: awayWins, color: '#22C55E' },
      { name: 'Ties', value: ties, color: '#F5A623' },
    ];
  }, [matches]);

  const scoringTrends = useMemo(() => {
    return matches
      .filter((m) => m.status === 'COMPLETED' || m.status === 'LIVE')
      .sort((a, b) => a.matchNumber - b.matchNumber)
      .map((m) => ({
        match: `M${m.matchNumber}`,
        TotalPoints: m.homeScore + m.awayScore,
        HomeScore: m.homeScore,
        AwayScore: m.awayScore,
      }));
  }, [matches]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#F8FAFC]">League Intelligence &amp; Analytics</h2>
        <p className="text-sm text-[#94A3B8] mt-0.5">
          {activeSeason.name} · Raid efficiency, tackle dominance, win percentages, and scoring trends.
        </p>
      </div>

      {/* Row 1: Top Raiders & Top Defenders */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Top Raiders (Raid Points)</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Leading offensive athletes across the league</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topRaiders} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="fullName"
                  stroke="#F8FAFC"
                  fontSize={11}
                  width={118}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="raidPoints" name="Raid Points" fill="#FF7A1A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Top Defenders (Tackle Points)</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Leading defensive specialists by successful tackles</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topDefenders} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="fullName"
                  stroke="#F8FAFC"
                  fontSize={11}
                  width={126}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="tacklePoints" name="Tackle Points" fill="#F5A623" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Row 2: Team Performance Comparison & Win Percentage */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Team Raid vs Tackle Output</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Total roster raid and tackle points by franchise</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamComparison} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="raidPts" name="Raid Points" stackId="pts" fill="#FF7A1A" />
                <Bar dataKey="tacklePts" name="Tackle Points" stackId="pts" fill="#F5A623" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Team Win Percentage</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Win rate percentage across league franchises</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamComparison} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="winPct" name="Win %" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Row 3: Scoring Trends, Match Distribution, Best All-Rounders */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1 rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Match Results Distribution</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Home wins vs away wins vs ties</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={resultsDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={4}
                >
                  {resultsDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-1 rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Match Scoring Trends</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Combined match points per fixture</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={scoringTrends} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalPtsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF7A1A" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#FF7A1A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="match" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="TotalPoints"
                  name="Total Match Points"
                  stroke="#FF7A1A"
                  strokeWidth={2}
                  fill="url(#totalPtsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-1 rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07]">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Best All-Rounders</h3>
          </div>
          <div className="p-4 space-y-2.5 flex-1">
            {bestAllRounders.map((p) => {
              const team = teams.find((t) => t.id === p.teamId);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(`/players/${p.id}`)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[#101720] hover:bg-[#1B2735] transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {team && (
                      <TeamCrest
                        shortCode={team.shortCode}
                        primaryColor={team.primaryColor}
                        secondaryColor={team.secondaryColor}
                        size="xs"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F8FAFC] truncate">{p.name}</p>
                      <p className="text-[11px] text-[#94A3B8] tabular-nums">
                        {p.raidPoints} Raid · {p.tacklePoints} Tackle
                      </p>
                    </div>
                  </div>
                  <span className="font-scoreboard text-xl font-bold text-[#FF7A1A] tabular-nums shrink-0">
                    {p.raidPoints + p.tacklePoints}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
