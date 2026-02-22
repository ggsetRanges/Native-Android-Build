import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

export type CloneStatus = "idle" | "running" | "suspended";

export interface ClonedApp {
  id: string;
  sourcePackage: string;
  sourceLabel: string;
  category: string;
  accountNum: number;
  accountLabel: string;
  color: string;
  status: CloneStatus;
  storageUsedMb: number;
  createdAt: number;
  lastOpened?: number;
  stealthMode: boolean;
  notificationsEnabled: boolean;
  cpuUsage?: number;
  memoryMb?: number;
}

export interface CloneJob {
  id: string;
  appLabel: string;
  progress: number;
  stage: "reading" | "isolating" | "account" | "done" | "failed";
}

export interface SpaceSettings {
  virtualSpaceEnabled: boolean;
  stealthMode: boolean;
  lockEnabled: boolean;
  lockType: "face" | "fingerprint" | "pin";
  dataIsolation: boolean;
  notificationMirror: boolean;
  autoStart: boolean;
  rootEnabled: boolean;
  showSystemApps: boolean;
}

export type ActivityType = "launch" | "stop" | "notification" | "clone_add" | "clone_remove" | "space_start" | "space_stop" | "stealth";

export interface ActivityEvent {
  id: string;
  timestamp: number;
  type: ActivityType;
  message: string;
  appLabel?: string;
  appColor?: string;
}

interface SpaceContextValue {
  spaceEnabled: boolean;
  setSpaceEnabled: (v: boolean) => void;
  clones: ClonedApp[];
  addClone: (clone: ClonedApp) => void;
  removeClone: (id: string) => void;
  removeAllClones: () => void;
  launchClone: (id: string) => void;
  stopClone: (id: string) => void;
  toggleStealth: (id: string) => void;
  cloneJob: CloneJob | null;
  setCloneJob: (job: CloneJob | null) => void;
  settings: SpaceSettings;
  setSettings: (s: SpaceSettings) => void;
  activityLog: ActivityEvent[];
  addActivity: (type: ActivityType, message: string, appLabel?: string, appColor?: string) => void;
  clearActivity: () => void;
  runningClones: ClonedApp[];
  totalStorageMb: number;
}

const SpaceContext = createContext<SpaceContextValue | null>(null);

const DEFAULT_CLONES: ClonedApp[] = [
  {
    id: "clone-wa-1",
    sourcePackage: "com.whatsapp",
    sourceLabel: "WhatsApp",
    category: "Messaging",
    accountNum: 1,
    accountLabel: "Personal",
    color: "#25D366",
    status: "idle",
    storageUsedMb: 42.3,
    createdAt: Date.now() - 86400000 * 4,
    lastOpened: Date.now() - 1000 * 60 * 22,
    stealthMode: false,
    notificationsEnabled: true,
  },
  {
    id: "clone-wa-2",
    sourcePackage: "com.whatsapp",
    sourceLabel: "WhatsApp",
    category: "Messaging",
    accountNum: 2,
    accountLabel: "Work",
    color: "#25D366",
    status: "running",
    storageUsedMb: 18.7,
    createdAt: Date.now() - 86400000 * 2,
    lastOpened: Date.now() - 1000 * 60 * 5,
    stealthMode: false,
    notificationsEnabled: true,
    cpuUsage: 3.2,
    memoryMb: 112,
  },
  {
    id: "clone-ig-1",
    sourcePackage: "com.instagram.android",
    sourceLabel: "Instagram",
    category: "Social",
    accountNum: 1,
    accountLabel: "Personal",
    color: "#E1306C",
    status: "idle",
    storageUsedMb: 31.5,
    createdAt: Date.now() - 86400000 * 3,
    lastOpened: Date.now() - 1000 * 60 * 90,
    stealthMode: true,
    notificationsEnabled: false,
  },
  {
    id: "clone-tg-1",
    sourcePackage: "org.telegram.messenger",
    sourceLabel: "Telegram",
    category: "Messaging",
    accountNum: 1,
    accountLabel: "Personal",
    color: "#0088CC",
    status: "idle",
    storageUsedMb: 12.1,
    createdAt: Date.now() - 86400000 * 1,
    lastOpened: Date.now() - 1000 * 60 * 60 * 3,
    stealthMode: false,
    notificationsEnabled: true,
  },
];

const DEFAULT_SETTINGS: SpaceSettings = {
  virtualSpaceEnabled: true,
  stealthMode: false,
  lockEnabled: false,
  lockType: "fingerprint",
  dataIsolation: true,
  notificationMirror: true,
  autoStart: true,
  rootEnabled: false,
  showSystemApps: false,
};

const SEED_ACTIVITY: ActivityEvent[] = [
  {
    id: "act-0",
    timestamp: Date.now() - 1000 * 60 * 1,
    type: "launch",
    message: "WhatsApp (Work) opened in Virtual Space",
    appLabel: "WhatsApp",
    appColor: "#25D366",
  },
  {
    id: "act-1",
    timestamp: Date.now() - 1000 * 60 * 8,
    type: "notification",
    message: "WhatsApp (Personal) received a notification",
    appLabel: "WhatsApp",
    appColor: "#25D366",
  },
  {
    id: "act-2",
    timestamp: Date.now() - 1000 * 60 * 30,
    type: "clone_add",
    message: "Telegram (Personal) cloned into Virtual Space",
    appLabel: "Telegram",
    appColor: "#0088CC",
  },
  {
    id: "act-3",
    timestamp: Date.now() - 1000 * 60 * 60 * 2,
    type: "stealth",
    message: "Instagram stealth mode enabled",
    appLabel: "Instagram",
    appColor: "#E1306C",
  },
  {
    id: "act-4",
    timestamp: Date.now() - 1000 * 60 * 60 * 4,
    type: "stop",
    message: "Instagram (Personal) stopped",
    appLabel: "Instagram",
    appColor: "#E1306C",
  },
  {
    id: "act-5",
    timestamp: Date.now() - 1000 * 60 * 60 * 5,
    type: "space_start",
    message: "Virtual Space engine started",
  },
];

export function VMProvider({ children }: { children: ReactNode }) {
  const [spaceEnabled, setSpaceEnabledState] = useState(true);
  const [clones, setClones] = useState<ClonedApp[]>(DEFAULT_CLONES);
  const [cloneJob, setCloneJobState] = useState<CloneJob | null>(null);
  const [settings, setSettingsState] = useState<SpaceSettings>(DEFAULT_SETTINGS);
  const [activityLog, setActivityLog] = useState<ActivityEvent[]>(SEED_ACTIVITY);

  useEffect(() => {
    AsyncStorage.getItem("vs_clones").then((v) => { if (v) { try { setClones(JSON.parse(v)); } catch {} } });
    AsyncStorage.getItem("vs_settings").then((v) => { if (v) { try { setSettingsState(JSON.parse(v)); } catch {} } });
    AsyncStorage.getItem("vs_enabled").then((v) => { if (v === "false") setSpaceEnabledState(false); });
    AsyncStorage.getItem("vs_activity").then((v) => { if (v) { try { setActivityLog(JSON.parse(v)); } catch {} } });
  }, []);

  useEffect(() => {
    if (!spaceEnabled) return;
    const interval = setInterval(() => {
      setClones((prev) =>
        prev.map((c) =>
          c.status === "running"
            ? {
                ...c,
                cpuUsage: Math.max(0.5, Math.min(25, (c.cpuUsage ?? 4) + (Math.random() - 0.48) * 3)),
                memoryMb: Math.max(60, Math.min(480, (c.memoryMb ?? 120) + (Math.random() - 0.48) * 6)),
              }
            : c
        )
      );
    }, 2000);
    return () => clearInterval(interval);
  }, [spaceEnabled]);

  const saveClones = useCallback((next: ClonedApp[]) => {
    setClones(next);
    AsyncStorage.setItem("vs_clones", JSON.stringify(next));
  }, []);

  const saveActivity = useCallback((next: ActivityEvent[]) => {
    setActivityLog(next);
    AsyncStorage.setItem("vs_activity", JSON.stringify(next.slice(0, 100)));
  }, []);

  const addActivity = useCallback((type: ActivityType, message: string, appLabel?: string, appColor?: string) => {
    const event: ActivityEvent = { id: Crypto.randomUUID(), timestamp: Date.now(), type, message, appLabel, appColor };
    setActivityLog((prev) => {
      const next = [event, ...prev];
      AsyncStorage.setItem("vs_activity", JSON.stringify(next.slice(0, 100)));
      return next;
    });
  }, []);

  const clearActivity = useCallback(() => {
    setActivityLog([]);
    AsyncStorage.setItem("vs_activity", JSON.stringify([]));
  }, []);

  const setSpaceEnabled = useCallback((v: boolean) => {
    setSpaceEnabledState(v);
    AsyncStorage.setItem("vs_enabled", String(v));
    if (!v) {
      setClones((prev) => {
        const next = prev.map((c) =>
          c.status === "running" ? { ...c, status: "idle" as CloneStatus, cpuUsage: undefined, memoryMb: undefined } : c
        );
        AsyncStorage.setItem("vs_clones", JSON.stringify(next));
        return next;
      });
      addActivity("space_stop", "Virtual Space engine stopped");
    } else {
      addActivity("space_start", "Virtual Space engine started");
    }
  }, [addActivity]);

  const addClone = useCallback((clone: ClonedApp) => {
    setClones((prev) => {
      const next = [...prev, clone];
      AsyncStorage.setItem("vs_clones", JSON.stringify(next));
      return next;
    });
    addActivity("clone_add", `${clone.sourceLabel} (${clone.accountLabel}) cloned into Virtual Space`, clone.sourceLabel, clone.color);
  }, [addActivity]);

  const removeClone = useCallback((id: string) => {
    setClones((prev) => {
      const clone = prev.find((c) => c.id === id);
      const next = prev.filter((c) => c.id !== id);
      AsyncStorage.setItem("vs_clones", JSON.stringify(next));
      if (clone) {
        addActivity("clone_remove", `${clone.sourceLabel} (${clone.accountLabel}) removed from Virtual Space`, clone.sourceLabel, clone.color);
      }
      return next;
    });
  }, [addActivity]);

  const removeAllClones = useCallback(() => {
    setClones([]);
    AsyncStorage.setItem("vs_clones", JSON.stringify([]));
    addActivity("clone_remove", "All clones cleared from Virtual Space");
  }, [addActivity]);

  const launchClone = useCallback((id: string) => {
    setClones((prev) => {
      const clone = prev.find((c) => c.id === id);
      if (!clone) return prev;
      const next = prev.map((c) =>
        c.id === id
          ? { ...c, status: "running" as CloneStatus, lastOpened: Date.now(), cpuUsage: Math.random() * 6 + 2, memoryMb: 80 + Math.floor(Math.random() * 160) }
          : c
      );
      AsyncStorage.setItem("vs_clones", JSON.stringify(next));
      addActivity("launch", `${clone.sourceLabel} (${clone.accountLabel}) opened in Virtual Space`, clone.sourceLabel, clone.color);
      return next;
    });
  }, [addActivity]);

  const stopClone = useCallback((id: string) => {
    setClones((prev) => {
      const clone = prev.find((c) => c.id === id);
      const next = prev.map((c) =>
        c.id === id ? { ...c, status: "idle" as CloneStatus, cpuUsage: undefined, memoryMb: undefined } : c
      );
      AsyncStorage.setItem("vs_clones", JSON.stringify(next));
      if (clone) {
        addActivity("stop", `${clone.sourceLabel} (${clone.accountLabel}) stopped`, clone.sourceLabel, clone.color);
      }
      return next;
    });
  }, [addActivity]);

  const toggleStealth = useCallback((id: string) => {
    setClones((prev) => {
      const clone = prev.find((c) => c.id === id);
      const next = prev.map((c) => c.id === id ? { ...c, stealthMode: !c.stealthMode } : c);
      AsyncStorage.setItem("vs_clones", JSON.stringify(next));
      if (clone) {
        addActivity("stealth", `${clone.sourceLabel} stealth mode ${!clone.stealthMode ? "enabled" : "disabled"}`, clone.sourceLabel, clone.color);
      }
      return next;
    });
  }, [addActivity]);

  const setCloneJob = useCallback((job: CloneJob | null) => setCloneJobState(job), []);

  const setSettings = useCallback((s: SpaceSettings) => {
    setSettingsState(s);
    AsyncStorage.setItem("vs_settings", JSON.stringify(s));
  }, []);

  const runningClones = useMemo(() => clones.filter((c) => c.status === "running"), [clones]);
  const totalStorageMb = useMemo(() => clones.reduce((s, c) => s + c.storageUsedMb, 0), [clones]);

  const value = useMemo(() => ({
    spaceEnabled, setSpaceEnabled,
    clones, addClone, removeClone, removeAllClones, launchClone, stopClone, toggleStealth,
    cloneJob, setCloneJob,
    settings, setSettings,
    activityLog, addActivity, clearActivity,
    runningClones, totalStorageMb,
  }), [
    spaceEnabled, setSpaceEnabled,
    clones, addClone, removeClone, removeAllClones, launchClone, stopClone, toggleStealth,
    cloneJob, setCloneJob,
    settings, setSettings,
    activityLog, addActivity, clearActivity,
    runningClones, totalStorageMb,
  ]);

  return <SpaceContext.Provider value={value}>{children}</SpaceContext.Provider>;
}

export function useSpace() {
  const ctx = useContext(SpaceContext);
  if (!ctx) throw new Error("useSpace must be used within VMProvider");
  return ctx;
}

export const useVM = useSpace;
