import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { LanguageCode, User } from '../types';

const LANG_KEY = 'worklink_lang_v1';

export function useWorkLinkSession() {
  const [user, setUser] = useState<User | null>(() => api.getSessionUser());
  const [tick, setTick] = useState(0);
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'ta' ? 'ta' : 'en';
  });

  useEffect(() => {
    const unsub = api.subscribe(() => {
      setUser(api.getSessionUser());
      setTick((t) => t + 1);
    });
    return unsub;
  }, []);

  // 1-second heartbeat for countdown timers, 2-minute timeout checks, and live map simulation
  useEffect(() => {
    const interval = window.setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const setLanguage = (lang: LanguageCode) => {
    localStorage.setItem(LANG_KEY, lang);
    setLanguageState(lang);
  };

  return { user, tick, language, setLanguage };
}
