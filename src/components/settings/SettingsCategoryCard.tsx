import React, { lazy, Suspense, memo, useMemo, useState } from 'react';
import { useVault } from '../../context/VaultContext';
import { useConfirm } from '../../context/DialogContext';
import type { Category } from '../../types';
import { IconRenderer, suggestCategoryIcon } from '../common/IconRenderer';
import { Tags, RefreshCw, Palette, Plus, Eye, EyeOff, Edit2, Trash2 } from 'lucide-react';

const CategoryModal = lazy(() =>
  import('../categories/CategoryModal').then((m) => ({ default: m.CategoryModal }))
);

export const SettingsCategoryCard: React.FC = memo(() => {
  const { categories, addCategory, updateCategory, deleteCategory, resetCategoriesToDefault } =
    useVault();
  const confirm = useConfirm();

  const [catNewName, setCatNewName] = useState('');
  const [catNewType, setCatNewType] = useState<'expense' | 'income'>('expense');
  const [catNewEssential, setCatNewEssential] = useState<boolean>(false);
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [catEditName, setCatEditName] = useState('');
  const [catEditIsEssential, setCatEditIsEssential] = useState<boolean>(false);
  const [catFilter, setCatFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryModalEditTarget, setCategoryModalEditTarget] = useState<Category | null>(null);

  const { activeCount, totalCount } = useMemo(() => {
    let active = 0;
    let total = 0;
    for (const c of categories) {
      if (!c.parentId) {
        total += 1;
        if (!c.hidden) active += 1;
      }
    }
    return { activeCount: active, totalCount: total };
  }, [categories]);

  const filteredCategories = useMemo(
    () =>
      categories
        .filter((c) => !c.parentId && (catFilter === 'all' || c.type === catFilter))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categories, catFilter]
  );

  return (
    <div className="rounded-2xl border border-line bg-card p-5 sm:p-6 space-y-4 shadow-sm lift">
      <div className="flex items-center justify-between pb-2 border-b border-line gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Tags className="w-4 h-4 text-pine-600" />
          <h3 className="font-display font-bold text-sm text-ink">Category Management</h3>
          <span className="text-sm text-muted bg-moss px-2 py-0.5 rounded-full font-medium">
            {activeCount} active ({totalCount} total)
          </span>
        </div>
        <button
          type="button"
          onClick={async () => {
            const ok = await confirm({
              title: 'Reset Categories',
              description:
                'Reset categories to the clean standard set? Custom categories will be removed, but your past transaction history and balances will remain completely safe.',
              confirmText: 'Reset to Defaults',
              variant: 'warning',
            });
            if (ok) {
              await resetCategoriesToDefault();
            }
          }}
          className="px-2.5 py-1 rounded-lg bg-moss hover:bg-pine-100 dark:hover:bg-pine-950/40 text-pine-700 dark:text-pine-300 border border-line text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all"
          title="Reset to clean standard categories"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Reset to Standard</span>
        </button>
      </div>

      {/* Add New Category */}
      <div className="p-3.5 rounded-2xl bg-moss/50 border border-line space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold uppercase tracking-wider text-muted">
            Add Custom Category
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryModalEditTarget(null);
              setIsCategoryModalOpen(true);
            }}
            className="text-pine-600 hover:text-pine-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
            title="Open rich icon pack and color category designer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Open Icon Designer</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={catNewType}
            onChange={(e) => {
              const t = e.target.value as 'expense' | 'income';
              setCatNewType(t);
              if (t === 'income') setCatNewEssential(true);
            }}
            className="px-2 py-2 rounded-xl border border-line bg-card text-xs font-semibold text-ink outline-none focus:border-pine-500 cursor-pointer shrink-0"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          {catNewType === 'expense' && (
            <button
              type="button"
              onClick={() => setCatNewEssential(!catNewEssential)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                catNewEssential
                  ? 'bg-pine-100 border-pine-300 text-pine-800 dark:bg-pine-950/60 dark:border-pine-700 dark:text-pine-300'
                  : 'bg-moss border-line text-muted hover:text-ink'
              }`}
              title="Toggle Essential (Need) vs Discretionary (Want)"
            >
              {catNewEssential ? '⭐ Essential (Need)' : '🎯 Discretionary (Want)'}
            </button>
          )}
          <input
            type="text"
            placeholder="Category name…"
            value={catNewName}
            onChange={(e) => setCatNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && catNewName.trim()) {
                addCategory({
                  name: catNewName.trim(),
                  type: catNewType,
                  icon: suggestCategoryIcon(catNewName.trim(), catNewType),
                  isEssential: catNewType === 'expense' ? catNewEssential : true,
                });
                setCatNewName('');
              }
            }}
            className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-line bg-card text-xs text-ink outline-none focus:border-pine-500"
          />
          <button
            type="button"
            disabled={!catNewName.trim()}
            onClick={() => {
              if (!catNewName.trim()) return;
              addCategory({
                name: catNewName.trim(),
                type: catNewType,
                icon: suggestCategoryIcon(catNewName.trim(), catNewType),
                isEssential: catNewType === 'expense' ? catNewEssential : true,
              });
              setCatNewName('');
            }}
            className="px-3 py-2 rounded-xl bg-pine-700 hover:bg-pine-600 text-on-accent text-xs font-bold flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5">
        {(['all', 'expense', 'income'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setCatFilter(f)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer capitalize ${
              catFilter === f ? 'bg-pine-700 text-on-accent' : 'bg-moss text-muted hover:text-ink'
            }`}
          >
            {f === 'all' ? 'All' : f === 'expense' ? 'Expense' : 'Income'}
          </button>
        ))}
      </div>

      {/* Category List */}
      <div className="space-y-1.5 max-h-72 overflow-y-auto custom-scrollbar pr-0.5">
        {filteredCategories.map((cat) =>
          catEditId === cat.id ? (
            <div
              key={cat.id}
              className="p-3.5 rounded-2xl border-2 border-pine-500/80 bg-card shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-pine-700 dark:text-pine-300">
                  Editing Category
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase ${
                    cat.type === 'expense'
                      ? 'bg-flare-100 text-flare-700 dark:bg-flare-900/30 dark:text-flare-300'
                      : 'bg-pine-100 text-pine-700 dark:bg-pine-900/30 dark:text-pine-300'
                  }`}
                >
                  {cat.type}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-muted block mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  value={catEditName}
                  onChange={(e) => setCatEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && catEditName.trim()) {
                      updateCategory({
                        ...cat,
                        name: catEditName.trim(),
                        isEssential:
                          cat.type === 'expense' ? catEditIsEssential : cat.isEssential,
                      });
                      setCatEditId(null);
                    }
                    if (e.key === 'Escape') setCatEditId(null);
                  }}
                  autoFocus
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-line bg-card outline-none focus:border-pine-500 text-ink"
                />
              </div>

              {cat.type === 'expense' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted block">
                    Classification (50/30/20 Rule)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCatEditIsEssential(true)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        catEditIsEssential
                          ? 'bg-pine-100/70 border-pine-500 text-pine-800 dark:bg-pine-950/60 dark:text-pine-200 shadow-xs'
                          : 'bg-moss/40 border-line text-muted hover:text-ink'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span>⭐</span>
                        <span>Essential Need</span>
                      </div>
                      <p className="text-sm text-muted mt-0.5">
                        Rent, Groceries, Healthcare, Utility
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCatEditIsEssential(false)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        !catEditIsEssential
                          ? 'bg-amber-100/70 border-amber-500 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200 shadow-xs'
                          : 'bg-moss/40 border-line text-muted hover:text-ink'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span>🎯</span>
                        <span>Discretionary Want</span>
                      </div>
                      <p className="text-sm text-muted mt-0.5">
                        Dining, Shopping, Travel, Entertainment
                      </p>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1 border-t border-line">
                <button
                  type="button"
                  onClick={() => setCatEditId(null)}
                  className="px-3 py-1.5 rounded-xl border border-line bg-card hover:bg-moss text-xs font-semibold text-ink cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!catEditName.trim()}
                  onClick={() => {
                    if (catEditName.trim()) {
                      updateCategory({
                        ...cat,
                        name: catEditName.trim(),
                        isEssential:
                          cat.type === 'expense' ? catEditIsEssential : cat.isEssential,
                      });
                      setCatEditId(null);
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-pine-700 hover:bg-pine-600 text-on-accent text-xs font-bold shadow-xs cursor-pointer transition-all disabled:opacity-40"
                >
                  Save Changes
                </button>
              </div>
            </div>
          ) : (
            <div
              key={cat.id}
              className={`flex flex-wrap sm:flex-nowrap items-center gap-2 px-3 py-2 rounded-xl border transition-colors [content-visibility:auto] [contain-intrinsic-size:auto_46px] ${
                cat.hidden
                  ? 'opacity-40 border-dashed border-line'
                  : 'border-line bg-card/60 hover:bg-moss/50'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setCategoryModalEditTarget(cat);
                  setIsCategoryModalOpen(true);
                }}
                className="w-7 h-7 rounded-xl bg-moss/80 hover:bg-pine-100 dark:hover:bg-pine-950/60 border border-line hover:border-pine-400 flex items-center justify-center shrink-0 text-pine-700 dark:text-pine-300 transition-all cursor-pointer group"
                title="Click to customize icon and color"
              >
                <IconRenderer
                  name={cat.icon}
                  className="w-3.5 h-3.5 group-hover:scale-110 transition-transform"
                />
              </button>

              <span className="flex-1 min-w-[90px] text-xs font-semibold text-ink truncate">
                {cat.name}
              </span>

              {cat.type === 'expense' && (
                <button
                  type="button"
                  onClick={() => updateCategory({ ...cat, isEssential: !cat.isEssential })}
                  className={`text-xs px-2 py-0.5 rounded-full font-bold shrink-0 transition-all cursor-pointer border ${
                    cat.isEssential
                      ? 'bg-pine-100 border-pine-300 text-pine-700 dark:bg-pine-900/40 dark:border-pine-800 dark:text-pine-300 hover:bg-pine-200'
                      : 'bg-moss border-line text-muted hover:text-ink'
                  }`}
                  title="Click to toggle Essential (Need) vs Discretionary (Want)"
                >
                  {cat.isEssential ? '⭐ Essential' : 'Discretionary'}
                </button>
              )}

              <span
                className={`text-xs px-1.5 py-0.5 rounded-full font-bold shrink-0 ${
                  cat.type === 'expense'
                    ? 'bg-flare-100 text-flare-700 dark:bg-flare-900/30 dark:text-flare-300'
                    : 'bg-pine-100 text-pine-700 dark:bg-pine-900/30 dark:text-pine-300'
                }`}
              >
                {cat.type}
              </span>

              <div className="flex items-center gap-0.5 shrink-0 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    setCategoryModalEditTarget(cat);
                    setIsCategoryModalOpen(true);
                  }}
                  className="p-1 rounded-lg text-muted hover:text-pine-600 hover:bg-moss transition-all cursor-pointer"
                  title="Customize Icon & Color"
                >
                  <Palette className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCatEditId(cat.id);
                    setCatEditName(cat.name);
                    setCatEditIsEssential(Boolean(cat.isEssential));
                  }}
                  className="p-1 rounded-lg text-muted hover:text-ink hover:bg-moss transition-all cursor-pointer"
                  title="Rename Category"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateCategory({ ...cat, hidden: !cat.hidden })}
                  className="p-1 rounded-lg text-muted hover:text-ink hover:bg-moss transition-all cursor-pointer"
                  title={cat.hidden ? 'Show in dropdowns' : 'Hide from dropdowns'}
                >
                  {cat.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Delete Category',
                      description: `Delete category "${cat.name}"? This cannot be undone.`,
                      confirmText: 'Delete Category',
                      variant: 'danger',
                    });
                    if (ok) {
                      deleteCategory(cat.id);
                    }
                  }}
                  className="p-1 rounded-lg text-muted hover:text-flare-600 hover:bg-flare-50 dark:hover:bg-flare-900/20 transition-all cursor-pointer"
                  title="Delete category"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )
        )}
        {filteredCategories.length === 0 && (
          <p className="text-sm text-muted text-center py-4">
            No categories found for this filter.
          </p>
        )}
      </div>

      <p className="text-sm text-muted">
        👁 Hidden categories are invisible in dropdowns but existing transactions keep their category. Deleted categories cascade to subcategories.
      </p>

      {/* Rich Category Designer / Editor Modal (mounted & loaded only when opened) */}
      {isCategoryModalOpen && (
        <Suspense fallback={null}>
          <CategoryModal
            isOpen={isCategoryModalOpen}
            onClose={() => {
              setIsCategoryModalOpen(false);
              setCategoryModalEditTarget(null);
            }}
            categoryToEdit={categoryModalEditTarget}
            defaultType={catFilter === 'income' ? 'income' : 'expense'}
            onCategoryCreated={() => {
              setIsCategoryModalOpen(false);
              setCategoryModalEditTarget(null);
            }}
            onCategoryUpdated={() => {
              setIsCategoryModalOpen(false);
              setCategoryModalEditTarget(null);
            }}
          />
        </Suspense>
      )}
    </div>
  );
});

SettingsCategoryCard.displayName = 'SettingsCategoryCard';
