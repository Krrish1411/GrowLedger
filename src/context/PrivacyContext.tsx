import React, { createContext, useContext, useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useAuth } from './AuthContext';
import { parseShortcutUrl, storePendingShortcut } from '../utils/shortcutsDeepLink';

const START_IN_PRIVACY_KEY = 'growledger_start_in_privacy_mode';

function readStartInPrivacyMode(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(START_IN_PRIVACY_KEY) === 'true';
  } catch {
    return false;
  }
}

interface PrivacyContextType {
  isPrivacyMode: boolean;
  startInPrivacyMode: boolean;
  setStartInPrivacyMode: (enabled: boolean) => void;
  togglePrivacy: () => void;
  setPrivacyMode: (value: boolean) => void;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const PrivacyContext = createContext<PrivacyContextType | undefined>(undefined);

export const PrivacyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeVault } = useAuth();
  const [startInPrivacyMode, setStartInPrivacyModeState] = useState<boolean>(() =>
    readStartInPrivacyMode()
  );
  const [isPrivacyMode, setIsPrivacyMode] = useState<boolean>(() => readStartInPrivacyMode());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handleDeepLinkUrl = (url?: string | null) => {
      const action = parseShortcutUrl(url);
      if (!action) return;
      if (action === 'privacy') {
        setIsPrivacyMode(true);
      }
      storePendingShortcut(action);
    };

    CapApp.getLaunchUrl()
      .then((res) => {
        if (res?.url) handleDeepLinkUrl(res.url);
      })
      .catch(() => {});

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener('appUrlOpen', ({ url }) => {
      handleDeepLinkUrl(url);
    })
      .then((handle) => {
        listenerHandle = handle;
      })
      .catch(() => {});

    return () => {
      if (listenerHandle) {
        void listenerHandle.remove();
      }
    };
  }, []);

  const setStartInPrivacyMode = (enabled: boolean) => {
    setStartInPrivacyModeState(enabled);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(START_IN_PRIVACY_KEY, String(enabled));
      } catch {
        // ignore storage errors
      }
    }
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  const togglePrivacy = () => {
    if (isPrivacyMode) {
      if (activeVault?.passwordless) {
        setIsPrivacyMode(false);
        return;
      }
      // Numbers are masked -> revealing requires master password verification
      openAuthModal();
    } else {
      // Instant shield -> mask numbers immediately
      setIsPrivacyMode(true);
    }
  };

  const setPrivacyMode = (value: boolean) => {
    setIsPrivacyMode(value);
  };

  return (
    <PrivacyContext.Provider
      value={{
        isPrivacyMode,
        startInPrivacyMode,
        setStartInPrivacyMode,
        togglePrivacy,
        setPrivacyMode,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </PrivacyContext.Provider>
  );
};

export function usePrivacy() {
  const context = useContext(PrivacyContext);
  if (!context) {
    throw new Error('usePrivacy must be used within a PrivacyProvider');
  }
  return context;
}
