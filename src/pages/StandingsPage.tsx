import { ArrowUpDown, Crown, Search, Trophy } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';

type SortKey = 'rank' | 'played' | 'won' | 'lost' | 'points' | 'scoreDiff';

export const StandingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { standings, activeSeason } = useLeague();

  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortAsc, setSortAsc] = useState(true);

  const leader = standings[0];

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = standings.filter(
      (row) =>
        !q ||
        row.team.name.toLowerCase().includes(q) ||
        row.team.city.toLowerCase().includes(q) ||
        row.team.shortCode.toLowerCase().includes(q)
    );

    return [...filtered].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      return sortAsc ? valA - valB : valB - valA;
    });
  }, [standings, search, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'rank');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">Official League Standings</h2>
          <p className="text-sm text-[#94A3B8] mt-0.5">
            {activeSeason.name} · Top 4 franchises qualify for the Playoffs.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter teams..."
            className="w-full bg-[#151E29] border border-white/[0.08] focus:border-[#FF7A1A] rounded-lg pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
        </div>
      </div>

      {/* League Leader Spotlight */}
      {leader && (
        <section className="rounded-xl bg-[#151E29] border border-[#FF7A1A]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <TeamCrest
              shortCode={leader.team.shortCode}
              primaryColor={leader.team.primaryColor}
              secondaryColor={leader.team.secondaryColor}
              size="lg"
            />
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5A623]">
                <Crown className="w-3.5 h-3.5" />
                <span>Table Toppers · #1 Seed</span>
              </div>
              <h3 className="text-lg font-bold text-[#F8FAFC] mt-0.5">{leader.team.name}</h3>
              <p className="text-xs text-[#94A3B8]">
                {leader.won} Wins · {leader.lost} Losses · Score Diff{' '}
                {leader.scoreDiff > 0 ? `+${leader.scoreDiff}` : leader.scoreDiff}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <span className="text-xs text-[#94A3B8] block">Win Rate</span>
              <span className="font-scoreboard text-2xl font-bold text-[#22C55E] tabular-nums">
                {leader.winPct}%
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#94A3B8] block">League Points</span>
              <span className="font-scoreboard text-3xl font-extrabold text-[#FF7A1A] tabular-nums">
                {leader.points}
              </span>
            </div>
          </div>
        </section>
      )}

      {visibleRows.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No teams found"
          description="Clear the search filter to inspect the complete league leaderboard."
        />
      ) : (
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#101720] border-b border-white/[0.08] text-xs font-medium text-[#94A3B8]">
                  <th className="py-3.5 pl-5 pr-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('rank')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      <span>Rank</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3.5 px-3">Team</th>
                  <th className="py-3.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('played')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      <span>Played</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('won')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      <span>Won</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('lost')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      <span>Lost</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3.5 px-3 text-right">Tied</th>
                  <th className="py-3.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('scoreDiff')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      <span>Score Diff</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3.5 px-3 text-right">Win %</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('points')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      <span>Points</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {visibleRows.map((row) => {
                  const isFirst = row.rank === 1;
                  const isPlayoffZone = row.rank <= 4;
                  return (
                    <tr
                      key={row.team.id}
                      onClick={() => navigate(`/teams/${row.team.id}`)}
                      className={`cursor-pointer transition-colors ${
                        isFirst
                          ? 'bg-[#FF7A1A]/[0.08] hover:bg-[#FF7A1A]/[0.12]'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-3 font-mono text-sm font-bold tabular-nums">
                        <span
                          className={
                            isFirst
                              ? 'text-[#FF7A1A]'
                              : isPlayoffZone
                              ? 'text-[#22C55E]'
                              : 'text-[#94A3B8]'
                          }
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <TeamCrest
                            shortCode={row.team.shortCode}
                            primaryColor={row.team.primaryColor}
                            secondaryColor={row.team.secondaryColor}
                            size="sm"
                          />
                          <div>
                            <p className="font-semibold text-[#F8FAFC]">{row.team.name}</p>
                            <p className="text-xs text-[#94A3B8]">
                              {row.team.city}
                              {isPlayoffZone ? ' · Playoff Zone' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-sm text-[#94A3B8] tabular-nums">
                        {row.played}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-sm font-semibold text-[#22C55E] tabular-nums">
                        {row.won}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-sm text-[#EF4444] tabular-nums">
                        {row.lost}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-sm text-[#94A3B8] tabular-nums">
                        {row.tied}
                      </td>
                      <td
                        className={`py-3.5 px-3 text-right font-mono text-sm font-semibold tabular-nums ${
                          row.scoreDiff >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                        }`}
                      >
                        {row.scoreDiff > 0 ? `+${row.scoreDiff}` : row.scoreDiff}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                        {row.winPct}%
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right font-scoreboard text-xl font-bold text-[#FF7A1A] tabular-nums">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
