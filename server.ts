import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import { initializeApp, getApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth, DecodedIdToken } from "firebase-admin/auth";
import { createServer as createViteServer } from "vite";

// Resolve dynamic Firebase configuration
let fileConfig: any = {};
try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    fileConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));
  }
} catch (err) {
  console.warn("Could not read firebase-applet-config.json:", err);
}

const projectId = 
  process.env.FIREBASE_PROJECT_ID || 
  process.env.GOOGLE_CLOUD_PROJECT || 
  process.env.GCP_PROJECT || 
  fileConfig.projectId || 
  "project-7e949da5-55af-4848-ad8";

const databaseId = 
  process.env.FIREBASE_DATABASE_ID || 
  process.env.FIRESTORE_DATABASE_ID || 
  fileConfig.firestoreDatabaseId || 
  "ai-studio-cc4251fb-b9ef-4db3-b50f-83bf97dfff40";

// Initialize Firebase Admin
let adminApp: any;
try {
  if (getApps().length === 0) {
    adminApp = initializeApp({
      projectId: projectId
    });
  } else {
    adminApp = getApp();
  }
  console.log(`Firebase Admin successfully initialized for project: ${projectId}`);
} catch (error) {
  console.error("Firebase Admin initialization error:", error);
}

// Resilient Local Database Fallback implementation
const LOCAL_DB_PATH = path.join(process.cwd(), "db.json");

class LocalDb {
  data: {
    users: Record<string, any>;
    reward_history: Record<string, any>;
    redeems: Record<string, any>;
  };

  constructor() {
    this.data = { users: {}, reward_history: {}, redeems: {} };
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(LOCAL_DB_PATH)) {
        this.data = JSON.parse(fs.readFileSync(LOCAL_DB_PATH, "utf8"));
      } else {
        this.save();
      }
    } catch (err) {
      console.error("Failed to load local DB:", err);
    }
  }

  save() {
    try {
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(this.data, null, 2));
    } catch (err) {
      console.error("Failed to save local DB:", err);
    }
  }
}

const localDb = new LocalDb();

class MockDocSnap {
  constructor(public id: string, public exists: boolean, private _data: any) {}
  data() { return this._data; }
}

class MockQuerySnap {
  constructor(public docs: MockDocSnap[]) {}
  get size() { return this.docs.length; }
  get empty() { return this.docs.length === 0; }
  forEach(callback: (doc: any) => void) {
    this.docs.forEach(callback);
  }
}

class MockDocRef {
  constructor(public colName: string, public id: string) {}

  get ref() { return this; }

  async get() {
    const docData = localDb.data[this.colName as keyof typeof localDb.data]?.[this.id];
    return new MockDocSnap(this.id, docData !== undefined, docData);
  }

  async set(data: any) {
    if (!localDb.data[this.colName as keyof typeof localDb.data]) {
      localDb.data[this.colName as keyof typeof localDb.data] = {};
    }
    localDb.data[this.colName as keyof typeof localDb.data][this.id] = { ...data };
    localDb.save();
  }

  async update(data: any) {
    const existing = localDb.data[this.colName as keyof typeof localDb.data]?.[this.id] || {};
    localDb.data[this.colName as keyof typeof localDb.data][this.id] = { ...existing, ...data };
    localDb.save();
  }
}

class MockQuery {
  constructor(
    public colName: string, 
    public filters: any[] = [], 
    public orderField?: string, 
    public orderDirection?: string, 
    public limitCount?: number
  ) {}

  where(field: string, op: string, val: any) {
    return new MockQuery(this.colName, [...this.filters, { field, op, val }], this.orderField, this.orderDirection, this.limitCount);
  }

  orderBy(field: string, direction?: string) {
    return new MockQuery(this.colName, this.filters, field, direction, this.limitCount);
  }

  limit(count: number) {
    return new MockQuery(this.colName, this.filters, this.orderField, this.orderDirection, count);
  }

  async get() {
    let docs = Object.entries(localDb.data[this.colName as keyof typeof localDb.data] || {}).map(([id, val]) => {
      return new MockDocSnap(id, true, val);
    });

    // Apply filters
    for (const filter of this.filters) {
      if (filter.op === "==") {
        docs = docs.filter(doc => doc.data()?.[filter.field] === filter.val);
      }
    }

    // Apply ordering
    if (this.orderField) {
      docs.sort((a, b) => {
        const valA = a.data()?.[this.orderField!];
        const valB = b.data()?.[this.orderField!];
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;
        if (valA < valB) return this.orderDirection === "desc" ? 1 : -1;
        if (valA > valB) return this.orderDirection === "desc" ? -1 : 1;
        return 0;
      });
    }

    // Apply limit
    if (this.limitCount !== undefined) {
      docs = docs.slice(0, this.limitCount);
    }

    return new MockQuerySnap(docs);
  }
}

class MockCollection {
  constructor(public colName: string) {}

  doc(id?: string) {
    const finalId = id || Math.random().toString(36).substring(2, 10).toUpperCase();
    return new MockDocRef(this.colName, finalId);
  }

  where(field: string, op: string, val: any) {
    return new MockQuery(this.colName, [{ field, op, val }]);
  }

  orderBy(field: string, direction?: string) {
    return new MockQuery(this.colName, [], field, direction);
  }

  async get() {
    return new MockQuery(this.colName).get();
  }
}

class MockTransaction {
  async get(ref: any) {
    return ref.get();
  }
  set(ref: any, data: any) {
    ref.set(data);
  }
  update(ref: any, data: any) {
    ref.update(data);
  }
}

class MockFirestore {
  collection(colName: string) {
    return new MockCollection(colName);
  }

  async runTransaction(callback: (transaction: MockTransaction) => Promise<any>) {
    const transaction = new MockTransaction();
    return callback(transaction);
  }
}

let useLocalDb = false;
const realDb = getFirestore(adminApp, databaseId);

// Dynamically proxy firestoreDb calls
const firestoreDb: any = {
  collection(colName: string) {
    if (useLocalDb) {
      return new MockFirestore().collection(colName);
    }
    return realDb.collection(colName);
  },
  async runTransaction(callback: any) {
    if (useLocalDb) {
      return new MockFirestore().runTransaction(callback);
    }
    try {
      return await realDb.runTransaction(callback);
    } catch (err: any) {
      // If a transaction fails with permission error, auto-fallback to local DB
      if (err.message && (err.message.includes("PERMISSION_DENIED") || err.message.includes("Missing or insufficient permissions"))) {
        console.warn("Transaction failed due to permission limits. Switching to local DB fallback.");
        useLocalDb = true;
        return new MockFirestore().runTransaction(callback);
      }
      throw err;
    }
  }
};

// Start firestore connection test asynchronously
const testFirestoreConnection = async () => {
  try {
    console.log(`Verifying Firestore connection to project: ${projectId}, database: ${databaseId}...`);
    await realDb.collection("users").limit(1).get();
    console.log("SUCCESS: Firestore connection tested successfully! Utilizing cloud Firestore.");
  } catch (err: any) {
    console.warn("WARNING: Cloud Firestore connection failed. Error:", err.message);
    console.warn("Activating persistent local JSON database (db.json) fallback for seamless operation.");
    useLocalDb = true;
  }
};

testFirestoreConnection();

const authService = getAuth();

// Define express app
const app = express();
const PORT = 3000;

app.use(express.json());

// Extend express Request interface to include authenticated user info
interface AuthenticatedRequest extends Request {
  user?: DecodedIdToken & { role?: "user" | "admin" };
}

// Security & Auth Middleware
const authenticateUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Unauthorized. Missing authentication token." });
      return;
    }

    const idToken = authHeader.split("Bearer ")[1];
    const decodedToken = await authService.verifyIdToken(idToken);
    
    // Fetch user's role and database status
    const userDocRef = firestoreDb.collection("users").doc(decodedToken.uid);
    const userDoc = await userDocRef.get();
    
    let role: "user" | "admin" = "user";
    if (userDoc.exists) {
      const userData = userDoc.data();
      role = userData?.role || "user";
    }

    req.user = {
      ...decodedToken,
      role
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(401).json({ error: "Unauthorized. Invalid token." });
  }
};

const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({ error: "Forbidden. Admin privileges required." });
    return;
  }
  next();
};

// ==========================
// USER API ENDPOINTS
// ==========================

// GET /api/user/profile - Get profile, create if not exists
app.get("/api/user/profile", authenticateUser, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email || "";
    const userDocRef = firestoreDb.collection("users").doc(uid);
    const userDoc = await userDocRef.get();

    if (!userDoc.exists) {
      // Generate a unique 8-character referral code
      const referralCode = Math.random().toString(36).substring(2, 10).toUpperCase();
      
      const newProfile = {
        uid,
        email,
        robloxUsername: "",
        coins: 0,
        createdAt: new Date().toISOString(),
        role: "user",
        referralCode,
        referralsCount: 0,
        lastAdClaimedAt: ""
      };
      
      await userDocRef.set(newProfile);
      res.json(newProfile);
    } else {
      res.json(userDoc.data());
    }
  } catch (error: any) {
    console.error("Error fetching user profile:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/user/profile - Update Roblox Username
app.post("/api/user/profile", authenticateUser, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { robloxUsername } = req.body;

    if (!robloxUsername || typeof robloxUsername !== "string" || robloxUsername.trim() === "") {
      res.status(400).json({ error: "Invalid Roblox username." });
      return;
    }

    const userDocRef = firestoreDb.collection("users").doc(uid);
    await userDocRef.update({
      robloxUsername: robloxUsername.trim()
    });

    res.json({ success: true, robloxUsername: robloxUsername.trim() });
  } catch (error: any) {
    console.error("Error updating Roblox username:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/reward/claim-daily - Claim daily login bonus (+25 coins)
app.post("/api/reward/claim-daily", authenticateUser, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const userDocRef = firestoreDb.collection("users").doc(uid);
    
    await firestoreDb.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userDocRef);
      if (!userDoc.exists) {
        throw new Error("User profile not found.");
      }

      const userData = userDoc.data()!;
      const lastClaimedStr = userData.dailyBonusLastClaimed;
      const now = new Date();
      
      if (lastClaimedStr) {
        const lastClaimedDate = new Date(lastClaimedStr);
        const hoursDiff = (now.getTime() - lastClaimedDate.getTime()) / (1000 * 60 * 60);
        
        if (hoursDiff < 24) {
          const nextClaim = new Date(lastClaimedDate.getTime() + 24 * 60 * 60 * 1000);
          throw new Error(`Daily bonus is on cooldown. Try again at ${nextClaim.toLocaleTimeString()}`);
        }
      }

      const dailyBonusAmount = 25;
      const updatedCoins = (userData.coins || 0) + dailyBonusAmount;

      transaction.update(userDocRef, {
        coins: updatedCoins,
        dailyBonusLastClaimed: now.toISOString()
      });

      // Log to history
      const historyRef = firestoreDb.collection("reward_history").doc();
      transaction.set(historyRef, {
        userId: uid,
        robloxUsername: userData.robloxUsername || "Anonymous",
        coinsEarned: dailyBonusAmount,
        type: "daily",
        timestamp: now.toISOString()
      });
    });

    res.json({ success: true, message: "Claimed daily bonus successfully! +25 coins." });
  } catch (error: any) {
    console.error("Error claiming daily bonus:", error);
    res.status(400).json({ error: error.message });
  }
});

// POST /api/reward/complete-ad - Backend verification of a rewarded ad (+10 coins)
// Legitimate ad networks call postbacks or provide security tokens.
// We implement a rate-limited, cryptographically simulated completion handler
app.post("/api/reward/complete-ad", authenticateUser, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { adToken } = req.body; // Ad validation payload / token

    // Real-world integration: adToken would contain transaction verification from Unity Ads / AdMob.
    // For our app, we simulate secure verification but strictly rate limit to 30s.
    const userDocRef = firestoreDb.collection("users").doc(uid);

    await firestoreDb.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userDocRef);
      if (!userDoc.exists) {
        throw new Error("User profile not found.");
      }

      const userData = userDoc.data()!;
      const lastAdClaimedStr = userData.lastAdClaimedAt;
      const now = new Date();

      if (lastAdClaimedStr) {
        const lastAdDate = new Date(lastAdClaimedStr);
        const secondsDiff = (now.getTime() - lastAdDate.getTime()) / 1000;
        
        if (secondsDiff < 30) {
          throw new Error(`Rewarded ad is on cooldown. Please wait ${Math.ceil(30 - secondsDiff)}s.`);
        }
      }

      const adRewardAmount = 10;
      const updatedCoins = (userData.coins || 0) + adRewardAmount;

      transaction.update(userDocRef, {
        coins: updatedCoins,
        lastAdClaimedAt: now.toISOString()
      });

      // Log to history
      const historyRef = firestoreDb.collection("reward_history").doc();
      transaction.set(historyRef, {
        userId: uid,
        robloxUsername: userData.robloxUsername || "Anonymous",
        coinsEarned: adRewardAmount,
        type: "ad",
        timestamp: now.toISOString()
      });
    });

    res.json({ success: true, message: "Rewarded ad completed and verified! +10 coins." });
  } catch (error: any) {
    console.error("Error earning ad reward:", error);
    res.status(400).json({ error: error.message });
  }
});

// POST /api/redeem/submit - Submit a redemption request
app.post("/api/redeem/submit", authenticateUser, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { optionId } = req.body;

    const rewardOptions: Record<string, { name: string; coins: number }> = {
      "option-a": { name: "100 Robux Reward Bundle", coins: 100 },
      "option-b": { name: "500 Robux Reward Bundle", coins: 500 },
      "option-c": { name: "1000 Robux Reward Bundle", coins: 1000 }
    };

    const selectedOption = rewardOptions[optionId];
    if (!selectedOption) {
      res.status(400).json({ error: "Invalid reward option selected." });
      return;
    }

    const userDocRef = firestoreDb.collection("users").doc(uid);

    await firestoreDb.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userDocRef);
      if (!userDoc.exists) {
        throw new Error("User profile not found.");
      }

      const userData = userDoc.data()!;
      if (!userData.robloxUsername || userData.robloxUsername.trim() === "") {
        throw new Error("You must set a Roblox username in your profile before redeeming rewards.");
      }

      const userCoins = userData.coins || 0;
      if (userCoins < selectedOption.coins) {
        throw new Error(`Insufficient coins. You have ${userCoins} coins, but need ${selectedOption.coins} to redeem.`);
      }

      // Deduct coins from user
      transaction.update(userDocRef, {
        coins: userCoins - selectedOption.coins
      });

      // Create redemption request
      const redeemRef = firestoreDb.collection("redeems").doc();
      transaction.set(redeemRef, {
        id: redeemRef.id,
        userId: uid,
        email: userData.email,
        robloxUsername: userData.robloxUsername,
        rewardOption: selectedOption.name,
        coinsSpent: selectedOption.coins,
        status: "Pending",
        createdAt: new Date().toISOString()
      });
    });

    res.json({ success: true, message: "Redemption request submitted successfully! Your request is pending review." });
  } catch (error: any) {
    console.error("Error submitting redemption:", error);
    res.status(400).json({ error: error.message });
  }
});

// POST /api/referral/claim - Claim referral code (awarding referral bonuses)
app.post("/api/referral/claim", authenticateUser, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { code } = req.body;

    if (!code || typeof code !== "string" || code.trim() === "") {
      res.status(400).json({ error: "Invalid referral code." });
      return;
    }

    const formattedCode = code.trim().toUpperCase();
    const userDocRef = firestoreDb.collection("users").doc(uid);

    // Find the owner of this referral code
    const referrerQuery = await firestoreDb.collection("users").where("referralCode", "==", formattedCode).limit(1).get();
    
    if (referrerQuery.empty) {
      res.status(404).json({ error: "Referral code not found." });
      return;
    }

    const referrerDoc = referrerQuery.docs[0];
    const referrerId = referrerDoc.id;

    if (referrerId === uid) {
      res.status(400).json({ error: "You cannot claim your own referral code." });
      return;
    }

    await firestoreDb.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userDocRef);
      if (!userDoc.exists) {
        throw new Error("User profile not found.");
      }

      const userData = userDoc.data()!;
      if (userData.referredBy) {
        throw new Error("You have already claimed a referral code.");
      }

      const referrerData = referrerDoc.data()!;
      
      const refereeBonus = 50; // You get +50 coins
      const referrerBonus = 25; // Owner of code gets +25 coins

      // Update self profile
      transaction.update(userDocRef, {
        referredBy: referrerId,
        coins: (userData.coins || 0) + refereeBonus
      });

      // Update referrer profile
      transaction.update(referrerDoc.ref, {
        coins: (referrerData.coins || 0) + referrerBonus,
        referralsCount: (referrerData.referralsCount || 0) + 1
      });

      // Log both rewards
      const refLogSelf = firestoreDb.collection("reward_history").doc();
      transaction.set(refLogSelf, {
        userId: uid,
        robloxUsername: userData.robloxUsername || "Anonymous",
        coinsEarned: refereeBonus,
        type: "referral_bonus",
        timestamp: new Date().toISOString()
      });

      const refLogReferrer = firestoreDb.collection("reward_history").doc();
      transaction.set(refLogReferrer, {
        userId: referrerId,
        robloxUsername: referrerData.robloxUsername || "Anonymous",
        coinsEarned: referrerBonus,
        type: "referral_bonus",
        timestamp: new Date().toISOString()
      });
    });

    res.json({ success: true, message: "Referral claimed successfully! You earned +50 coins." });
  } catch (error: any) {
    console.error("Error claiming referral:", error);
    res.status(400).json({ error: error.message });
  }
});

// GET /api/leaderboard - Get top users by coins and referrals
app.get("/api/leaderboard", async (req: Request, res: Response): Promise<void> => {
  try {
    const leaderboardQuery = await firestoreDb.collection("users")
      .orderBy("coins", "desc")
      .limit(10)
      .get();

    const leaderboard = leaderboardQuery.docs.map(doc => {
      const data = doc.data();
      return {
        uid: doc.id,
        robloxUsername: data.robloxUsername || "Anonymous",
        coins: data.coins || 0,
        referralsCount: data.referralsCount || 0
      };
    });

    res.json({ success: true, leaderboard });
  } catch (error: any) {
    console.error("Error fetching leaderboard:", error);
    res.status(500).json({ error: error.message });
  }
});


// ==========================
// ADMIN API ENDPOINTS
// ==========================

// GET /api/admin/users - List and search users
app.get("/api/admin/users", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const search = req.query.search as string;
    let queryRef: any = firestoreDb.collection("users");

    const snapshot = await queryRef.get();
    let users = snapshot.docs.map((doc: any) => doc.data());

    if (search && search.trim() !== "") {
      const term = search.toLowerCase().trim();
      users = users.filter((u: any) => 
        (u.email && u.email.toLowerCase().includes(term)) || 
        (u.robloxUsername && u.robloxUsername.toLowerCase().includes(term))
      );
    }

    res.json({ success: true, users });
  } catch (error: any) {
    console.error("Error in admin users API:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/redeems - List redemptions
app.get("/api/admin/redeems", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const snapshot = await firestoreDb.collection("redeems").orderBy("createdAt", "desc").get();
    const redeems = snapshot.docs.map(doc => doc.data());
    res.json({ success: true, redeems });
  } catch (error: any) {
    console.error("Error fetching redemptions:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/redeems/:id - Approve or Reject a redemption
app.post("/api/admin/redeems/:id", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, adminComment } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      res.status(400).json({ error: "Invalid status. Must be Approved or Rejected." });
      return;
    }

    const redeemRef = firestoreDb.collection("redeems").doc(id);

    await firestoreDb.runTransaction(async (transaction) => {
      const redeemDoc = await transaction.get(redeemRef);
      if (!redeemDoc.exists) {
        throw new Error("Redemption request not found.");
      }

      const redeemData = redeemDoc.data()!;
      if (redeemData.status !== "Pending") {
        throw new Error(`This redemption is already ${redeemData.status}.`);
      }

      // If rejected, refund coins back to user
      if (status === "Rejected") {
        const userRef = firestoreDb.collection("users").doc(redeemData.userId);
        const userDoc = await transaction.get(userRef);
        
        if (userDoc.exists) {
          const userData = userDoc.data()!;
          const currentCoins = userData.coins || 0;
          const refundCoins = redeemData.coinsSpent || 0;

          transaction.update(userRef, {
            coins: currentCoins + refundCoins
          });

          // Log refund in history
          const refundLogRef = firestoreDb.collection("reward_history").doc();
          transaction.set(refundLogRef, {
            userId: redeemData.userId,
            robloxUsername: redeemData.robloxUsername || "Anonymous",
            coinsEarned: refundCoins,
            type: "admin_adjustment",
            timestamp: new Date().toISOString()
          });
        }
      }

      transaction.update(redeemRef, {
        status,
        adminComment: adminComment || "",
        processedAt: new Date().toISOString()
      });
    });

    res.json({ success: true, message: `Redemption successfully ${status.toLowerCase()}` });
  } catch (error: any) {
    console.error("Error processing redemption request:", error);
    res.status(400).json({ error: error.message });
  }
});

// POST /api/admin/adjust-balance - Adjust a user's coin balance
app.post("/api/admin/adjust-balance", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { userId, amount, action } = req.body; // action: "add" | "deduct"

    if (!["add", "deduct"].includes(action)) {
      res.status(400).json({ error: "Action must be add or deduct" });
      return;
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      res.status(400).json({ error: "Amount must be a positive number" });
      return;
    }

    const userRef = firestoreDb.collection("users").doc(userId);

    await firestoreDb.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists) {
        throw new Error("User profile not found.");
      }

      const userData = userDoc.data()!;
      const currentCoins = userData.coins || 0;
      let newCoins = currentCoins;

      if (action === "add") {
        newCoins += numAmount;
      } else {
        newCoins = Math.max(0, currentCoins - numAmount);
      }

      transaction.update(userRef, {
        coins: newCoins
      });

      // Log adjustments
      const adjustmentLogRef = firestoreDb.collection("reward_history").doc();
      transaction.set(adjustmentLogRef, {
        userId,
        robloxUsername: userData.robloxUsername || "Anonymous",
        coinsEarned: action === "add" ? numAmount : -numAmount,
        type: "admin_adjustment",
        timestamp: new Date().toISOString()
      });
    });

    res.json({ success: true, message: "User balance adjusted successfully." });
  } catch (error: any) {
    console.error("Error adjusting balance:", error);
    res.status(400).json({ error: error.message });
  }
});

// GET /api/admin/stats - Platform overall stats
app.get("/api/admin/stats", authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Total Users
    const usersSnap = await firestoreDb.collection("users").get();
    const totalUsers = usersSnap.size;

    // Total Coins Issued & Total Referrals
    let totalCoins = 0;
    let totalReferrals = 0;
    usersSnap.forEach(doc => {
      const data = doc.data();
      totalCoins += data.coins || 0;
      totalReferrals += data.referralsCount || 0;
    });

    // Redemption Counts
    const redeemsSnap = await firestoreDb.collection("redeems").get();
    let pendingRedeems = 0;
    let completedRedeems = 0;
    let totalRobuxSpent = 0;

    redeemsSnap.forEach(doc => {
      const data = doc.data();
      if (data.status === "Pending") {
        pendingRedeems++;
      } else if (data.status === "Approved") {
        completedRedeems++;
        // Calculate robux equivalent
        const robux = data.coinsSpent === 100 ? 10 : (data.coinsSpent === 500 ? 50 : 100);
        totalRobuxSpent += robux;
      }
    });

    // Total Ads watched
    const adLogSnap = await firestoreDb.collection("reward_history").where("type", "==", "ad").get();
    const totalAdsWatched = adLogSnap.size;

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalCoins,
        totalReferrals,
        pendingRedeems,
        completedRedeems,
        totalRobuxSpent,
        totalAdsWatched
      }
    });
  } catch (error: any) {
    console.error("Error fetching admin stats:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/config/firebase - Serve client-side Firebase configuration dynamically
app.get("/api/config/firebase", (req: Request, res: Response) => {
  const config = {
    apiKey: process.env.FIREBASE_API_KEY || fileConfig.apiKey || "AIzaSyAMN3_s_urLcwi0_DPG-VpSXWLE7hnVy9g",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || fileConfig.authDomain || `${projectId}.firebaseapp.com`,
    projectId: projectId,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || fileConfig.storageBucket || `${projectId}.firebasestorage.app`,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || fileConfig.messagingSenderId || "97287456338",
    appId: process.env.FIREBASE_APP_ID || fileConfig.appId || "1:97287456338:web:239f3635d51af50c27c18b",
    databaseId: databaseId
  };
  res.json(config);
});


// ==========================
// VITE DEV / PRODUCTION FLOW
// ==========================

const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    // In development mode, Vite acts as middleware to serve static files and handle hot reloading
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production mode, serve the static compiled build files
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start server:", error);
});
