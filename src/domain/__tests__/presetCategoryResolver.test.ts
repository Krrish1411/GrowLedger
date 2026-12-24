import { describe, expect, it, vi } from 'vitest';
import type { Category } from '../../types';
import {
  findMatchingExpenseCategory,
  inferPresetCategoryMeta,
  resolveOrCreateExpenseCategoryId,
} from '../presetCategoryResolver';

const makeCategory = (overrides: Partial<Category> & Pick<Category, 'id' | 'name'>): Category => ({
  vaultId: 'v1',
  type: 'expense',
  icon: 'tag',
  color: '#0f766e',
  isEssential: true,
  updatedAt: '2026-12-24T00:00:00.000Z',
  ...overrides,
});

describe('presetCategoryResolver', () => {
  it('matches exact existing expense category case-insensitively without calling addCategory', async () => {
    const categories = [makeCategory({ id: 'cat-groc', name: 'Groceries' })];
    const addCategory = vi.fn();

    const id = await resolveOrCreateExpenseCategoryId('  groceries ', categories, addCategory);
    expect(id).toBe('cat-groc');
    expect(addCategory).not.toHaveBeenCalled();
  });

  it('matches singular/plural variants (Grocery <-> Groceries, Vegetable <-> Vegetables)', () => {
    const categories = [
      makeCategory({ id: 'cat-groc', name: 'Groceries' }),
      makeCategory({ id: 'cat-veg', name: 'Vegetables' }),
    ];

    expect(findMatchingExpenseCategory(categories, 'Grocery')?.id).toBe('cat-groc');
    expect(findMatchingExpenseCategory(categories, 'vegetable')?.id).toBe('cat-veg');
  });

  it('ignores hidden or income categories when matching', () => {
    const categories = [
      makeCategory({ id: 'cat-hidden', name: 'Milk', hidden: true }),
      makeCategory({ id: 'cat-income', name: 'Milk', type: 'income' }),
    ];

    expect(findMatchingExpenseCategory(categories, 'Milk')).toBeUndefined();
  });

  it('auto-creates a new expense category when missing and returns its id', async () => {
    const addCategory = vi.fn(async (input: Omit<Category, 'id' | 'vaultId' | 'updatedAt'>) =>
      makeCategory({ ...input, id: `created-${input.name.toLowerCase()}` })
    );

    const vegId = await resolveOrCreateExpenseCategoryId('Vegetables', [], addCategory);
    expect(vegId).toBe('created-vegetables');
    expect(addCategory).toHaveBeenCalledWith({
      name: 'Vegetables',
      type: 'expense',
      icon: 'shopping-cart',
      color: '#12855a',
      isEssential: true,
    });

    const gasId = await resolveOrCreateExpenseCategoryId('Cooking Gas', [], addCategory);
    expect(gasId).toBe('created-cooking gas');
    expect(inferPresetCategoryMeta('Milk').icon).toBe('shopping-cart');
    expect(inferPresetCategoryMeta('Cooking Gas').icon).toBe('flame');
  });
});
