import React, { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import type { Collector } from "@/api/client";

interface CollectorContextType {
  collector: Collector | null;
  setCollector: (c: Collector | null) => void;
  logout: () => void;
  isLoggedIn: boolean;
}

const CollectorContext = createContext<CollectorContextType>({
  collector: null,
  setCollector: () => {},
  logout: () => {},
  isLoggedIn: false,
});

const STORAGE_KEY = "reclaim_collector";

export const CollectorProvider = ({ children }: { children: ReactNode }) => {
  const [collector, setCollectorState] = useState<Collector | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setCollectorState(JSON.parse(stored));
    } catch {}
  }, []);

  const setCollector = (c: Collector | null) => {
    setCollectorState(c);
    if (c) localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
    else localStorage.removeItem(STORAGE_KEY);
  };

  const logout = () => {
    setCollectorState(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <CollectorContext.Provider value={{ collector, setCollector, logout, isLoggedIn: !!collector }}>
      {children}
    </CollectorContext.Provider>
  );
};

export const useCollector = () => useContext(CollectorContext);
