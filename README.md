# RobuxReward

A high-polish, full-stack, production-ready rewards platform where users earn reward coins by watching rewarded sponsor video ads, and redeem them directly for official Robux bundles. 

Built with **React**, **TypeScript**, **Framer Motion**, **Tailwind CSS v4**, **Node.js (Express)**, and **Firebase Suite (Firestore + Authentication)**.

## Project Structure

```
/
├── firebase-blueprint.json  - Firestore schema design configuration
├── firestore.rules          - Zero-Trust secure attribute-based access control rules
├── package.json             - Main full-stack node module configurations
├── README.md                - Setup instructions and guidelines
├── FIREBASE_GUIDE.md        - Step-by-step setup guide for Firebase auth and Firestore
├── tsconfig.json            - TypeScript strict rules definitions
├── vite.config.ts           - Vite bundling and dev proxy configuration
├── server.ts                - Node.js + Express backend server
├── index.html               - Frontend main entry point
└── src/
    ├── main.tsx             - Client-side launcher
    ├── App.tsx              - Client-side application router & layout controller
    ├── index.css            - Tailwind import and typography setup
    ├── types.ts             - Shared data contracts & TypeScript models
    ├── context/
    │   └── AppContext.tsx   - Global app states (user profile, coin balances, toasts)
    └── components/
        ├── Navbar.tsx       - Adaptive mobile-desktop navigation bar
        ├── Toast.tsx        - Custom overlay notification system
        ├── LandingPage.tsx  - Dark-mode gaming welcome screen
        ├── AuthScreens.tsx  - Safe login, registration, and reset interfaces
        ├── Dashboard.tsx    - User rewards dashboard with ad simulator
        ├── RedeemPanel.tsx  - Coins-to-Robux redemption portal
        ├── HistoryPanel.tsx - Transcripts of earning events & order states
        ├── LeaderboardPanel.tsx - Referral program & global hall of fame
        └── AdminPanel.tsx   - Stats, moderation queue, and coin balances adjustment
```

## Setup & Running Instructions

### 1. Prerequisites
- Ensure you have **Node.js (v18+)** and **npm** installed on your workstation.

### 2. Install Dependencies
Run the standard package manager installer in the root workspace directory:
```bash
npm install
```

### 3. Setup Environment Configuration
Create a `.env` file in the root directory and add your Firebase credentials:
```env
GEMINI_API_KEY="YOUR_KEY"
APP_URL="http://localhost:3000"
```

### 4. Running the Application
To launch the full-stack system in development mode (which loads Vite's compiler inside Express's server at Port 3000):
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:3000` to interact with the application.

### 5. Compiling & Production Build
To package both the React bundle and compile the Express backend server into a production-optimized file structure:
```bash
npm run build
npm start
```
The application will bundle client static files into `dist/` and build the server as a unified file inside `dist/server.cjs`.

---

## Security Features
- **Zero-Trust Rules**: Direct client-side writes to coin balances are completely locked down in `firestore.rules`.
- **Server Verification**: Ad reward completions, daily login bonuses, and coin deductions are fully verified and written through the backend Express server running with Admin SDK tokens.
- **Strict Cooldowns**: Ads are rate-limited to 30-second cooldowns, and daily bonuses can only be claimed once every 24 hours. Both cooldown check validations run server-side in Firestore transactions to prevent duplicate clicks and replay attacks.
