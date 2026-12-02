import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../services/admin.service';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import { Tags, Plus, Search, Pencil, Check, X, Trash2 } from 'lucide-react';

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
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('General');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('General');
  const [busyId, setBusyId] = useState(null);

  const loadSkills = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminService.getSkills();
      setSkills(data || []);
    } catch (err) {
      console.error('Failed to load skills:', err);
      notify('Failed to load skill catalog.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const created = await adminService.createSkill({
        name: newName.trim(),
        category: newCategory,
      });
      setSkills((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName('');
      notify(`Added skill "${created.name}".`, 'success');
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
      setSkills((prev) =>
        prev
          .map((s) => (s.id === skillId ? updated : s))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setEditingId(null);
      notify(`Updated skill "${updated.name}".`, 'success');
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update skill.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (skill) => {
    if (
      !window.confirm(
        `Delete skill "${skill.name}"? It will also be unlinked from ${skill.students_count} student profiles and ${skill.jobs_count} job postings.`
      )
    ) {
      return;
    }
    setBusyId(skill.id);
    try {
      const res = await adminService.deleteSkill(skill.id);
      setSkills((prev) => prev.filter((s) => s.id !== skill.id));
      notify(res.message || 'Skill deleted.', 'success');
    } catch {
      notify('Failed to delete skill.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const categories = ['All', ...new Set([...SKILL_CATEGORIES, ...skills.map((s) => s.category || 'General')])];
  const filteredSkills = skills.filter((s) => {
    if (categoryFilter !== 'All' && (s.category || 'General') !== categoryFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.category || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl glass-panel border-l-4 border-l-cyan-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border border-cyan-400/50">
            Administration
          </span>
          <h1 className="text-2xl font-bold text-slate-900 pt-0.5">Skill Catalog</h1>
          <p className="text-sm text-slate-600">
            Manage canonical skills used by resume parsing, student profiles, and job matching.
          </p>
        </div>

        <div className="self-start sm:self-auto px-3.5 py-2 rounded-full bg-cyan-500/12 border border-cyan-400/55 text-xs font-semibold text-cyan-900 dark:text-cyan-200 tabular-nums shrink-0">
          {skills.length} catalog skills
        </div>
      </div>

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

      {/* Search & Category Filter */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-cyan-600/80 dark:text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search skill name or category..."
            className="w-full pl-9 pr-3.5 py-2 glass-input rounded-xl text-xs font-medium"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 glass-input rounded-xl text-xs font-semibold"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : filteredSkills.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-2">
          <Tags className="w-10 h-10 text-cyan-400 mx-auto" />
          <p className="text-base font-bold text-slate-900">No skills match your filter</p>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/55 dark:bg-[#07132f]/80 border-b border-white/75 dark:border-cyan-500/20 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Skill</th>
                  <th className="px-6 py-3.5">Category</th>
                  <th className="px-6 py-3.5">Students</th>
                  <th className="px-6 py-3.5">Job Postings</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/60 dark:divide-cyan-500/15">
                {filteredSkills.map((skill) => {
                  const isEditing = editingId === skill.id;
                  return (
                    <tr key={skill.id} className="hover:bg-white/55 dark:hover:bg-cyan-500/10 transition-colors">
                      <td className="px-6 py-3.5">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="px-3 py-1.5 glass-input rounded-lg text-xs font-semibold w-48"
                          />
                        ) : (
                          <span className="font-semibold text-slate-900">{skill.name}</span>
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
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-500/12 border border-cyan-400/45 text-cyan-800 dark:text-cyan-200">
                            {skill.category || 'General'}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600 tabular-nums">
                        {skill.students_count || 0}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600 tabular-nums">
                        {skill.jobs_count || 0}
                      </td>
                      <td className="px-6 py-3.5 text-right space-x-1 whitespace-nowrap">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(skill.id)}
                              disabled={busyId === skill.id}
                              title="Save"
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
                              title="Edit Skill"
                              className="p-1.5 inline-block text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/12 rounded-xl"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(skill)}
                              disabled={busyId === skill.id}
                              title="Delete Skill"
                              className="p-1.5 inline-block text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 rounded-xl"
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
      )}
    </div>
  );
};

