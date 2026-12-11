import { Calendar, Eye, MapPin, Plus, Radio } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';
import { Match } from '../types/kabaddi';
import { formatDateTime, formatEventLabel, summarizeMatchEvents } from '../utils/kabaddiFormatters';

export const FixturesPage: React.FC = () => {
  const navigate = useNavigate();
  const { matches, teams, events, players, scheduleMatch } = useLeague();

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UPCOMING' | 'LIVE' | 'COMPLETED'>('ALL');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [detailMatch, setDetailMatch] = useState<Match | null>(null);

  const [form, setForm] = useState({
    homeTeamId: teams[0]?.id ?? '',
    awayTeamId: teams[1]?.id ?? '',
    venue: teams[0]?.homeArena ?? '',
    scheduledAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16),
  });
  const [formError, setFormError] = useState('');

  const filteredMatches = useMemo(() => {
    return [...matches]
      .filter((m) => {
        if (statusFilter === 'UPCOMING' && m.status !== 'SCHEDULED') return false;
        if (statusFilter === 'LIVE' && m.status !== 'LIVE' && m.status !== 'PAUSED') return false;
        if (statusFilter === 'COMPLETED' && m.status !== 'COMPLETED') return false;
        if (teamFilter !== 'ALL' && m.homeTeamId !== teamFilter && m.awayTeamId !== teamFilter) {
          return false;
        }
        if (dateFilter) {
          const matchDay = new Date(m.scheduledAt).toISOString().slice(0, 10);
          if (matchDay !== dateFilter) return false;
        }
        return true;
      })
      .sort((a, b) => b.matchNumber - a.matchNumber);
  }, [matches, statusFilter, teamFilter, dateFilter]);

  const openScheduleModal = () => {
    const h = teams[0];
    const a = teams[1] ?? teams[0];
    setForm({
      homeTeamId: h?.id ?? '',
      awayTeamId: a?.id ?? '',
      venue: h?.homeArena ?? '',
      scheduledAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16),
    });
    setFormError('');
    setScheduleOpen(true);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.homeTeamId || !form.awayTeamId) {
      setFormError('Select both home and away franchises.');
      return;
    }
    if (form.homeTeamId === form.awayTeamId) {
      setFormError('Home and Away teams must be different franchises.');
      return;
    }
    if (!form.venue.trim() || !form.scheduledAt) {
      setFormError('Venue and scheduled date/time are required.');
      return;
    }

    scheduleMatch({
      homeTeamId: form.homeTeamId,
      awayTeamId: form.awayTeamId,
      venue: form.venue,
      scheduledAt: new Date(form.scheduledAt).toISOString(),
    });
    setScheduleOpen(false);
  };

  const detailHome = detailMatch ? teams.find((t) => t.id === detailMatch.homeTeamId) : undefined;
  const detailAway = detailMatch ? teams.find((t) => t.id === detailMatch.awayTeamId) : undefined;
  const detailEvents = useMemo(
    () => (detailMatch ? events.filter((e) => e.matchId === detailMatch.id) : []),
    [events, detailMatch]
  );
  const detailStats = useMemo(() => {
    if (!detailMatch) return null;
    return summarizeMatchEvents(detailEvents, detailMatch.homeTeamId, detailMatch.awayTeamId);
  }, [detailMatch, detailEvents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">Match Fixtures & Schedule</h2>
          <p className="text-sm text-[#94A3B8] mt-0.5">
            Schedule league fixtures, inspect match reports, and launch live scoring.
          </p>
        </div>
        <button
          type="button"
          onClick={openScheduleModal}
          disabled={teams.length < 2}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Match</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#151E29] border border-white/[0.07] rounded-xl p-3.5">
        <div className="flex items-center gap-1 p-1 bg-[#101720] rounded-lg border border-white/[0.06] self-start overflow-x-auto">
          {[
            { id: 'ALL', label: 'All Fixtures' },
            { id: 'LIVE', label: 'Live / Paused' },
            { id: 'UPCOMING', label: 'Upcoming' },
            { id: 'COMPLETED', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-[#FF7A1A] text-white'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter fixtures by team"
            className="bg-[#101720] border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FF7A1A]"
          >
            <option value="ALL">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter fixtures by date"
            className="bg-[#101720] border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FF7A1A]"
          />

          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623]"
            >
              Clear date
            </button>
          )}
        </div>
      </div>

      {/* Fixtures Grid */}
      {filteredMatches.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No fixtures match these filters"
          description="Adjust your team, date, or status filter, or schedule a new match."
          actionLabel="Schedule Match"
          onAction={openScheduleModal}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredMatches.map((m) => {
            const home = teams.find((t) => t.id === m.homeTeamId);
            const away = teams.find((t) => t.id === m.awayTeamId);
            if (!home || !away) return null;

            return (
              <div
                key={m.id}
                className="rounded-xl bg-[#151E29] border border-white/[0.08] hover:border-white/20 transition-colors overflow-hidden flex flex-col justify-between"
              >
                <div className="px-5 py-3 bg-[#101720] border-b border-white/[0.07] flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#F8FAFC] tabular-nums">
                    Match #{m.matchNumber}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#94A3B8] tabular-nums">{formatDateTime(m.scheduledAt)}</span>
                    <span aria-hidden="true" className="text-[#64748B]">
                      ·
                    </span>
                    <span
                      className={`font-semibold ${
                        m.status === 'LIVE'
                          ? 'text-[#22C55E]'
                          : m.status === 'PAUSED'
                          ? 'text-[#F5A623]'
                          : m.status === 'SCHEDULED'
                          ? 'text-[#FF7A1A]'
                          : 'text-[#94A3B8]'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  <div className="grid grid-cols-3 items-center gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <TeamCrest
                        shortCode={home.shortCode}
                        primaryColor={home.primaryColor}
                        secondaryColor={home.secondaryColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#F8FAFC] truncate">{home.name}</p>
                        <p className="text-[11px] text-[#94A3B8]">{home.city}</p>
                      </div>
                    </div>

                    <div className="text-center">
                      {m.status === 'SCHEDULED' ? (
                        <span className="font-scoreboard text-2xl font-bold text-[#94A3B8]">VS</span>
                      ) : (
                        <div className="font-scoreboard text-3xl font-extrabold text-[#F8FAFC] tabular-nums">
                          {m.homeScore} <span className="text-[#64748B] text-xl">–</span> {m.awayScore}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-3 min-w-0 text-right">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#F8FAFC] truncate">{away.name}</p>
                        <p className="text-[11px] text-[#94A3B8]">{away.city}</p>
                      </div>
                      <TeamCrest
                        shortCode={away.shortCode}
                        primaryColor={away.primaryColor}
                        secondaryColor={away.secondaryColor}
                        size="md"
                      />
                    </div>
                  </div>

                  <p className="mt-4 text-xs text-[#94A3B8] flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-[#FF7A1A] shrink-0" />
                    <span className="truncate">{m.venue}</span>
                  </p>
                </div>

                <div className="px-5 py-3 bg-[#101720] border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailMatch(m)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1B2735] hover:bg-[#243447] text-[#F8FAFC] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Match Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(`/match-centre?matchId=${m.id}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white transition-colors"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>{m.status === 'COMPLETED' ? 'View Console' : 'Match Centre'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Match Modal */}
      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule League Fixture"
        subtitle="Select competing franchises, arena venue, and tip-off time."
      >
        <form onSubmit={handleScheduleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/30 text-xs text-[#EF4444]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Home Team</label>
              <select
                value={form.homeTeamId}
                onChange={(e) => {
                  const chosen = teams.find((t) => t.id === e.target.value);
                  setForm({
                    ...form,
                    homeTeamId: e.target.value,
                    venue: chosen?.homeArena ?? form.venue,
                  });
                }}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Away Team</label>
              <select
                value={form.awayTeamId}
                onChange={(e) => setForm({ ...form, awayTeamId: e.target.value })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Arena / Venue</label>
            <input
              type="text"
              required
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="Indoor Stadium"
              className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Date &amp; Start Time
            </label>
            <input
              type="datetime-local"
              required
              value={form.scheduledAt}
              onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
              className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1B2735] text-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white"
            >
              Confirm Fixture
            </button>
          </div>
        </form>
      </Modal>

      {/* Match Details Modal */}
      <Modal
        open={Boolean(detailMatch)}
        onClose={() => setDetailMatch(null)}
        title={detailMatch ? `Match #${detailMatch.matchNumber} · Report` : 'Match Details'}
        subtitle={detailMatch ? `${detailMatch.venue} · ${formatDateTime(detailMatch.scheduledAt)}` : ''}
        maxWidthClass="max-w-2xl"
      >
        {detailMatch && detailHome && detailAway && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#101720] border border-white/[0.07]">
              <div className="flex items-center gap-3">
                <TeamCrest
                  shortCode={detailHome.shortCode}
                  primaryColor={detailHome.primaryColor}
                  secondaryColor={detailHome.secondaryColor}
                  size="md"
                />
                <span className="font-bold text-[#F8FAFC]">{detailHome.name}</span>
              </div>
              <div className="font-scoreboard text-4xl font-extrabold text-[#F8FAFC] tabular-nums">
                {detailMatch.homeScore} – {detailMatch.awayScore}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-[#F8FAFC]">{detailAway.name}</span>
                <TeamCrest
                  shortCode={detailAway.shortCode}
                  primaryColor={detailAway.primaryColor}
                  secondaryColor={detailAway.secondaryColor}
                  size="md"
                />
              </div>
            </div>

            {detailStats && (
              <div className="grid grid-cols-4 gap-3 text-center">
                {[
                  { label: 'Raid Pts', h: detailStats.home.raidPoints, a: detailStats.away.raidPoints },
                  { label: 'Tackle Pts', h: detailStats.home.tacklePoints, a: detailStats.away.tacklePoints },
                  { label: 'Bonus Pts', h: detailStats.home.bonusPoints, a: detailStats.away.bonusPoints },
                  { label: 'All-Out Pts', h: detailStats.home.allOutPoints, a: detailStats.away.allOutPoints },
                ].map((s) => (
                  <div key={s.label} className="p-2.5 rounded-lg bg-[#101720] border border-white/[0.06]">
                    <span className="text-[11px] text-[#94A3B8] block">{s.label}</span>
                    <span className="font-mono text-sm font-bold text-[#F8FAFC] tabular-nums">
                      {s.h} / {s.a}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div>
              <h4 className="text-xs font-semibold text-[#94A3B8] mb-2">
                Recorded Match Events ({detailEvents.length})
              </h4>
              <div className="max-h-56 overflow-y-auto space-y-2">
                {detailEvents.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-4 text-center">
                    No play-by-play events logged for this match.
                  </p>
                ) : (
                  detailEvents.map((ev) => {
                    const p = ev.playerId ? players.find((pl) => pl.id === ev.playerId) : null;
                    return (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#101720] text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#F8FAFC]">
                            {formatEventLabel(ev.eventType)}
                          </span>
                          {p && <span className="text-[#FF7A1A]"> · {p.name}</span>}
                          <p className="text-[#94A3B8] truncate">{ev.description}</p>
                        </div>
                        <span className="font-mono font-bold text-[#22C55E] tabular-nums shrink-0">
                          +{ev.points}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setDetailMatch(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1B2735] text-[#F8FAFC]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = detailMatch.id;
                  setDetailMatch(null);
                  navigate(`/match-centre?matchId=${id}`);
                }}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white"
              >
                Open in Match Centre
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
