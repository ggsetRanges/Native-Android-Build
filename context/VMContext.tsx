import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface MediaItem {
  id: string;
  name: string;
  type: "video" | "photo";
  uri: string;
  duration?: number;
  injecting: boolean;
}

export interface DeviceProfile {
  id: string;
  name: string;
  model: string;
  manufacturer: string;
  androidVersion: string;
  sdk: string;
  fingerprint: string;
}

export interface SensorConfig {
  spoofAccel: boolean;
  accelX: number;
  accelY: number;
  accelZ: number;
  spoofGyro: boolean;
  gyroX: number;
  gyroY: number;
  gyroZ: number;
  spoofBuild: boolean;
  spoofProcFs: boolean;
}

export interface VMSettings {
  interceptCamera1: boolean;
  interceptCamera2: boolean;
  interceptCameraX: boolean;
  injectAudio: boolean;
  microGEnabled: boolean;
  hardwareAccel: boolean;
  softwareYUVFallback: boolean;
}

interface VMContextValue {
  isRunning: boolean;
  setIsRunning: (v: boolean) => void;
  sessionDuration: number;
  mediaItems: MediaItem[];
  addMediaItem: (item: MediaItem) => void;
  removeMediaItem: (id: string) => void;
  setInjecting: (id: string, injecting: boolean) => void;
  activeMediaId: string | null;
  profiles: DeviceProfile[];
  activeProfileId: string | null;
  setActiveProfileId: (id: string) => void;
  sensorConfig: SensorConfig;
  setSensorConfig: (cfg: SensorConfig) => void;
  vmSettings: VMSettings;
  setVMSettings: (s: VMSettings) => void;
  framesInjected: number;
  droppedFrames: number;
}

const VMContext = createContext<VMContextValue | null>(null);

const DEFAULT_PROFILES: DeviceProfile[] = [
  {
    id: "pixel7",
    name: "Pixel 7 Pro",
    model: "Pixel 7 Pro",
    manufacturer: "Google",
    androidVersion: "14",
    sdk: "34",
    fingerprint: "google/cheetah/cheetah:14/UD1A.231105.004/11010452:user/release-keys",
  },
  {
    id: "s23ultra",
    name: "Galaxy S23 Ultra",
    model: "SM-S918B",
    manufacturer: "Samsung",
    androidVersion: "13",
    sdk: "33",
    fingerprint: "samsung/b0q/b0q:13/TP1A.220624.014/S918BXXU3BWKE:user/release-keys",
  },
  {
    id: "op12",
    name: "OnePlus 12",
    model: "CPH2583",
    manufacturer: "OnePlus",
    androidVersion: "14",
    sdk: "34",
    fingerprint: "OnePlus/CPH2583/OP593AL1:14/UKQ1.230924.001/T.22e9e8b_84:user/release-keys",
  },
  {
    id: "a54",
    name: "Galaxy A54",
    model: "SM-A546B",
    manufacturer: "Samsung",
    androidVersion: "14",
    sdk: "34",
    fingerprint: "samsung/a54xnsxx/a54x:14/UP1A.231005.007/A546BXXS5DXL1:user/release-keys",
  },
];

const DEFAULT_SENSOR: SensorConfig = {
  spoofAccel: false,
  accelX: 0.08,
  accelY: 9.78,
  accelZ: 0.12,
  spoofGyro: false,
  gyroX: 0.001,
  gyroY: -0.002,
  gyroZ: 0.0,
  spoofBuild: false,
  spoofProcFs: false,
};

const DEFAULT_SETTINGS: VMSettings = {
  interceptCamera1: true,
  interceptCamera2: true,
  interceptCameraX: true,
  injectAudio: false,
  microGEnabled: false,
  hardwareAccel: true,
  softwareYUVFallback: true,
};

export function VMProvider({ children }: { children: ReactNode }) {
  const [isRunning, setIsRunningState] = useState(false);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [activeMediaId, setActiveMediaId] = useState<string | null>(null);
  const [activeProfileId, setActiveProfileIdState] = useState<string | null>("pixel7");
  const [sensorConfig, setSensorConfigState] = useState<SensorConfig>(DEFAULT_SENSOR);
  const [vmSettings, setVMSettingsState] = useState<VMSettings>(DEFAULT_SETTINGS);
  const [framesInjected, setFramesInjected] = useState(0);
  const [droppedFrames, setDroppedFrames] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem("vm_sensor_config").then((v) => {
      if (v) setSensorConfigState(JSON.parse(v));
    });
    AsyncStorage.getItem("vm_settings").then((v) => {
      if (v) setVMSettingsState(JSON.parse(v));
    });
    AsyncStorage.getItem("vm_active_profile").then((v) => {
      if (v) setActiveProfileIdState(v);
    });
    AsyncStorage.getItem("vm_media_items").then((v) => {
      if (v) setMediaItems(JSON.parse(v));
    });
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => {
        setSessionDuration((d) => d + 1);
        setFramesInjected((f) => f + 30 + Math.floor(Math.random() * 3));
        if (Math.random() < 0.05) setDroppedFrames((d) => d + 1);
      }, 1000);
    } else {
      setSessionDuration(0);
      setFramesInjected(0);
      setDroppedFrames(0);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const setIsRunning = (v: boolean) => setIsRunningState(v);

  const addMediaItem = (item: MediaItem) => {
    setMediaItems((prev) => {
      const next = [...prev, item];
      AsyncStorage.setItem("vm_media_items", JSON.stringify(next));
      return next;
    });
  };

  const removeMediaItem = (id: string) => {
    setMediaItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      AsyncStorage.setItem("vm_media_items", JSON.stringify(next));
      return next;
    });
    if (activeMediaId === id) setActiveMediaId(null);
  };

  const setInjecting = (id: string, injecting: boolean) => {
    setMediaItems((prev) => {
      const next = prev.map((i) => ({ ...i, injecting: i.id === id ? injecting : false }));
      AsyncStorage.setItem("vm_media_items", JSON.stringify(next));
      return next;
    });
    setActiveMediaId(injecting ? id : null);
  };

  const setActiveProfileId = (id: string) => {
    setActiveProfileIdState(id);
    AsyncStorage.setItem("vm_active_profile", id);
  };

  const setSensorConfig = (cfg: SensorConfig) => {
    setSensorConfigState(cfg);
    AsyncStorage.setItem("vm_sensor_config", JSON.stringify(cfg));
  };

  const setVMSettings = (s: VMSettings) => {
    setVMSettingsState(s);
    AsyncStorage.setItem("vm_settings", JSON.stringify(s));
  };

  const value = useMemo(() => ({
    isRunning,
    setIsRunning,
    sessionDuration,
    mediaItems,
    addMediaItem,
    removeMediaItem,
    setInjecting,
    activeMediaId,
    profiles: DEFAULT_PROFILES,
    activeProfileId,
    setActiveProfileId,
    sensorConfig,
    setSensorConfig,
    vmSettings,
    setVMSettings,
    framesInjected,
    droppedFrames,
  }), [isRunning, sessionDuration, mediaItems, activeMediaId, activeProfileId, sensorConfig, vmSettings, framesInjected, droppedFrames]);

  return <VMContext.Provider value={value}>{children}</VMContext.Provider>;
}

export function useVM() {
  const ctx = useContext(VMContext);
  if (!ctx) throw new Error("useVM must be used within VMProvider");
  return ctx;
}
