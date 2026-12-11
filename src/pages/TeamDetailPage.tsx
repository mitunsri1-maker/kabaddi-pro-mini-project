import { ArrowLeft, Calendar, MapPin, Plus, Trophy, UserCheck, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';
import { PlayerRole } from '../types/kabaddi';
import { formatDateTime } from '../utils/kabaddiFormatters';

export const TeamDetailPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { teams, players, matches, standings, addPlayer } = useLeague();

  const team = teams.find((t) => t.id === teamId);
  const standing = standings.find((s) => s.team.id === teamId);

  const squad = useMemo(
    () =>
      players
        .filter((p) => p.teamId === teamId)
        .sort((a, b) => b.raidPoints + b.tacklePoints - (a.raidPoints + a.tacklePoints)),
    [players, teamId]
  );

  const teamMatches = useMemo(
    () =>
      matches
        .filter((m) => m.homeTeamId === teamId || m.awayTeamId === teamId)
        .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()),
    [matches, teamId]
  );

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [playerForm, setPlayerForm] = useState({
    name: '',
    jerseyNumber: 1,
    position: 'Raider' as PlayerRole,
    nationality: 'India',
    age: 24,
  });

  if (!team) {
    return (
      <EmptyState
        icon={Users}
        title="Team not found"
        description="This franchise may have been removed or belongs to another season."
        actionLabel="Back to Teams"
        onAction={() => navigate('/teams')}
      />
    );
  }

  const chartData = squad.map((p) => ({
    name: p.name.split(' ')[0],
    Raid: p.raidPoints,
    Tackle: p.tacklePoints,
  }));

  const handleRegisterPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerForm.name.trim()) return;
    addPlayer({
      teamId: team.id,
      name: playerForm.name,
      jerseyNumber: Number(playerForm.jerseyNumber) || 1,
      position: playerForm.position,
      nationality: playerForm.nationality,
      age: Number(playerForm.age) || 24,
    });
    setAddModalOpen(false);
    setPlayerForm({ name: '', jerseyNumber: 1, position: 'Raider', nationality: 'India', age: 24 });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/teams"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Teams</span>
        </Link>
        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Squad Player</span>
        </button>
      </div>

      {/* Franchise Identity Header */}
      <section className="rounded-xl bg-[#151E29] border border-white/[0.08] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <TeamCrest
              shortCode={team.shortCode}
              primaryColor={team.primaryColor}
              secondaryColor={team.secondaryColor}
              size="xl"
            />
            <div>
              <div className="flex items-center gap-2.5 text-xs text-[#FF7A1A] font-semibold">
                <span>Rank #{standing?.rank ?? '-'}</span>
                <span aria-hidden="true">·</span>
                <span>Est. {team.foundedYear}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-0.5">{team.name}</h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94A3B8] mt-1.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FF7A1A]" />
                  {team.city} ({team.homeArena})
                </span>
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-[#F5A623]" />
                  Coach: {team.coach}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Played', value: team.matchesPlayed, color: 'text-[#F8FAFC]' },
              { label: 'Wins', value: team.wins, color: 'text-[#22C55E]' },
              { label: 'Losses', value: team.losses, color: 'text-[#EF4444]' },
              {
                label: 'Score Diff',
                value:
                  team.scoreFor - team.scoreAgainst > 0
                    ? `+${team.scoreFor - team.scoreAgainst}`
                    : team.scoreFor - team.scoreAgainst,
                color: team.scoreFor - team.scoreAgainst >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]',
              },
              { label: 'League Pts', value: team.leaguePoints, color: 'text-[#FF7A1A]' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg bg-[#101720] border border-white/[0.06] px-4 py-3 text-center"
              >
                <span className="block text-[11px] text-[#94A3B8]">{stat.label}</span>
                <span className={`font-scoreboard text-2xl font-bold tabular-nums mt-0.5 block ${stat.color}`}>
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Squad Table & Chart */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Active Squad ({squad.length})</h3>
            <span className="text-xs text-[#94A3B8]">Click an athlete for full analytics</span>
          </div>
          {squad.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#94A3B8]">
              No players registered to this franchise yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] font-medium text-[#94A3B8]">
                    <th className="py-2.5 pl-5 pr-2">Jersey</th>
                    <th className="py-2.5 px-3">Player</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3 text-right">Matches</th>
                    <th className="py-2.5 px-3 text-right">Raid Pts</th>
                    <th className="py-2.5 px-3 text-right">Tackle Pts</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-sm">
                  {squad.map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => navigate(`/players/${p.id}`)}
                      className="cursor-pointer hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 pl-5 pr-2 font-mono text-xs text-[#94A3B8] tabular-nums">
                        #{p.jerseyNumber}
                      </td>
                      <td className="py-3 px-3 font-medium text-[#F8FAFC]">{p.name}</td>
                      <td className="py-3 px-3 text-xs text-[#94A3B8]">{p.position}</td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                        {p.matchesPlayed}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#FF7A1A] tabular-nums">
                        {p.raidPoints}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#F5A623] tabular-nums">
                        {p.tacklePoints}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right font-mono text-xs font-bold text-[#F8FAFC] tabular-nums">
                        {p.raidPoints + p.tacklePoints}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Squad Scoring Contribution Chart */}
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-5 flex flex-col">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Squad Scoring Breakdown</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">Raid vs Tackle points by athlete</p>
          <div className="flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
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
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Raid" stackId="a" fill="#FF7A1A" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Tackle" stackId="a" fill="#F5A623" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Team Fixtures & Results */}
      <section className="rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-3.5 bg-[#101720] border-b border-white/[0.07] flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#FF7A1A]" />
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Team Fixtures & Results</h3>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {teamMatches.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#94A3B8]">No fixtures recorded for this franchise.</div>
          ) : (
            teamMatches.map((m) => {
              const home = teams.find((t) => t.id === m.homeTeamId);
              const away = teams.find((t) => t.id === m.awayTeamId);
              return (
                <div
                  key={m.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]"
                >
                  <div>
                    <p className="text-xs text-[#94A3B8] flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#FF7A1A]" />
                      <span>Match #{m.matchNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateTime(m.scheduledAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{m.status}</span>
                    </p>
                    <p className="text-sm font-semibold text-[#F8FAFC] mt-1">
                      {home?.name ?? 'Home'} vs {away?.name ?? 'Away'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-scoreboard text-xl font-bold text-[#F8FAFC] tabular-nums">
                      {m.status === 'SCHEDULED' ? 'vs' : `${m.homeScore} – ${m.awayScore}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`/match-centre?matchId=${m.id}`)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1B2735] hover:bg-[#FF7A1A] text-[#F8FAFC] transition-colors whitespace-nowrap"
                    >
                      Match Centre
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Quick Register Player Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={`Register Player · ${team.shortCode}`}
        subtitle={`Add an athlete directly to ${team.name}`}
      >
        <form onSubmit={handleRegisterPlayer} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Player Name</label>
            <input
              type="text"
              required
              value={playerForm.name}
              onChange={(e) => setPlayerForm({ ...playerForm, name: e.target.value })}
              placeholder="e.g., Akash Shinde"
              className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Jersey #</label>
              <input
                type="number"
                min={0}
                max={99}
                required
                value={playerForm.jerseyNumber}
                onChange={(e) => setPlayerForm({ ...playerForm, jerseyNumber: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Position</label>
              <select
                value={playerForm.position}
                onChange={(e) => setPlayerForm({ ...playerForm, position: e.target.value as PlayerRole })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
              >
                <option value="Raider">Raider</option>
                <option value="Defender">Defender</option>
                <option value="All-Rounder">All-Rounder</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Nationality</label>
              <input
                type="text"
                value={playerForm.nationality}
                onChange={(e) => setPlayerForm({ ...playerForm, nationality: e.target.value })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Age</label>
              <input
                type="number"
                min={16}
                max={45}
                value={playerForm.age}
                onChange={(e) => setPlayerForm({ ...playerForm, age: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1B2735] text-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white"
            >
              Register Player
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
