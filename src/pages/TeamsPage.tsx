import { Edit2, MapPin, Plus, Search, Shield, Trash2, UserCheck, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';
import { CreateTeamInput, Team } from '../types/kabaddi';

const COLOR_PRESETS = [
  { label: 'Blaze Orange', primary: '#FF7A1A', secondary: '#F5A623' },
  { label: 'Steel Blue', primary: '#38BDF8', secondary: '#0284C7' },
  { label: 'Crimson Red', primary: '#EF4444', secondary: '#F59E0B' },
  { label: 'Emerald Green', primary: '#22C55E', secondary: '#16A34A' },
  { label: 'Royal Pink', primary: '#EC4899', secondary: '#F472B6' },
  { label: 'Gold Amber', primary: '#F5A623', secondary: '#F97316' },
];

export const TeamsPage: React.FC = () => {
  const navigate = useNavigate();
  const { teams, players, addTeam, updateTeam, deleteTeam } = useLeague();

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'top4' | 'winning'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [confirmDeleteTeam, setConfirmDeleteTeam] = useState<Team | null>(null);

  const [form, setForm] = useState<CreateTeamInput & {
    matchesPlayed: number;
    wins: number;
    losses: number;
    leaguePoints: number;
  }>({
    name: '',
    shortCode: '',
    city: '',
    coach: '',
    primaryColor: '#FF7A1A',
    secondaryColor: '#F5A623',
    homeArena: '',
    foundedYear: 2026,
    matchesPlayed: 0,
    wins: 0,
    losses: 0,
    leaguePoints: 0,
  });
  const [formError, setFormError] = useState('');

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...teams].sort((a, b) => b.leaguePoints - a.leaguePoints);
    const top4Ids = new Set(sorted.slice(0, 4).map((t) => t.id));

    return sorted.filter((team) => {
      const matchesSearch =
        !q ||
        team.name.toLowerCase().includes(q) ||
        team.city.toLowerCase().includes(q) ||
        team.coach.toLowerCase().includes(q) ||
        team.shortCode.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (filterMode === 'top4') return top4Ids.has(team.id);
      if (filterMode === 'winning') return team.wins > team.losses;
      return true;
    });
  }, [teams, search, filterMode]);

  const openCreateModal = () => {
    setEditingTeam(null);
    setForm({
      name: '',
      shortCode: '',
      city: '',
      coach: '',
      primaryColor: '#FF7A1A',
      secondaryColor: '#F5A623',
      homeArena: '',
      foundedYear: 2026,
      matchesPlayed: 0,
      wins: 0,
      losses: 0,
      leaguePoints: 0,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (team: Team) => {
    setEditingTeam(team);
    setForm({
      name: team.name,
      shortCode: team.shortCode,
      city: team.city,
      coach: team.coach,
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      homeArena: team.homeArena,
      foundedYear: team.foundedYear,
      matchesPlayed: team.matchesPlayed,
      wins: team.wins,
      losses: team.losses,
      leaguePoints: team.leaguePoints,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.shortCode.trim() || !form.city.trim() || !form.coach.trim()) {
      setFormError('Team name, short code, city, and head coach are required.');
      return;
    }

    if (editingTeam) {
      updateTeam(editingTeam.id, {
        name: form.name.trim(),
        shortCode: form.shortCode.trim().toUpperCase().slice(0, 4),
        city: form.city.trim(),
        coach: form.coach.trim(),
        primaryColor: form.primaryColor,
        secondaryColor: form.secondaryColor,
        homeArena: form.homeArena.trim() || `${form.city.trim()} Indoor Arena`,
        foundedYear: Number(form.foundedYear) || 2026,
        matchesPlayed: Math.max(0, Number(form.matchesPlayed)),
        wins: Math.max(0, Number(form.wins)),
        losses: Math.max(0, Number(form.losses)),
        leaguePoints: Math.max(0, Number(form.leaguePoints)),
      });
    } else {
      addTeam({
        name: form.name,
        shortCode: form.shortCode,
        city: form.city,
        coach: form.coach,
        primaryColor: form.primaryColor,
        secondaryColor: form.secondaryColor,
        homeArena: form.homeArena || `${form.city.trim()} Indoor Arena`,
        foundedYear: Number(form.foundedYear) || 2026,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">Franchise Directory</h2>
          <p className="text-sm text-[#94A3B8] mt-0.5">
            Manage registered Kabaddi franchises, coaching staff, and squad rosters.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Team</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#151E29] border border-white/[0.07] rounded-xl p-3.5">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by team, city, or coach..."
            className="w-full bg-[#101720] border border-white/[0.08] focus:border-[#FF7A1A] rounded-lg pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#101720] rounded-lg border border-white/[0.06] self-start md:self-auto">
          {[
            { id: 'all', label: 'All Teams' },
            { id: 'top4', label: 'Top 4' },
            { id: 'winning', label: 'Winning Record' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as 'all' | 'top4' | 'winning')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filterMode === tab.id
                  ? 'bg-[#FF7A1A] text-white'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Teams Grid */}
      {filteredTeams.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="No teams match your filters"
          description="Try clearing the search query or register a new Kabaddi franchise for this season."
          actionLabel="Add Team"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTeams.map((team) => {
            const squadSize = players.filter((p) => p.teamId === team.id).length;
            return (
              <div
                key={team.id}
                className="rounded-xl bg-[#151E29] border border-white/[0.08] hover:border-white/20 transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <TeamCrest
                        shortCode={team.shortCode}
                        primaryColor={team.primaryColor}
                        secondaryColor={team.secondaryColor}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#F8FAFC] truncate">{team.name}</h3>
                        <p className="text-xs text-[#94A3B8] flex items-center gap-1 mt-0.5 truncate">
                          <MapPin className="w-3 h-3 shrink-0 text-[#FF7A1A]" />
                          <span>{team.city}</span>
                          <span aria-hidden="true">·</span>
                          <span>{team.shortCode}</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-scoreboard text-2xl font-bold text-[#FF7A1A] tabular-nums leading-none">
                        {team.leaguePoints}
                      </span>
                      <span className="block text-[11px] text-[#94A3B8] mt-0.5">League Pts</span>
                    </div>
                  </div>

                  {/* Coach & Squad Meta */}
                  <div className="mt-4 pt-3.5 border-t border-white/[0.06] grid grid-cols-2 gap-3 text-xs">
                    <div className="flex items-center gap-2 text-[#94A3B8] min-w-0">
                      <UserCheck className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                      <span className="truncate">Coach: {team.coach}</span>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 text-[#94A3B8] tabular-nums">
                      <Users className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                      <span>{squadSize} Squad Players</span>
                    </div>
                  </div>

                  {/* Match Record Stats */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-[#101720] rounded-lg p-3 border border-white/[0.05]">
                    <div>
                      <span className="block text-[11px] text-[#94A3B8]">Played</span>
                      <span className="font-mono text-sm font-bold text-[#F8FAFC] tabular-nums mt-0.5 block">
                        {team.matchesPlayed}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#94A3B8]">Wins</span>
                      <span className="font-mono text-sm font-bold text-[#22C55E] tabular-nums mt-0.5 block">
                        {team.wins}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#94A3B8]">Losses</span>
                      <span className="font-mono text-sm font-bold text-[#EF4444] tabular-nums mt-0.5 block">
                        {team.losses}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-5 py-3 bg-[#101720] border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/teams/${team.id}`)}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1B2735] hover:bg-[#FF7A1A] text-[#F8FAFC] transition-colors whitespace-nowrap"
                  >
                    View Squad
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(team)}
                      className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
                      aria-label={`Edit ${team.name}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteTeam(team)}
                      className="p-2 rounded-lg text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
                      aria-label={`Delete ${team.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Team Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTeam ? `Edit ${editingTeam.name}` : 'Register New Franchise'}
        subtitle="Configure franchise identity, coaching leadership, and colors."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/30 text-xs text-[#EF4444]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Team Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Telugu Titans"
                className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Code (3-4 chars)</label>
              <input
                type="text"
                required
                maxLength={4}
                value={form.shortCode}
                onChange={(e) => setForm({ ...form, shortCode: e.target.value.toUpperCase() })}
                placeholder="TEL"
                className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC] uppercase focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">City</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Hyderabad"
                className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Head Coach</label>
              <input
                type="text"
                required
                value={form.coach}
                onChange={(e) => setForm({ ...form, coach: e.target.value })}
                placeholder="Krishan Kumar Hooda"
                className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Home Arena</label>
            <input
              type="text"
              value={form.homeArena}
              onChange={(e) => setForm({ ...form, homeArena: e.target.value })}
              placeholder="Gachibowli Indoor Stadium"
              className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-2">Franchise Palette</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((preset) => {
                const active = form.primaryColor === preset.primary;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setForm({ ...form, primaryColor: preset.primary, secondaryColor: preset.secondary })
                    }
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                      active
                        ? 'border-[#FF7A1A] bg-[#FF7A1A]/15 text-[#F8FAFC]'
                        : 'border-white/10 bg-[#101720] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: preset.primary }}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {editingTeam && (
            <div className="grid grid-cols-4 gap-3 pt-2 border-t border-white/[0.06]">
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">Played</label>
                <input
                  type="number"
                  min={0}
                  value={form.matchesPlayed}
                  onChange={(e) => setForm({ ...form, matchesPlayed: Number(e.target.value) })}
                  className="w-full bg-[#101720] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-mono text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">Wins</label>
                <input
                  type="number"
                  min={0}
                  value={form.wins}
                  onChange={(e) => setForm({ ...form, wins: Number(e.target.value) })}
                  className="w-full bg-[#101720] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-mono text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">Losses</label>
                <input
                  type="number"
                  min={0}
                  value={form.losses}
                  onChange={(e) => setForm({ ...form, losses: Number(e.target.value) })}
                  className="w-full bg-[#101720] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-mono text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">Points</label>
                <input
                  type="number"
                  min={0}
                  value={form.leaguePoints}
                  onChange={(e) => setForm({ ...form, leaguePoints: Number(e.target.value) })}
                  className="w-full bg-[#101720] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-mono text-[#F8FAFC]"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1B2735] text-[#F8FAFC] hover:bg-[#233244] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white transition-colors"
            >
              {editingTeam ? 'Save Changes' : 'Create Team'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmDeleteTeam)}
        onClose={() => setConfirmDeleteTeam(null)}
        onConfirm={() => {
          if (confirmDeleteTeam) deleteTeam(confirmDeleteTeam.id);
        }}
        title="Delete Franchise"
        message={`Are you sure you want to delete ${confirmDeleteTeam?.name ?? 'this team'}? All registered players and scheduled fixtures associated with this franchise will also be removed.`}
        confirmLabel="Delete Team"
      />
    </div>
  );
};
