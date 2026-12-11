import { Edit2, Eye, Plus, Search, Trash2, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { TeamCrest } from '../components/TeamCrest';
import { useLeague } from '../context/LeagueContext';
import { Player, PlayerRole } from '../types/kabaddi';

export const PlayersPage: React.FC = () => {
  const navigate = useNavigate();
  const { players, teams, addPlayer, updatePlayer, deletePlayer } = useLeague();

  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [positionFilter, setPositionFilter] = useState<string>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [confirmDeletePlayer, setConfirmDeletePlayer] = useState<Player | null>(null);

  const [form, setForm] = useState({
    teamId: teams[0]?.id ?? '',
    name: '',
    jerseyNumber: 7,
    position: 'Raider' as PlayerRole,
    nationality: 'India',
    age: 24,
    matchesPlayed: 0,
    raidPoints: 0,
    tacklePoints: 0,
  });
  const [formError, setFormError] = useState('');

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...players]
      .filter((p) => {
        if (teamFilter !== 'ALL' && p.teamId !== teamFilter) return false;
        if (positionFilter !== 'ALL' && p.position !== positionFilter) return false;
        if (!q) return true;
        const team = teams.find((t) => t.id === p.teamId);
        return (
          p.name.toLowerCase().includes(q) ||
          String(p.jerseyNumber).includes(q) ||
          (team?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.raidPoints + b.tacklePoints - (a.raidPoints + a.tacklePoints));
  }, [players, teams, search, teamFilter, positionFilter]);

  const openCreateModal = () => {
    setEditingPlayer(null);
    setForm({
      teamId: teams[0]?.id ?? '',
      name: '',
      jerseyNumber: 7,
      position: 'Raider',
      nationality: 'India',
      age: 24,
      matchesPlayed: 0,
      raidPoints: 0,
      tacklePoints: 0,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (player: Player) => {
    setEditingPlayer(player);
    setForm({
      teamId: player.teamId,
      name: player.name,
      jerseyNumber: player.jerseyNumber,
      position: player.position,
      nationality: player.nationality,
      age: player.age,
      matchesPlayed: player.matchesPlayed,
      raidPoints: player.raidPoints,
      tacklePoints: player.tacklePoints,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.teamId) {
      setFormError('Player name and franchise assignment are required.');
      return;
    }

    if (editingPlayer) {
      updatePlayer(editingPlayer.id, {
        teamId: form.teamId,
        name: form.name.trim(),
        jerseyNumber: Math.max(0, Number(form.jerseyNumber)),
        position: form.position,
        nationality: form.nationality.trim() || 'India',
        age: Math.max(16, Number(form.age) || 24),
        matchesPlayed: Math.max(0, Number(form.matchesPlayed)),
        raidPoints: Math.max(0, Number(form.raidPoints)),
        tacklePoints: Math.max(0, Number(form.tacklePoints)),
      });
    } else {
      addPlayer({
        teamId: form.teamId,
        name: form.name,
        jerseyNumber: Math.max(0, Number(form.jerseyNumber)),
        position: form.position,
        nationality: form.nationality,
        age: Math.max(16, Number(form.age) || 24),
        matchesPlayed: Math.max(0, Number(form.matchesPlayed)),
        raidPoints: Math.max(0, Number(form.raidPoints)),
        tacklePoints: Math.max(0, Number(form.tacklePoints)),
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">Athlete Registry</h2>
          <p className="text-sm text-[#94A3B8] mt-0.5">
            Track player registrations, jersey assignments, raid efficiency, and tackle output.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={teams.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Player</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#151E29] border border-white/[0.07] rounded-xl p-3.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player name or #jersey..."
              className="w-full bg-[#101720] border border-white/[0.08] focus:border-[#FF7A1A] rounded-lg pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
            />
          </div>

          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter players by team"
            className="bg-[#101720] border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FF7A1A]"
          >
            <option value="ALL">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Position Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-[#101720] rounded-lg border border-white/[0.06] self-start lg:self-auto overflow-x-auto">
          {(['ALL', 'Raider', 'Defender', 'All-Rounder'] as const).map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => setPositionFilter(pos)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                positionFilter === pos
                  ? 'bg-[#FF7A1A] text-white'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {pos === 'ALL' ? 'All Roles' : pos}
            </button>
          ))}
        </div>
      </div>

      {/* Players Table */}
      {filteredPlayers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No players found"
          description="Adjust your search or team/position filters, or register a new Kabaddi athlete."
          actionLabel="Register Player"
          onAction={openCreateModal}
        />
      ) : (
        <div className="rounded-xl bg-[#151E29] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#101720] border-b border-white/[0.07] text-xs font-medium text-[#94A3B8]">
                  <th className="py-3 pl-5 pr-3">Jersey</th>
                  <th className="py-3 px-3">Athlete</th>
                  <th className="py-3 px-3">Team</th>
                  <th className="py-3 px-3">Position</th>
                  <th className="py-3 px-3 text-right">Matches</th>
                  <th className="py-3 px-3 text-right">Raid Pts</th>
                  <th className="py-3 px-3 text-right">Tackle Pts</th>
                  <th className="py-3 px-3 text-right">Total Pts</th>
                  <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {filteredPlayers.map((player) => {
                  const team = teams.find((t) => t.id === player.teamId);
                  const total = player.raidPoints + player.tacklePoints;
                  return (
                    <tr
                      key={player.id}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3 font-mono text-xs font-semibold text-[#94A3B8] tabular-nums">
                        #{player.jerseyNumber}
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/players/${player.id}`)}
                          className="font-semibold text-[#F8FAFC] hover:text-[#FF7A1A] transition-colors text-left"
                        >
                          {player.name}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        {team ? (
                          <div className="flex items-center gap-2">
                            <TeamCrest
                              shortCode={team.shortCode}
                              primaryColor={team.primaryColor}
                              secondaryColor={team.secondaryColor}
                              size="xs"
                            />
                            <span className="text-xs text-[#F8FAFC] whitespace-nowrap">{team.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-[#64748B]">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#94A3B8]">{player.position}</td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                        {player.matchesPlayed}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#FF7A1A] tabular-nums">
                        {player.raidPoints}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#F5A623] tabular-nums">
                        {player.tacklePoints}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-bold text-[#F8FAFC] tabular-nums">
                        {total}
                      </td>
                      <td className="py-3 pl-3 pr-5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/players/${player.id}`)}
                            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
                            aria-label={`View ${player.name} profile`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(player)}
                            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
                            aria-label={`Edit ${player.name}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePlayer(player)}
                            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
                            aria-label={`Delete ${player.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Register / Edit Player Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPlayer ? `Edit Athlete · ${editingPlayer.name}` : 'Register New Athlete'}
        subtitle="Assign jersey number, franchise, and role."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/30 text-xs text-[#EF4444]">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Arjun Deshwal"
              className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Team</label>
              <select
                required
                value={form.teamId}
                onChange={(e) => setForm({ ...form, teamId: e.target.value })}
                className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Position</label>
              <select
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value as PlayerRole })}
                className="w-full bg-[#101720] border border-white/10 focus:border-[#FF7A1A] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
              >
                <option value="Raider">Raider</option>
                <option value="Defender">Defender</option>
                <option value="All-Rounder">All-Rounder</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Jersey #</label>
              <input
                type="number"
                min={0}
                max={99}
                value={form.jerseyNumber}
                onChange={(e) => setForm({ ...form, jerseyNumber: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Age</label>
              <input
                type="number"
                min={16}
                max={45}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Nationality</label>
              <input
                type="text"
                value={form.nationality}
                onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/[0.06]">
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Matches</label>
              <input
                type="number"
                min={0}
                value={form.matchesPlayed}
                onChange={(e) => setForm({ ...form, matchesPlayed: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Raid Pts</label>
              <input
                type="number"
                min={0}
                value={form.raidPoints}
                onChange={(e) => setForm({ ...form, raidPoints: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Tackle Pts</label>
              <input
                type="number"
                min={0}
                value={form.tacklePoints}
                onChange={(e) => setForm({ ...form, tacklePoints: Number(e.target.value) })}
                className="w-full bg-[#101720] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-mono text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1B2735] text-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF7A1A] hover:bg-[#EA6A0E] text-white"
            >
              {editingPlayer ? 'Save Player' : 'Register Player'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeletePlayer)}
        onClose={() => setConfirmDeletePlayer(null)}
        onConfirm={() => {
          if (confirmDeletePlayer) deletePlayer(confirmDeletePlayer.id);
        }}
        title="Remove Athlete"
        message={`Remove ${confirmDeletePlayer?.name ?? 'this player'} from the league roster?`}
        confirmLabel="Remove Player"
      />
    </div>
  );
};
