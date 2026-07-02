export interface UserProfile {
  uid: string;
  email: string;
  robloxUsername: string;
  coins: number;
  createdAt: string;
  role: "user" | "admin";
  dailyBonusLastClaimed?: string;
  referralCode: string;
  referredBy?: string;
  referralsCount: number;
}

export interface RewardOption {
  id: string;
  name: string;
  coinsRequired: number;
  description: string;
}

export interface RedeemRequest {
  id: string;
  userId: string;
  email: string;
  robloxUsername: string;
  rewardOption: string;
  coinsSpent: number;
  status: "Pending" | "Approved" | "Rejected";
  createdAt: string;
  processedAt?: string;
  adminComment?: string;
}

export interface RewardHistory {
  id: string;
  userId: string;
  robloxUsername: string;
  coinsEarned: number;
  type: "ad" | "daily" | "referral_bonus" | "admin_adjustment";
  timestamp: string;
}

export interface LeaderboardEntry {
  uid: string;
  robloxUsername: string;
  coins: number;
  referralsCount: number;
}
