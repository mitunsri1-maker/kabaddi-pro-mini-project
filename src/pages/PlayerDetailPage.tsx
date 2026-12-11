import { ArrowLeft, Award, Flame, Shield, Trophy, User } from 'lucide-react';
import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../components/EmptyState';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';
import { formatEventLabel, formatRelativeTime } from '../utils/kabaddiFormatters';

export const PlayerDetailPage: React.FC = () => {
  const { playerId } = useParams<{ playerId: string }>();
  const navigate = useNavigate();
  const { players, teams, events } = useLeague();

  const player = players.find((p) => p.id === playerId);
  const team = player ? teams.find((t) => t.id === player.teamId) : undefined;

  const rankings = useMemo(() => {
    if (!player) return { totalRank: 0, raidRank: 0, tackleRank: 0 };
    const byTotal = [...players].sort((a, b) => b.raidPoints + b.tacklePoints - (a.raidPoints + a.tacklePoints));
    const byRaid = [...players].sort((a, b) => b.raidPoints - a.raidPoints);
    const byTackle = [...players].sort((a, b) => b.tacklePoints - a.tacklePoints);
    return {
      totalRank: byTotal.findIndex((p) => p.id === player.id) + 1,
      raidRank: byRaid.findIndex((p) => p.id === player.id) + 1,
      tackleRank: byTackle.findIndex((p) => p.id === player.id) + 1,
    };
  }, [players, player]);

  const playerEvents = useMemo(
    () => events.filter((e) => e.playerId === playerId).slice(0, 10),
    [events, playerId]
  );

  if (!player) {
    return (
      <EmptyState
        icon={User}
        title="Athlete not found"
        description="This player profile is not available in the selected season."
        actionLabel="Back to Players"
        onAction={() => navigate('/players')}
      />
    );
  }

  const totalPoints = player.raidPoints + player.tacklePoints;
  const avgPerMatch = player.matchesPlayed > 0 ? (totalPoints / player.matchesPlayed).toFixed(1) : '0.0';

  const splitData = [
    { name: 'Raid Points', value: player.raidPoints || 0, color: '#FF7A1A' },
    { name: 'Tackle Points', value: player.tacklePoints || 0, color: '#F5A623' },
  ];

  const milestoneData = [
    { metric: 'Raid Pts', value: player.raidPoints },
    { metric: 'Tackle Pts', value: player.tacklePoints },
    { metric: 'Super Raids', value: player.superRaids * 3 },
    { metric: 'Super 10s', value: player.superTens * 10 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/players"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Athletes</span>
        </Link>
        {team && (
          <Link
            to={`/teams/${team.id}`}
            className="text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623] transition-colors"
          >
            View {team.name} Squad →
          </Link>
        )}
      </div>

      {/* Athlete Broadcast Header */}
      <section className="rounded-xl bg-[#151E29] border border-white/[0.08] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-xl bg-[#101720] border border-white/10 flex flex-col items-center justify-center shrink-0">
              <span className="text-[10px] font-medium text-[#94A3B8]">JERSEY</span>
              <span className="font-scoreboard text-4xl font-extrabold text-[#FF7A1A] tabular-nums leading-none mt-0.5">
                {player.jerseyNumber}
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                <span className="font-semibold text-[#FF7A1A]">{player.position}</span>
                <span aria-hidden="true">·</span>
                <span>{player.nationality}</span>
                <span aria-hidden="true">·</span>
                <span>Age {player.age}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-1">{player.name}</h2>
              {team && (
                <div className="flex items-center gap-2 mt-2">
                  <TeamCrest
                    shortCode={team.shortCode}
                    primaryColor={team.primaryColor}
                    secondaryColor={team.secondaryColor}
                    size="xs"
                  />
                  <span className="text-sm font-medium text-[#F8FAFC]">{team.name}</span>
                </div>
              )}
            </div>
          </div>

          {/* Ranking Indicators */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-[#101720] border border-white/[0.06] px-4 py-3 text-center">
              <span className="block text-[11px] text-[#94A3B8]">Overall Rank</span>
              <span className="font-scoreboard text-2xl font-bold text-[#F8FAFC] tabular-nums mt-0.5 block">
                #{rankings.totalRank}
              </span>
            </div>
            <div className="rounded-lg bg-[#101720] border border-white/[0.06] px-4 py-3 text-center">
              <span className="block text-[11px] text-[#94A3B8]">Raid Rank</span>
              <span className="font-scoreboard text-2xl font-bold text-[#FF7A1A] tabular-nums mt-0.5 block">
                #{rankings.raidRank}
              </span>
            </div>
            <div className="rounded-lg bg-[#101720] border border-white/[0.06] px-4 py-3 text-center">
              <span className="block text-[11px] text-[#94A3B8]">Tackle Rank</span>
              <span className="font-scoreboard text-2xl font-bold text-[#F5A623] tabular-nums mt-0.5 block">
                #{rankings.tackleRank}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stat Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Points', value: totalPoints, icon: Trophy, accent: 'text-[#F8FAFC]' },
          { label: 'Raid Points', value: player.raidPoints, icon: Flame, accent: 'text-[#FF7A1A]' },
          { label: 'Tackle Points', value: player.tacklePoints, icon: Shield, accent: 'text-[#F5A623]' },
          { label: 'Avg Points / Match', value: avgPerMatch, icon: Award, accent: 'text-[#22C55E]' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl bg-[#151E29] border border-white/[0.08] p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>{card.label}</span>
                <Icon className={`w-4 h-4 ${card.accent}`} />
              </div>
              <p className={`font-scoreboard text-3xl font-bold tabular-nums mt-2 ${card.accent}`}>
                {card.value}
              </p>
            </div>
          );
        })}
      </section>

      {/* Performance Charts + Event Log */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Scoring Composition</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Raid vs Tackle point share</p>
          <div className="h-56">
            {totalPoints === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#94A3B8]">
                No points recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={splitData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {splitData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101720',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex items-center justify-center gap-6 text-xs mt-2">
            <span className="flex items-center gap-1.5 text-[#F8FAFC]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A1A]" />
              Raid ({player.raidPoints})
            </span>
            <span className="flex items-center gap-1.5 text-[#F8FAFC]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F5A623]" />
              Tackle ({player.tacklePoints})
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Performance Output</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Points & milestone volume</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={milestoneData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="metric" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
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
                <Bar dataKey="value" fill="#FF7A1A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07]">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Recent Scoring Logs</h3>
          </div>
          <div className="p-4 space-y-3 flex-1 overflow-y-auto max-h-72">
            {playerEvents.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-8 text-center">
                No individual match events logged yet. Score this athlete in the Live Match Centre to populate events.
              </p>
            ) : (
              playerEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="pb-3 border-b border-white/[0.05] last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#FF7A1A]">
                      {formatEventLabel(ev.eventType)} {ev.points > 0 ? `(+${ev.points})` : ''}
                    </span>
                    <span className="text-[#64748B] tabular-nums">{formatRelativeTime(ev.timestamp)}</span>
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-1">{ev.description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
