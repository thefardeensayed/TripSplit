# TripSplit — Sunlit Travel OS

TripSplit is a full-stack solo and group travel planning, shared UPI kitty management, and real-time expense-splitting web application built with **React (Vite)**, **Node.js / Express**, **Socket.IO**, and **MongoDB**.

---

## Features

- **Solo & Group Trip Modes:** Plan personal getaways or multi-member squad trips with shareable invite codes (`?join=CODE`) and role-based member management.
- **Organizer Trip Completion Lock:** Trip organizers can mark a trip as **Completed & Locked** (or reopen it), locking further edits to expenses, splits, bookings, itineraries, and vault uploads while preserving read access and exports.
- **Expenses, Smart Splits & Minimum Settlements:**
  - Log quick expenses, scan receipts, or apply custom split presets via **Smart Split**.
  - Track pooled funds via **Shared UPI Kitty** (excluded from member-to-member debts).
  - Automatically compute minimum settlement transactions with **Pay UPI** settlement logging.
- **Real-Time Collaboration:** Live trip syncing and squad chat powered by **Socket.IO**, plus local `localStorage` fallback when offline.
- **AI Itinerary, Route Map & Copilot:** Generate and vote on itineraries, map trip routes, and query an AI expense assistant.
- **Bookings, Document Vault & Exports:**
  - Simulate Hotel, Train, Bus, and Flight bookings with automatic expense logging.
  - Upload and download travel tickets/IDs (up to 1.5 MB) in the **Trip Vault**.
  - Export expense ledgers and settlement reports to **CSV** and **PDF**, or view **Trip Wrapped** snapshots.

---

## Tech Stack

- **Frontend (`client/`):** React 19, Vite, Lucide React, Socket.IO Client
- **Backend (`server/`):** Node.js, Express, Socket.IO, MongoDB / Mongoose

---

## Project Structure

```text
TripSplit/
├── client/                 # Vite + React frontend
│   ├── src/
│   │   ├── components/     # AuthGate, RoyalModals, UpiSettlementModal
│   │   ├── modules/        # Onboarding, Itinerary, Expenses, AI, Map, Memories, Squad
│   │   ├── services/       # REST API & Socket.IO client (tripApi.js)
│   │   ├── utils/          # Settlement engine & CSV/PDF report exporters
│   │   └── App.jsx         # Main workspace & organizer lock logic
│   └── vercel.json         # SPA routing rewrite config for Vercel
├── server/                 # Express + Socket.IO + MongoDB backend
└── .gitignore
