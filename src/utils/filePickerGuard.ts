let pickerActiveUntil = 0;
let activePickerDepth = 0;

/**
 * Call immediately before triggering any <input type="file"> click / OS file picker.
 * Suppresses App-Switch / Window-Blur auto-lock while the OS file dialog is open.
 */
export function markFilePickerOpened(maxDurationMs = 90_000): void {
  activePickerDepth += 1;
  pickerActiveUntil = Date.now() + maxDurationMs;

  if (typeof window !== 'undefined') {
    const clearOnFocus = () => {
      // Allow a brief grace window after returning from OS file picker before re-arming auto-lock
      window.setTimeout(() => {
        markFilePickerClosed();
      }, 1200);
      window.removeEventListener('focus', clearOnFocus);
    };
    window.addEventListener('focus', clearOnFocus, { once: true });
  }
}

export function markFilePickerClosed(): void {
  activePickerDepth = Math.max(0, activePickerDepth - 1);
  if (activePickerDepth === 0) {
    // Keep a short 1.2s grace buffer so the return transition never triggers lock
    pickerActiveUntil = Date.now() + 1200;
  }
}

export function isFilePickerActive(): boolean {
  if (activePickerDepth > 0 && Date.now() < pickerActiveUntil) {
    return true;
  }
  if (Date.now() < pickerActiveUntil) {
    return true;
  }
  activePickerDepth = 0;
  return false;
}
