import { Clock, Flag, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';
import { KabaddiEventType } from '../types/kabaddi';
import { formatDateTime, formatEventLabel } from '../utils/kabaddiFormatters';

const EVENT_TYPES: KabaddiEventType[] = [
  'SUCCESSFUL_RAID',
  'BONUS_POINT',
  'SUCCESSFUL_TACKLE',
  'ALL_OUT',
  'SUPER_RAID',
  'EMPTY_RAID',
  'UNSUCCESSFUL_RAID',
];

function getEventIcon(type: KabaddiEventType) {
  switch (type) {
    case 'SUCCESSFUL_RAID':
      return Swords;
    case 'BONUS_POINT':
      return Zap;
    case 'SUCCESSFUL_TACKLE':
      return Shield;
    case 'ALL_OUT':
      return Flag;
    case 'SUPER_RAID':
      return Sparkles;
    default:
      return Clock;
  }
}

export const MatchHistoryPage: React.FC = () => {
  const { events, matches, teams, players } = useLeague();

  const [matchFilter, setMatchFilter] = useState<string>('ALL');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [eventFilter, setEventFilter] = useState<string>('ALL');

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (matchFilter !== 'ALL' && ev.matchId !== matchFilter) return false;
      if (teamFilter !== 'ALL' && ev.teamId !== teamFilter) return false;
      if (eventFilter !== 'ALL' && ev.eventType !== eventFilter) return false;
      return true;
    });
  }, [events, matchFilter, teamFilter, eventFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">Match Event History</h2>
          <p className="text-sm text-[#94A3B8] mt-0.5">
            Chronological raid, tackle, and all-out audit log across all league matches.
          </p>
        </div>
        <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
          {filteredEvents.length} events shown
        </span>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#151E29] border border-white/[0.07] rounded-xl p-3.5">
        <select
          value={matchFilter}
          onChange={(e) => setMatchFilter(e.target.value)}
          aria-label="Filter history by match"
          className="bg-[#101720] border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FF7A1A]"
        >
          <option value="ALL">All Matches</option>
          {matches.map((m) => {
            const h = teams.find((t) => t.id === m.homeTeamId)?.shortCode ?? 'HOM';
            const a = teams.find((t) => t.id === m.awayTeamId)?.shortCode ?? 'AWY';
            return (
              <option key={m.id} value={m.id}>
                Match #{m.matchNumber} · {h} vs {a}
              </option>
            );
          })}
        </select>

        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          aria-label="Filter history by team"
          className="bg-[#101720] border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FF7A1A]"
        >
          <option value="ALL">All Teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          aria-label="Filter history by event type"
          className="bg-[#101720] border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FF7A1A]"
        >
          <option value="ALL">All Event Types</option>
          {EVENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {formatEventLabel(type)}
            </option>
          ))}
        </select>
      </div>

      {/* Vertical Chronological Timeline */}
      {filteredEvents.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No scoring events found"
          description="Try clearing your filters or record scoring plays in the Live Match Centre."
        />
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-4">
          <div
            className="absolute left-2.5 sm:left-3.5 top-2 bottom-2 w-px bg-white/10"
            aria-hidden="true"
          />

          {filteredEvents.map((ev) => {
            const Icon = getEventIcon(ev.eventType);
            const team = teams.find((t) => t.id === ev.teamId);
            const player = ev.playerId ? players.find((p) => p.id === ev.playerId) : null;
            const match = matches.find((m) => m.id === ev.matchId);
            const home = match ? teams.find((t) => t.id === match.homeTeamId) : undefined;
            const away = match ? teams.find((t) => t.id === match.awayTeamId) : undefined;

            return (
              <div key={ev.id} className="relative">
                <div className="absolute -left-6 sm:-left-8 top-4 w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-[#151E29] border border-[#FF7A1A]/60 flex items-center justify-center text-[#FF7A1A]">
                  <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>

                <div className="rounded-xl bg-[#151E29] border border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    {team && (
                      <TeamCrest
                        shortCode={team.shortCode}
                        primaryColor={team.primaryColor}
                        secondaryColor={team.secondaryColor}
                        size="sm"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#F8FAFC]">
                          {formatEventLabel(ev.eventType)}
                        </span>
                        <span className="text-[#64748B]">·</span>
                        <span className="text-[#FF7A1A] font-medium">
                          {team?.name ?? 'Team'}
                        </span>
                        {player && (
                          <>
                            <span className="text-[#64748B]">·</span>
                            <span className="text-[#F8FAFC]">
                              #{player.jerseyNumber} {player.name}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-sm text-[#94A3B8] mt-1">{ev.description}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B] mt-1.5 tabular-nums">
                        {match && (
                          <span>
                            Match #{match.matchNumber} ({home?.shortCode ?? 'HOM'} vs{' '}
                            {away?.shortCode ?? 'AWY'})
                          </span>
                        )}
                        <span>·</span>
                        <span>
                          {ev.half === 'FIRST_HALF' ? '1st Half' : '2nd Half'} {ev.matchClock}
                        </span>
                        <span>·</span>
                        <span>{formatDateTime(ev.timestamp)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center sm:flex-col sm:items-end justify-between shrink-0">
                    <span
                      className={`font-scoreboard text-2xl font-extrabold tabular-nums ${
                        ev.points > 0 ? 'text-[#22C55E]' : 'text-[#64748B]'
                      }`}
                    >
                      {ev.points > 0 ? `+${ev.points} PTS` : '0 PTS'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
