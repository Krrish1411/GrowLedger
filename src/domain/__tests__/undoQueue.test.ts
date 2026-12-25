import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  scheduleUndoableDelete,
  cancelUndoableDelete,
  flushAllPendingDeletes,
  getPendingDeleteCount,
} from '../../utils/undoQueue';

describe('undoQueue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(async () => {
    await flushAllPendingDeletes();
    vi.useRealTimers();
  });

  it('commits after the configured delay', async () => {
    const commit = vi.fn().mockResolvedValue(undefined);
    const rollback = vi.fn();

    scheduleUndoableDelete({ key: 'tx-1', delayMs: 5500, commit, rollback });
    expect(getPendingDeleteCount()).toBe(1);

    await vi.advanceTimersByTimeAsync(5500);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(rollback).not.toHaveBeenCalled();
    expect(getPendingDeleteCount()).toBe(0);
  });

  it('cancels commit and invokes rollback on undo', async () => {
    const commit = vi.fn().mockResolvedValue(undefined);
    const rollback = vi.fn();

    scheduleUndoableDelete({ key: 'tx-2', delayMs: 5500, commit, rollback });
    const cancelled = cancelUndoableDelete('tx-2');
    expect(cancelled).toBe(true);
    expect(rollback).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(6000);
    expect(commit).not.toHaveBeenCalled();
    expect(getPendingDeleteCount()).toBe(0);
  });

  it('flushes all pending deletes immediately without double execution', async () => {
    const commit = vi.fn().mockResolvedValue(undefined);
    const rollback = vi.fn();

    scheduleUndoableDelete({ key: 'tx-3', delayMs: 5500, commit, rollback });
    await flushAllPendingDeletes();
    expect(commit).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(6000);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(rollback).not.toHaveBeenCalled();
  });
});
