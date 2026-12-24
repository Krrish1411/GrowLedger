import type { Category } from '../types';

function normalizeCategoryKey(raw: string): string {
  const lower = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (lower.endsWith('ies') && lower.length > 4) {
    return `${lower.slice(0, -3)}y`;
  }
  if (lower.endsWith('es') && lower.length > 4 && /(sh|ch|x|z|s)es$/.test(lower)) {
    return lower.slice(0, -2);
  }
  if (lower.endsWith('s') && lower.length > 3 && !lower.endsWith('ss')) {
    return lower.slice(0, -1);
  }
  return lower;
}

export function inferPresetCategoryMeta(label: string): {
  icon: string;
  color: string;
  isEssential: boolean;
} {
  const lower = label.toLowerCase();
  if (/grocer|vegetable|sabzi|fruit|milk|ration|supermarket|kirana/.test(lower)) {
    return { icon: 'shopping-cart', color: '#12855a', isEssential: true };
  }
  if (/gas|cylinder|fuel|petrol|diesel/.test(lower)) {
    return { icon: 'flame', color: '#d97706', isEssential: true };
  }
  if (/bus|transit|metro|auto|rickshaw|cab|uber|ola|commute/.test(lower)) {
    return { icon: 'bus', color: '#2563eb', isEssential: true };
  }
  if (/tea|chai|coffee|snack|cafe/.test(lower)) {
    return { icon: 'coffee', color: '#b45309', isEssential: false };
  }
  if (/lunch|dinner|breakfast|food|dining|restaurant|swiggy|zomato/.test(lower)) {
    return { icon: 'utensils', color: '#ea580c', isEssential: false };
  }
  if (/wifi|mobile|recharge|electric|water|bill|utility/.test(lower)) {
    return { icon: 'zap', color: '#7c3aed', isEssential: true };
  }
  return { icon: 'tag', color: '#0f766e', isEssential: true };
}

export function findMatchingExpenseCategory(
  categories: Category[],
  rawLabel: string
): Category | undefined {
  const clean = rawLabel.trim();
  if (!clean) return undefined;
  const exactLower = clean.toLowerCase();
  const normalizedTarget = normalizeCategoryKey(clean);

  const visibleExpenseCats = categories.filter((c) => c.type === 'expense' && !c.hidden);

  // 1. Exact case-insensitive match
  const exact = visibleExpenseCats.find((c) => c.name.trim().toLowerCase() === exactLower);
  if (exact) return exact;

  // 2. Singular/plural normalized match (e.g. Grocery <-> Groceries, Vegetable <-> Vegetables)
  return visibleExpenseCats.find(
    (c) => normalizeCategoryKey(c.name) === normalizedTarget
  );
}

export async function resolveOrCreateExpenseCategoryId(
  rawLabel: string,
  categories: Category[],
  addCategory: (cat: Omit<Category, 'id' | 'vaultId' | 'updatedAt'>) => Promise<Category>
): Promise<string | undefined> {
  const cleanName = rawLabel.trim().replace(/\s+/g, ' ');
  if (!cleanName) return undefined;

  const existing = findMatchingExpenseCategory(categories, cleanName);
  if (existing) return existing.id;

  const meta = inferPresetCategoryMeta(cleanName);
  const created = await addCategory({
    name: cleanName,
    type: 'expense',
    icon: meta.icon,
    color: meta.color,
    isEssential: meta.isEssential,
  });
  return created.id;
}
