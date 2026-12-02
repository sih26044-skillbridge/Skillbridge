import React, { useState, useEffect } from 'react';
import { adminService } from '../services/admin.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ConfirmModal } from '../components/ConfirmModal';
import { PaginationControls } from '../components/PaginationControls';
import { useToast } from '../context/ToastContext';
import {
  Tags,
  Plus,
  Search,
  Pencil,
  Check,
  X,
  Trash2,
  GitMerge,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';

const SKILL_CATEGORIES = [
  'General',
  'Programming Language',
  'Frontend',
  'Backend',
  'Database',
  'Cloud & DevOps',
  'Data & AI',
  'Tools & Process',
];

export const AdminSkillsPage = () => {
  const { notify } = useToast();
  const [skills, setSkills] = useState([]);
  const [allCatalogSkills, setAllCatalogSkills] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('name');
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('General');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('General');
  const [busyId, setBusyId] = useState(null);

  const [mergeOpen, setMergeOpen] = useState(false);
  const [sourceSkillId, setSourceSkillId] = useState('');
  const [targetSkillId, setTargetSkillId] = useState('');
  const [merging, setMerging] = useState(false);

  const [confirmState, setConfirmState] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminService.getSkills({
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
        search: searchQuery.trim() || undefined,
        sort: sortBy,
        page,
        limit: 20,
      }),
      adminService.getSkills(),
    ])
      .then(([pagedRes, fullRes]) => {
        if (!active) return;
        const items = Array.isArray(pagedRes) ? pagedRes : pagedRes.items || [];
        setSkills(items);
        setPagination(pagedRes.pagination || null);
        setAnalytics(pagedRes.analytics || null);
        setAllCatalogSkills(Array.isArray(fullRes) ? fullRes : fullRes.items || []);
      })
      .catch((err) => {
        console.error('Failed to load skills:', err);
        if (active) notify('Failed to load skill catalog.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryFilter, searchQuery, sortBy, page, reloadTick, notify]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const created = await adminService.createSkill({
        name: newName.trim(),
        category: newCategory,
      });
      setNewName('');
      notify(`Added skill "${created.name}".`, 'success');
      setReloadTick((t) => t + 1);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to add skill.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (skill) => {
    setEditingId(skill.id);
    setEditName(skill.name);
    setEditCategory(skill.category || 'General');
  };

  const handleSaveEdit = async (skillId) => {
    if (!editName.trim()) {
      notify('Skill name cannot be empty.', 'error');
      return;
    }
    setBusyId(skillId);
    try {
      const updated = await adminService.updateSkill(skillId, {
        name: editName.trim(),
        category: editCategory,
      });
      setEditingId(null);
      notify(`Updated skill "${updated.name}".`, 'success');
      setReloadTick((t) => t + 1);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update skill.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const requestDelete = (skill) => {
    setConfirmState({
      title: `Delete "${skill.name}"?`,
      message: `Deleting "${skill.name}" will also unlink it from ${skill.students_count} student profile(s) and ${skill.jobs_count} job posting(s).`,
      confirmLabel: 'Delete Skill',
      variant: 'danger',
      onConfirm: async () => {
        setBusyId(skill.id);
        try {
          const res = await adminService.deleteSkill(skill.id);
          notify(res.message || 'Skill deleted.', 'success');
          setConfirmState(null);
          setReloadTick((t) => t + 1);
        } catch {
          notify('Failed to delete skill.', 'error');
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const handleMerge = async (e) => {
    e.preventDefault();
    if (!sourceSkillId || !targetSkillId || sourceSkillId === targetSkillId) {
      notify('Select two different skills to merge.', 'error');
      return;
    }
    setMerging(true);
    try {
      const res = await adminService.mergeSkills(sourceSkillId, targetSkillId);
      notify(res.message, 'success');
      setMergeOpen(false);
      setSourceSkillId('');
      setTargetSkillId('');
      setReloadTick((t) => t + 1);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to merge skills.', 'error');
    } finally {
      setMerging(false);
    }
  };

  const categories = ['All', ...new Set([...SKILL_CATEGORIES, ...allCatalogSkills.map((s) => s.category || 'General')])];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">Skill Catalog &amp; Demand Insights</h1>
          <p className="text-sm text-slate-600">
            Curate canonical skills, merge duplicates, and track skill supply vs. job market demand.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMergeOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-subtle hover:bg-white/85 text-cyan-800 dark:text-cyan-200 text-xs font-semibold"
          >
            <GitMerge className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Merge Duplicates
          </button>
          <div className="px-3.5 py-2 rounded-full bg-cyan-500/12 border border-cyan-400/55 text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums">
            {analytics?.total_skills ?? allCatalogSkills.length} catalog skills
          </div>
        </div>
      </div>

      {/* Supply vs. Demand Insights */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel p-5 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                Most In-Demand Skills
              </div>
              <span className="text-[11px] text-slate-500">{analytics.unused_skills_count} unused</span>
            </div>
            {analytics.top_demanded?.length === 0 ? (
              <p className="text-xs text-slate-400">No job skill demand recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {analytics.top_demanded.map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{s.name}</span>
                    <span className="text-slate-500 tabular-nums">
                      {s.jobs_count} jobs &bull; {s.students_count} students
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-panel p-5 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              Largest Talent Skill Gaps
            </div>
            {analytics.top_gaps?.length === 0 ? (
              <p className="text-xs text-slate-400">No unmet skill gaps detected.</p>
            ) : (
              <div className="space-y-2">
                {analytics.top_gaps.map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{s.name}</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        s.gap_score > 0
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {s.gap_score > 0 ? `+${s.gap_score} gap` : 'Supply covered'} ({s.jobs_count} jobs vs {s.students_count} students)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add New Skill */}
      <form
        onSubmit={handleCreate}
        className="glass-panel p-5 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-end gap-3 border-t-2 border-t-cyan-400/80"
      >
        <div className="flex-1">
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            New Skill Name
          </label>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. FastAPI, GraphQL, Rust"
            className="w-full px-3.5 py-2 glass-input rounded-xl text-sm"
          />
        </div>

        <div className="sm:w-56">
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="w-full px-3 py-2 glass-input rounded-xl text-sm font-semibold"
          >
            {SKILL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl btn-gradient text-sm font-semibold disabled:opacity-50 shrink-0"
        >
          <Plus className="w-4 h-4" /> {creating ? 'Adding...' : 'Add Skill'}
        </button>
      </form>

      {/* Search, Category & Sort Filter */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search skill name or category..."
            className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
          >
            <option value="name">Sort: Name (A–Z)</option>
            <option value="most_demanded">Sort: Most Job Demand</option>
            <option value="biggest_gap">Sort: Biggest Skill Gap</option>
            <option value="most_students">Sort: Most Student Supply</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : skills.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <Tags className="w-10 h-10 text-cyan-400 mx-auto" />
          <p className="text-base font-bold text-slate-900">No skills match your filter</p>
        </div>
      ) : (
        <>
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/55 dark:bg-[#07132f]/80 border-b border-white/75 dark:border-cyan-500/20 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Skill</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Students</th>
                    <th className="px-6 py-3.5">Jobs</th>
                    <th className="px-6 py-3.5">Supply vs Demand</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/60 dark:divide-cyan-500/15">
                  {skills.map((skill) => {
                    const isEditing = editingId === skill.id;
                    return (
                      <tr key={skill.id} className="hover:bg-white/55 dark:hover:bg-cyan-500/10 transition-colors">
                        <td className="px-6 py-3.5 font-semibold text-slate-900">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="px-2.5 py-1.5 glass-input rounded-lg text-xs font-semibold w-full max-w-[200px]"
                            />
                          ) : (
                            skill.name
                          )}
                        </td>
                        <td className="px-6 py-3.5">
                          {isEditing ? (
                            <select
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              className="px-2.5 py-1.5 glass-input rounded-lg text-xs font-semibold"
                            >
                              {SKILL_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/12 text-cyan-800 dark:text-cyan-200 border border-cyan-400/50">
                              {skill.category || 'General'}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-xs font-semibold text-slate-700 tabular-nums">
                          {skill.students_count || 0}
                        </td>
                        <td className="px-6 py-3.5 text-xs font-semibold text-slate-700 tabular-nums">
                          {skill.jobs_count || 0}
                        </td>
                        <td className="px-6 py-3.5 text-xs tabular-nums">
                          {skill.gap_score > 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-800 border border-amber-300/60">
                              Shortage (+{skill.gap_score})
                            </span>
                          ) : skill.jobs_count > 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/12 text-emerald-800 border border-emerald-300/60">
                              Balanced
                            </span>
                          ) : (
                            <span className="text-slate-400">No job demand</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right space-x-1 whitespace-nowrap">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(skill.id)}
                                disabled={busyId === skill.id}
                                title="Save Changes"
                                className="p-1.5 inline-block text-emerald-600 hover:bg-emerald-500/12 rounded-xl"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                title="Cancel"
                                className="p-1.5 inline-block text-slate-500 hover:bg-white/70 rounded-xl"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(skill)}
                                title="Rename or Recategorize"
                                className="p-1.5 inline-block text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12 rounded-xl"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => requestDelete(skill)}
                                disabled={busyId === skill.id}
                                title="Delete Skill"
                                className="p-1.5 inline-block text-rose-500 hover:bg-rose-500/10 rounded-xl disabled:opacity-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <PaginationControls pagination={pagination} onPageChange={setPage} />
        </>
      )}

      {/* Merge Duplicate Skills Modal */}
      {mergeOpen && (
        <div className="fixed inset-0 z-50 bg-[#030817]/60 dark:bg-[#020614]/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white/95 dark:bg-[#07132f]/95 backdrop-blur-2xl rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-sky-200/80 dark:border-cyan-500/30">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Merge Duplicate Skills</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reassign all student profiles and job requirements from a duplicate skill into the canonical skill, then delete the duplicate.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMergeOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleMerge} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Duplicate Skill (will be removed)
                </label>
                <select
                  required
                  value={sourceSkillId}
                  onChange={(e) => setSourceSkillId(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-sm font-medium"
                >
                  <option value="">Select duplicate skill...</option>
                  {allCatalogSkills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.students_count} students, {s.jobs_count} jobs)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Canonical Target Skill (will keep everything)
                </label>
                <select
                  required
                  value={targetSkillId}
                  onChange={(e) => setTargetSkillId(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-sm font-medium"
                >
                  <option value="">Select target skill...</option>
                  {allCatalogSkills
                    .filter((s) => s.id !== sourceSkillId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.students_count} students, {s.jobs_count} jobs)
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMergeOpen(false)}
                  className="px-4 py-2 rounded-xl glass-subtle text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={merging || !sourceSkillId || !targetSkillId}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-gradient text-xs font-semibold disabled:opacity-50"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  {merging ? 'Merging...' : 'Merge Skills'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant || 'danger'}
        busy={Boolean(busyId)}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
