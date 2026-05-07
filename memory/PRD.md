# Tringo — Product Requirements

## Overview
Premium mobile-first SaaS for residential building management (Apple/Airbnb/fintech-inspired).
Stack: Expo (React Native) + FastAPI + MongoDB. Light/Dark theme; deep red (#AE000A) primary.

## Auth
- Mobile OTP login (mock: any phone, OTP `123456`)
- First-time onboarding: name + role (Owner / Tenant / Family)
- Building + flat auto-assigned from seed (Marina Heights · Tower A)

## Tabs
1. **Home** — header (avatar, greeting, building/flat), Quick Actions (Complaint, Book, Visitor, Pay), announcement banner, my activity stats, hero card, feature grid, "Ask Tringo" FAB.
2. **Activity** — tabbed ticket list (All / Open / In Progress / Resolved), SLA timer, status badge. Detail screen with timeline and chat.
3. **Community** — Announcements + Community Feed (post, like, comment, polls).
4. **Marketplace** — Buy/Sell + Services tabs.
5. **Profile** — avatar, role badge, phone visibility toggle, residence info, theme switcher (Light/Dark/System), sign out.

## Flows
- Complaint: type, title, description, priority → status flow Submitted → Assigned → In Progress → Resolved.
- Booking: amenity, day picker (next 7), slot picker → confirmed booking.
- Visitor: name + purpose (guest/delivery) → QR pass via `react-native-qrcode-svg`.
- Payments: pending dues with seeded demo invoices, pay-now (mock), history.
- Ask Tringo: chat assistant with rule-based answers.

## Backend (FastAPI + MongoDB)
Modules: users, buildings, units, complaints, bookings, visitors, announcements, posts, listings, payments. Auto-seeds building, units, and announcements on first startup.

## Design System
- Primary #AE000A; Light bg #FAFAFA / surfaces #FFFFFF; Dark bg #0B0B0C / surfaces #1A1B1E.
- Gradient FAB & primary buttons (#AE000A → #DC2626).
- 16-20px rounded cards, soft shadows, blur tab bar on iOS.

## Smart enhancement
"Ask Tringo" assistant accelerates common asks (complaints/bookings/dues) → reduces support load and improves resident retention.

## Out of scope (MVP)
- Real SMS via Twilio (mock OTP)
- Real Stripe payments (mock pay-now)
- Full Arabic translations (RTL ready via flexbox)
