# VirtuSpace — Android Parallel Space / App Cloner

A Parallel Space style mobile app (like LBE Parallel Space, Dual Space) that lets users clone installed Android apps to run multiple accounts simultaneously in an isolated Virtual Space. Built with Expo (React Native) + Express backend.

## Core Concept

- **Virtual Space Engine**: An in-app sandbox that must be started before running clones
- **App Cloning**: Pick from 20 popular apps, clone them with custom account labels
- **Data Isolation**: Each clone has its own storage, session, and account — completely separate
- **Multi-Account**: Clone WhatsApp twice = run 2 independent WhatsApp accounts at once
- **Stealth Mode**: Hide cloned app icons from the main device launcher
- **Activity Feed**: Timeline of all Virtual Space events

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express + TypeScript, serves on port 5000
- **State**: React Context (VMContext/SpaceContext) + AsyncStorage for persistence
- **Fonts**: Space Grotesk (@expo-google-fonts/space-grotesk)

## App Tabs

| Tab | File | Description |
|---|---|---|
| Space | `app/(tabs)/index.tsx` | 2-column grid of cloned apps, launch/stop/stealth per clone |
| Clone | `app/(tabs)/install.tsx` | Browse 20 apps, pick account label, clone with animation |
| Activity | `app/(tabs)/processes.tsx` | Event timeline with filter pills |
| Settings | `app/(tabs)/container.tsx` | Space config: isolation, stealth, lock, storage, about |

## Context: context/VMContext.tsx

Exports:
- `ClonedApp` — a cloned app instance with its own storage, account, status
- `CloneJob` — active cloning progress (reading → isolating → account → done)
- `SpaceSettings` — global Virtual Space settings
- `ActivityEvent` — timeline entry
- `VMProvider` — wraps the app
- `useSpace()` / `useVM()` — hook to access all context

## Packages

- `@expo-google-fonts/space-grotesk` — Typography
- `expo-crypto` — UUID generation
- `expo-document-picker` — (installed, unused after refactor)

## Workflows

- **Start Frontend**: `npm run expo:dev` — Expo dev server on port 8081
- **Start Backend**: `npm run server:dev` — Express server on port 5000
