import React, { createContext, useContext, useState } from 'react';
import { useAuth } from './AuthContext';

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
