# VirtuSpace — Android Sandbox App

A "Parallel Space" style mobile app that lets users install APKs into an isolated Android sandbox container, manage running apps, and configure the container environment. Built with Expo (React Native) + Express backend.

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express + TypeScript, serves on port 5000
- **State**: React Context (VMContext) + AsyncStorage for persistence
- **Fonts**: Space Grotesk (@expo-google-fonts/space-grotesk)

## App Structure

### Tabs
| Tab | File | Description |
|---|---|---|
| Apps | `app/(tabs)/index.tsx` | Grid of sandboxed apps, launch/stop/uninstall |
| Install | `app/(tabs)/install.tsx` | APK file picker, install progress pipeline |
| Processes | `app/(tabs)/processes.tsx` | Running process monitor with CPU/RAM metrics |
| Container | `app/(tabs)/container.tsx` | Sandbox config: Android version, RAM, isolation |

### Context
- `context/VMContext.tsx` — All VM/sandbox state (apps, container config, install jobs, process metrics)

### Theme
- Dark theme only, defined in `constants/colors.ts`
- Primary accent: `#00D4FF` (cyan)
- Background: `#080b10` (near-black)

## Key Features
- Install APKs by browsing device files (`expo-document-picker`)
- Simulated installation pipeline (parse → extract → link → dexopt → done)
- Launch apps inside the sandbox container
- Real-time CPU/RAM per-process monitoring (simulated)
- Container config: Android version, CPU cores, RAM limit, storage quota
- Isolation options: network isolation, GPS spoofing, camera interception, root emulation, Xposed

## Workflows
- **Start Frontend**: `npm run expo:dev` — Expo dev server on port 8081
- **Start Backend**: `npm run server:dev` — Express server on port 5000

## Packages Added
- `@expo-google-fonts/space-grotesk` — Typography
- `expo-crypto` — UUID generation
- `expo-document-picker` — APK file selection
