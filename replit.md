# SehatSaathi AI Workspace

## Overview

pnpm workspace monorepo — a full-stack mobile health companion app for elders with AI features, medicine reminders, SOS alerts, and multilingual support.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (available, not yet used)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Mobile**: Expo (React Native) with Expo Router

## Artifacts

- **sehatsaathi** (Mobile App): Full SehatSaathi AI app — language selection, OTP login, onboarding, home screen, reminders, AI scan screens, profile, SOS
- **api-server** (API Server): Express backend with AI analysis routes (Anthropic Claude), Twilio SMS (SOS + OTP), health check

## SehatSaathi AI Features

### Authentication
- Firebase Phone Auth (OTP) via Twilio SMS
- Demo: phone 8446530525, OTP 12345
- Persistent session with AsyncStorage

### Multilingual Support
- English, Hindi, Marathi, Tamil, Bengali
- Language selection on first launch, changeable in profile
- Voice assistant reads content in selected language (Web Speech API)

### AI Features (Anthropic Claude Vision)
- **Pill Identifier**: Camera → identify medicine → name + how to take
- **Prescription Scanner**: OCR → extract medicines → auto-create reminders
- **Health Report Analyzer**: Upload report → brief advice

### Medicine Reminders
- Manual and auto (from prescription)
- Evenly-spaced timing based on frequency (1-5x/day)
- Stock count tracking with low-stock alerts
- Taken/Skipped tracking

### SOS Emergency System
- GPS location via navigator.geolocation / expo-location
- Google Maps link generation
- Twilio SMS to all emergency contacts
- Vibration alert

### Navigation Flow
- Splash → Language → Login (OTP) → Onboarding → Home
- Tabs: Home | Reminders | Profile
- Scan screens: Medicine, Prescription, Report

## Environment Secrets Required
- `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`
- `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
- `SESSION_SECRET`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/sehatsaathi run dev` — run mobile app

## API Routes

- `POST /api/auth/send-otp` — Send OTP via Twilio
- `POST /api/auth/verify-otp` — Verify OTP
- `POST /api/ai/identify-pill` — Identify medicine from image (Claude Vision)
- `POST /api/ai/analyze-prescription` — OCR prescription, extract medicines
- `POST /api/ai/analyze-report` — Analyze health report, give advice
- `POST /api/sos` — Send emergency SMS to all contacts
