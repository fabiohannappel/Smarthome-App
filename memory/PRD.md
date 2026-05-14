# SmartHome App — PRD

## Original Problem Statement
> Baue mir eine SmartHome App, wo ich alle Geräte, die ich besitze verbinden kann, um alles über eine App zu steuern

## User Personas
- **Hauptnutzer:** Privatperson mit gemischten Smart-Home-Geräten (Tuya/Smart Life Lampen, TP-Link Tapo Steckdosen, Tile Tracker, Apple iPhone/AirTags).
- **Admin:** seedet/wartet die App, schaut den Activity-Log und globalen Status.

## Core Requirements (static)
- Verbindet alle Geräte des Nutzers in einer App
- Authentifizierung (JWT, E-Mail + Passwort)
- Geräte aus Kategorien: Beleuchtung, Klima, Sicherheit, Multimedia, Sensoren, Tracker
- 3rd-Party-Integrationen: Tuya, TP-Link Tapo, Tile, Apple iCloud Find My
- Szenen/Automation (mehrere Geräte mit einem Klick)
- Karten-Ansicht für Tracker
- Aktivitätsprotokoll

## Architecture
- **Backend**: FastAPI + Motor (MongoDB), Bcrypt + PyJWT, Fernet für Credentials-Encryption-at-rest
- **Frontend**: React 19 + React Router 7 + Tailwind + Shadcn/UI + Sonner + react-leaflet (OpenStreetMap)
- **MongoDB Collections**: users, rooms, devices, scenes, activity_log, integrations, login_attempts, password_reset_tokens

## What's Been Implemented

### 2026-05-14 — Iteration 1 (MVP)
- JWT-Auth (Register/Login/Logout/Me/Refresh) mit Bcrypt, httpOnly-Cookies + Bearer-Fallback
- Brute-Force-Schutz (5 Versuche → 15 min Sperre)
- Admin-Seeding auf Startup
- CRUD: Räume, Geräte, Szenen, Aktivitätsprotokoll
- Dashboard, Räume, Geräte, Szenen, Aktivität Pages
- Modern-Dark Design (Outfit/Work Sans, Neumorphism-Cards, Amber/Azure Accents)
- 7 Basis-Gerätetypen: light, thermostat, camera, lock, sensor, tv, speaker
- Backend: 16/16 Tests grün. Frontend: 100% E2E grün.

### 2026-05-14 — Iteration 2 (Integrationen)
- **Auto-Seeding entfernt**: neue Accounts starten leer
- **4 neue Gerätetypen**: tuya_device, tapo_device, tile_tracker, apple_device
- **Integrationen-Seite** für Tuya / Tapo / Tile / iCloud mit Credentials-Dialog
- **Backend-Sync-Endpoints** via tinytuya / PyP100 / pytile / pyicloud
- **2FA-Flow** für iCloud
- **Fernet-Encryption** für gespeicherte Credentials
- **Karten-Seite** (react-leaflet + CARTO Dark Tiles) zeigt Tile- und Apple-Geräte mit Standort
- Backend: 21/21 Tests grün. Frontend: 100% E2E grün.

## Prioritized Backlog

### P1 (next)
- Reale Hardware-Adapter robuster machen (Tapo IP-Discovery, iCloud Session-Persistenz für 2FA-Refresh)
- Geräte-Detail-Seite mit History-Chart (Stromverbrauch, Temperatur über Zeit)
- Zeitgesteuerte Szenen / Automatisierungen (Cron-Jobs)
- Geofencing für Anwesenheits-Trigger

### P2
- Sprachsteuerung (Web Speech API)
- Energie-Statistik-Dashboard
- Multi-User pro Haushalt (Familien-Konten mit Rollen)
- Push-Notifications (Web Push API) bei Bewegung / Tür offen
- Mobile-PWA-Manifest + Install-Prompt

## Test Credentials
Siehe `/app/memory/test_credentials.md`.

## Known Limitations / MOCKED
- **Tile** und **Apple iCloud** Integrationen verwenden Community-Bibliotheken (`pytile`, `pyicloud`) ohne offizielle API-Unterstützung — können bei Server-seitigen Änderungen ausfallen
- **Tapo** Cloud-API ist nicht öffentlich; aktuelle Implementierung benötigt lokale IP des Geräts (funktioniert nur, wenn Backend auf demselben Netz wäre — daher in der Cloud-Preview rein als Konfigurations-UI gedacht)
- **Echtgeräte-Befehle** werden für noch nicht via Sync importierte Geräte nur in der DB persistiert (kein physisches Hardware-Kommando)
