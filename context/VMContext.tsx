import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type AppStatus = "installed" | "running" | "suspended" | "installing" | "failed";

export interface SandboxedApp {
  id: string;
  packageName: string;
  label: string;
  versionName: string;
  versionCode: number;
  apkPath: string;
  apkSizeMb: number;
  status: AppStatus;
  installedAt: number;
  lastLaunched?: number;
  permissions: string[];
  targetSdk: number;
  minSdk: number;
  cpuUsage?: number;
  memoryMb?: number;
  pid?: number;
  color: string;
}

export interface InstallJob {
  id: string;
  fileName: string;
  progress: number;
  stage: "parsing" | "extracting" | "linking" | "dexopt" | "done" | "failed";
  error?: string;
}

export interface ContainerConfig {
  androidVersion: string;
  sdk: number;
  cpuCores: number;
  memoryLimitMb: number;
  storageQuotaMb: number;
  isolateNetwork: boolean;
  fakeGps: boolean;
  interceptCamera: boolean;
  rootEmulation: boolean;
  xposedFramework: boolean;
  customUseragent: boolean;
  useragent: string;
}

interface VMContextValue {
  containerRunning: boolean;
  setContainerRunning: (v: boolean) => void;
  apps: SandboxedApp[];
  addApp: (app: SandboxedApp) => void;
  removeApp: (id: string) => void;
  launchApp: (id: string) => void;
  stopApp: (id: string) => void;
  installJob: InstallJob | null;
  setInstallJob: (job: InstallJob | null) => void;
  containerConfig: ContainerConfig;
  setContainerConfig: (cfg: ContainerConfig) => void;
  totalStorageUsedMb: number;
  runningApps: SandboxedApp[];
  cpuTotal: number;
  memTotal: number;
}

const VMContext = createContext<VMContextValue | null>(null);

const DEMO_APPS: SandboxedApp[] = [
  {
    id: "whatsapp",
    packageName: "com.whatsapp",
    label: "WhatsApp",
    versionName: "2.24.1.76",
    versionCode: 241076,
    apkPath: "/sdcard/Download/whatsapp.apk",
    apkSizeMb: 61.4,
    status: "installed",
    installedAt: Date.now() - 86400000 * 3,
    permissions: ["CAMERA", "MICROPHONE", "CONTACTS", "STORAGE", "NOTIFICATIONS"],
    targetSdk: 33,
    minSdk: 21,
    color: "#25D366",
  },
  {
    id: "instagram",
    packageName: "com.instagram.android",
    label: "Instagram",
    versionName: "320.0.0.35.70",
    versionCode: 531044849,
    apkPath: "/sdcard/Download/instagram.apk",
    apkSizeMb: 78.2,
    status: "installed",
    installedAt: Date.now() - 86400000 * 1,
    permissions: ["CAMERA", "MICROPHONE", "STORAGE", "LOCATION"],
    targetSdk: 34,
    minSdk: 23,
    color: "#E1306C",
  },
  {
    id: "telegram",
    packageName: "org.telegram.messenger",
    label: "Telegram",
    versionName: "10.11.1",
    versionCode: 4499,
    apkPath: "/sdcard/Download/telegram.apk",
    apkSizeMb: 49.7,
    status: "installed",
    installedAt: Date.now() - 86400000 * 5,
    permissions: ["CAMERA", "MICROPHONE", "CONTACTS", "STORAGE"],
    targetSdk: 34,
    minSdk: 21,
    color: "#0088CC",
  },
];

const DEFAULT_CONFIG: ContainerConfig = {
  androidVersion: "14",
  sdk: 34,
  cpuCores: 2,
  memoryLimitMb: 1024,
  storageQuotaMb: 4096,
  isolateNetwork: false,
  fakeGps: false,
  interceptCamera: false,
  rootEmulation: false,
  xposedFramework: false,
  customUseragent: false,
  useragent: "Dalvik/2.1.0 (Linux; U; Android 14; Pixel 7 Build/UP1A.231105.003)",
};

export function VMProvider({ children }: { children: ReactNode }) {
  const [containerRunning, setContainerRunningState] = useState(false);
  const [apps, setApps] = useState<SandboxedApp[]>(DEMO_APPS);
  const [installJob, setInstallJobState] = useState<InstallJob | null>(null);
  const [containerConfig, setContainerConfigState] = useState<ContainerConfig>(DEFAULT_CONFIG);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem("vc_apps").then((v) => {
      if (v) {
        try { setApps(JSON.parse(v)); } catch {}
      }
    });
    AsyncStorage.getItem("vc_config").then((v) => {
      if (v) {
        try { setContainerConfigState(JSON.parse(v)); } catch {}
      }
    });
    AsyncStorage.getItem("vc_running").then((v) => {
      if (v === "true") setContainerRunningState(true);
    });
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (containerRunning) {
      interval = setInterval(() => setTick((t) => t + 1), 2000);
    }
    return () => clearInterval(interval);
  }, [containerRunning]);

  const setContainerRunning = (v: boolean) => {
    setContainerRunningState(v);
    AsyncStorage.setItem("vc_running", String(v));
    if (!v) {
      setApps((prev) =>
        prev.map((a) => (a.status === "running" ? { ...a, status: "suspended", cpuUsage: undefined, memoryMb: undefined, pid: undefined } : a))
      );
    }
  };

  const saveApps = (next: SandboxedApp[]) => {
    setApps(next);
    AsyncStorage.setItem("vc_apps", JSON.stringify(next));
  };

  const addApp = (app: SandboxedApp) => {
    saveApps([...apps, app]);
  };

  const removeApp = (id: string) => {
    saveApps(apps.filter((a) => a.id !== id));
  };

  const launchApp = (id: string) => {
    if (!containerRunning) return;
    const pid = 1000 + Math.floor(Math.random() * 8000);
    saveApps(
      apps.map((a) =>
        a.id === id
          ? { ...a, status: "running", lastLaunched: Date.now(), pid, cpuUsage: Math.random() * 8 + 1, memoryMb: 80 + Math.floor(Math.random() * 180) }
          : a
      )
    );
  };

  const stopApp = (id: string) => {
    saveApps(
      apps.map((a) =>
        a.id === id ? { ...a, status: "suspended", cpuUsage: undefined, memoryMb: undefined, pid: undefined } : a
      )
    );
  };

  const setInstallJob = (job: InstallJob | null) => setInstallJobState(job);

  const setContainerConfig = (cfg: ContainerConfig) => {
    setContainerConfigState(cfg);
    AsyncStorage.setItem("vc_config", JSON.stringify(cfg));
  };

  const runningApps = apps.filter((a) => a.status === "running");

  const totalStorageUsedMb = apps.reduce((sum, a) => sum + a.apkSizeMb, 0);

  const cpuTotal = runningApps.reduce((s, a) => s + (a.cpuUsage ?? 0), 0);
  const memTotal = runningApps.reduce((s, a) => s + (a.memoryMb ?? 0), 0);

  const value = useMemo(
    () => ({
      containerRunning,
      setContainerRunning,
      apps,
      addApp,
      removeApp,
      launchApp,
      stopApp,
      installJob,
      setInstallJob,
      containerConfig,
      setContainerConfig,
      totalStorageUsedMb,
      runningApps,
      cpuTotal,
      memTotal,
    }),
    [containerRunning, apps, installJob, containerConfig, tick]
  );

  return <VMContext.Provider value={value}>{children}</VMContext.Provider>;
}

export function useVM() {
  const ctx = useContext(VMContext);
  if (!ctx) throw new Error("useVM must be used within VMProvider");
  return ctx;
}
