# Firebase Setup Guide - RobuxReward

This guide contains everything you need to know about setting up and deploying Firebase Authentication, Firestore, and Admin access roles for **RobuxReward**.

## 1. Firebase Suite Initialization

To link this applet with your Firebase Project:
1. Navigate to the **Firebase Console** ([console.firebase.google.com](https://console.firebase.google.com/)).
2. Create a new Firebase project (or use an existing one).
3. Under Project Overview, click on the **Web Icon** (`</>`) to register a web application.
4. Name the application `RobuxReward` and copy the configuration details generated inside the initialization block.
5. In your local client file `src/lib/firebase.ts`, update the `firebaseConfig` object with your custom fields:
```typescript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

---

## 2. Activate Firebase Authentication
1. Go to the **Build > Authentication** section inside your Firebase console.
2. Click **Get Started**, select **Sign-in Method**, and enable **Email/Password**.
3. Save settings.

---

## 3. Activate Cloud Firestore Database
1. Go to the **Build > Firestore Database** section.
2. Click **Create Database**.
3. Select your preferred Firestore location region (e.g., `us-east1` or `asia-southeast1`).
4. Select **Start in Production Mode** (our local `firestore.rules` will automatically configure strict security when deployed!).
5. Click Enable.

---

## 4. Firestore Collections Architecture

The platform manages four collection nodes:

### Collection: `users`
- **Document ID**: `[UID]` (user's authentication UID)
- **Fields**:
  - `uid`: string (unique identifier)
  - `email`: string
  - `robloxUsername`: string (the associated target character)
  - `coins`: number (current reward balance)
  - `createdAt`: string (ISO date string)
  - `role`: string (`"user"` or `"admin"`)
  - `dailyBonusLastClaimed`: string (ISO date of last daily claim)
  - `referralCode`: string (unique 8-character code)
  - `referredBy`: string (UID of referrer)
  - `referralsCount`: number (registered friends)
  - `lastAdClaimedAt`: string (ISO date of last ad watched)

### Collection: `reward_history`
- **Document ID**: Auto-generated ID
- **Fields**:
  - `userId`: string
  - `robloxUsername`: string
  - `coinsEarned`: number
  - `type`: string (`"ad"`, `"daily"`, `"referral_bonus"`, `"admin_adjustment"`)
  - `timestamp`: string (ISO date)

### Collection: `redeems`
- **Document ID**: Auto-generated ID
- **Fields**:
  - `id`: string
  - `userId`: string
  - `email`: string
  - `robloxUsername`: string
  - `rewardOption`: string (e.g., `"100 Robux Reward Bundle"`)
  - `coinsSpent`: number (points cost)
  - `status`: string (`"Pending"`, `"Approved"`, `"Rejected"`)
  - `createdAt`: string (ISO date)
  - `processedAt`: string (ISO date, if approved/rejected)
  - `adminComment`: string (moderation reviews)

---

## 5. Deployment of Firestore Security Rules

Deploying `firestore.rules` is vital to prevent balance tampering and shadow-writing.

### CLI Method
1. Install Firebase tools globally: `npm install -g firebase-tools`
2. Log in to your account: `firebase login`
3. Associate your project: `firebase use --add [YOUR_PROJECT_ID]`
4. Deploy rules: `firebase deploy --only firestore:rules`

Alternatively, you can copy the full contents of the `firestore.rules` file in this repository and paste them directly into the **Rules** tab of your Firestore Database UI inside the Firebase console, then click **Publish**.

---

## 6. How to Configure an Admin Account

To access the Admin Command Node:
1. Create a normal account via the application's register page.
2. Go to the **Firebase Console > Firestore Database > users** collection.
3. Locate the document corresponding to your account's email/UID.
4. Modify the `role` field from `"user"` to `"admin"`.
5. Refresh the RobuxReward page. A new **Admin Panel** link will appear in your top navigation bar!
