import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { Coins, Play, Calendar, User, Mail, Award, ArrowRight, Loader2, Gift, ShieldAlert, Sparkles, Clock } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { RewardHistory } from "../types";

export const Dashboard: React.FC = () => {
  const { profile, getAuthToken, refreshProfile, addToast } = useApp();
  const [history, setHistory] = useState<RewardHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  
  // Ad video states
  const [isPlayingAd, setIsPlayingAd] = useState(false);
  const [adCountdown, setAdCountdown] = useState(10);
  const [isAdRewardClaimable, setIsAdRewardClaimable] = useState(false);
  const [claimingAd, setClaimingAd] = useState(false);

  // Daily Bonus claiming state
  const [claimingDaily, setClaimingDaily] = useState(false);

  const fetchHistory = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const res = await fetch("/api/leaderboard"); // Get recent public stats or custom history
      // Note: We can fetch standard history or use local simulated list if firebase-admin is running.
      // Let's create an endpoint on the backend for personal reward history, or wait!
      // In firestore rules, users can read `/reward_history` directly!
      // But fetching it via an API endpoint or direct firebase queries is very simple.
      // Let's fetch the history directly from Firestore or expose an API endpoint!
      // Wait, let's look at `server.ts`. We didn't create a GET `/api/user/history` endpoint!
      // Let's create a direct Firestore fetch here, or we can add it to the server. Let's do a direct Firestore query on the client, which is fully supported since we have Firestore Client SDK initialized!
      // Let's check how we can fetch from firestore on client-side.
      // Yes!
      // import { collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
      // import { db } from "../lib/firebase";
      // That's standard and beautiful! Let's do that!
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    const loadHistoryDirect = async () => {
      if (!profile) return;
      try {
        setLoadingHistory(true);
        const { collection, query, where, orderBy, limit, getDocs } = await import("firebase/firestore");
        const { db } = await import("../lib/firebase");
        
        const q = query(
          collection(db, "reward_history"),
          where("userId", "==", profile.uid),
          orderBy("timestamp", "desc"),
          limit(5)
        );
        const querySnapshot = await getDocs(q);
        const list: RewardHistory[] = [];
        querySnapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as RewardHistory);
        });
        setHistory(list);
      } catch (error) {
        console.error("Error loading reward history:", error);
      } finally {
        setLoadingHistory(false);
      }
    };

    loadHistoryDirect();
  }, [profile]);

  if (!profile) return null;

  // Handle Play/Watch Ad
  const handleWatchAd = () => {
    // Check if ad is on server-side cooldown (30 seconds)
    if (profile.lastAdClaimedAt) {
      const lastAdDate = new Date(profile.lastAdClaimedAt);
      const secondsDiff = (new Date().getTime() - lastAdDate.getTime()) / 1000;
      if (secondsDiff < 30) {
        const remaining = Math.ceil(30 - secondsDiff);
        addToast(`Ad is on cooldown. Please wait ${remaining} seconds.`, "error");
        return;
      }
    }

    setIsPlayingAd(true);
    setAdCountdown(10);
    setIsAdRewardClaimable(false);

    const interval = setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsAdRewardClaimable(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleClaimAdReward = async () => {
    setClaimingAd(true);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/reward/complete-ad", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ adToken: "verified-token-2026" })
      });

      const data = await res.json();
      if (res.ok) {
        addToast(data.message, "success");
        await refreshProfile();
        setIsPlayingAd(false);
        // Refresh local history
        const { collection, query, where, orderBy, limit, getDocs } = await import("firebase/firestore");
        const { db } = await import("../lib/firebase");
        const q = query(
          collection(db, "reward_history"),
          where("userId", "==", profile.uid),
          orderBy("timestamp", "desc"),
          limit(5)
        );
        const querySnapshot = await getDocs(q);
        const list: RewardHistory[] = [];
        querySnapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as RewardHistory);
        });
        setHistory(list);
      } else {
        addToast(data.error || "Failed to claim ad reward.", "error");
      }
    } catch (err) {
      addToast("Ad verification failed.", "error");
    } finally {
      setClaimingAd(false);
    }
  };

  // Handle Claim Daily Bonus
  const handleClaimDaily = async () => {
    setClaimingDaily(true);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/reward/claim-daily", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (res.ok) {
        addToast(data.message, "success");
        await refreshProfile();
        // Refresh history list
        const { collection, query, where, orderBy, limit, getDocs } = await import("firebase/firestore");
        const { db } = await import("../lib/firebase");
        const q = query(
          collection(db, "reward_history"),
          where("userId", "==", profile.uid),
          orderBy("timestamp", "desc"),
          limit(5)
        );
        const querySnapshot = await getDocs(q);
        const list: RewardHistory[] = [];
        querySnapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as RewardHistory);
        });
        setHistory(list);
      } else {
        addToast(data.error || "Failed to claim daily bonus.", "error");
      }
    } catch (err) {
      addToast("Failed to connect to backend server.", "error");
    } finally {
      setClaimingDaily(false);
    }
  };

  const getDailyBonusStatus = () => {
    if (!profile.dailyBonusLastClaimed) return "Available Now";
    const lastClaimedDate = new Date(profile.dailyBonusLastClaimed);
    const hoursDiff = (new Date().getTime() - lastClaimedDate.getTime()) / (1000 * 60 * 60);
    if (hoursDiff >= 24) return "Available Now";
    
    const nextClaim = new Date(lastClaimedDate.getTime() + 24 * 60 * 60 * 1000);
    return `Next claim at ${nextClaim.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  };

  const isDailyAvailable = () => {
    if (!profile.dailyBonusLastClaimed) return true;
    const lastClaimedDate = new Date(profile.dailyBonusLastClaimed);
    const hoursDiff = (new Date().getTime() - lastClaimedDate.getTime()) / (1000 * 60 * 60);
    return hoursDiff >= 24;
  };

  return (
    <div id="dashboard-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-zinc-100 min-h-[calc(100vh-4rem)]">
      {/* Alert if Roblox Username not set */}
      {!profile.robloxUsername && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
          id="username-alert"
        >
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <p className="font-bold">Roblox Username is Missing!</p>
              <p className="text-sm text-amber-400/80">You must set your Roblox username on the Profile page to claim and redeem rewards.</p>
            </div>
          </div>
          <Link
            to="/profile"
            className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black font-extrabold rounded text-sm transition-all uppercase tracking-wider"
          >
            Configure Profile
          </Link>
        </motion.div>
      )}

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8" id="dashboard-widgets">
        {/* Profile Card */}
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 flex flex-col justify-between" id="profile-widget">
          <div>
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs font-semibold text-zinc-500 font-mono uppercase tracking-wider">Account Overview</span>
              <span className="px-2 py-0.5 bg-red-600/10 border border-red-500/20 text-red-400 rounded text-[10px] font-bold uppercase tracking-wider font-mono">Verified Account</span>
            </div>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-red-600/10 rounded-full flex items-center justify-center border border-red-500/20">
                <User className="w-7 h-7 text-red-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{profile.robloxUsername || "Not Set"}</h2>
                <p className="text-zinc-400 text-xs font-mono">{profile.email}</p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-zinc-900 text-sm">
              <div className="flex justify-between items-center text-zinc-400">
                <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4 text-zinc-500" /> Joined On</span>
                <span className="font-mono text-xs">{new Date(profile.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between items-center text-zinc-400">
                <span className="flex items-center gap-1.5"><Mail className="w-4 h-4 text-zinc-500" /> Account Status</span>
                <span className="font-mono text-xs text-green-400 font-bold uppercase">Active</span>
              </div>
              <div className="flex justify-between items-center text-zinc-400">
                <span className="flex items-center gap-1.5"><Award className="w-4 h-4 text-zinc-500" /> System Rank</span>
                <span className="font-mono text-xs text-amber-400 font-bold uppercase">{profile.role}</span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-zinc-900">
            <Link
              to="/profile"
              className="flex items-center justify-center gap-2 w-full py-3 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white font-bold rounded-lg transition-all text-xs uppercase tracking-wider"
              id="profile-widget-btn"
            >
              Account Preferences
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Ad Panel / Coin earner */}
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 flex flex-col justify-between" id="earning-widget">
          <div>
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs font-semibold text-zinc-500 font-mono uppercase tracking-wider">Accumulate Points</span>
              <span className="flex items-center gap-1 text-amber-400 text-xs font-bold font-mono"><Sparkles className="w-3.5 h-3.5" /> +10 Coins/Ad</span>
            </div>

            <div className="text-center py-6">
              <div className="w-16 h-16 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/20 mx-auto mb-4">
                <Play className="w-8 h-8 text-amber-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 uppercase">Watch Video Ads</h3>
              <p className="text-zinc-400 text-sm max-w-xs mx-auto">
                Watch short sponsors video ads to load points. Verified completely server-side.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <button
              onClick={handleWatchAd}
              id="dashboard-watch-ad-btn"
              className="w-full py-4 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-black font-extrabold rounded-lg text-sm uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 hover:scale-[1.01] transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Rewarded Ad
            </button>
          </div>
        </div>

        {/* Daily Bonus Panel */}
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 flex flex-col justify-between" id="daily-widget">
          <div>
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs font-semibold text-zinc-500 font-mono uppercase tracking-wider">Free Gift</span>
              <span className="text-green-400 text-xs font-bold font-mono">+25 Coins/Daily</span>
            </div>

            <div className="text-center py-6">
              <div className="w-16 h-16 bg-red-600/10 rounded-xl flex items-center justify-center border border-red-500/20 mx-auto mb-4">
                <Gift className="w-8 h-8 text-red-400 animate-pulse" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 uppercase">Daily Login Bonus</h3>
              <p className="text-zinc-400 text-sm max-w-xs mx-auto">
                Redeem your complementary rewards bonus once every 24 hours. Just sign in and click claim!
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2">
            <button
              onClick={handleClaimDaily}
              disabled={claimingDaily || !isDailyAvailable()}
              id="dashboard-claim-daily-btn"
              className="w-full py-4 bg-zinc-950 border border-zinc-800 text-zinc-300 font-extrabold rounded-lg text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:hover:bg-zinc-950 hover:bg-zinc-900"
            >
              {claimingDaily ? <Loader2 className="w-4 h-4 animate-spin text-red-500" /> : <Gift className="w-4 h-4" />}
              {claimingDaily ? "Verifying..." : isDailyAvailable() ? "Claim Free Bonus" : "Claimed Today"}
            </button>
            <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 font-mono font-medium">
              <Clock className="w-3.5 h-3.5" />
              {getDailyBonusStatus()}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: History and Action Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="dashboard-lower-grid">
        {/* Recent History Table */}
        <div className="lg:col-span-2 bg-zinc-900/40 border border-zinc-900 rounded-xl p-6" id="history-widget">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-extrabold text-white uppercase tracking-wider">Your Earning History</h3>
            <Link to="/history" className="text-xs text-red-400 hover:text-red-300 font-mono uppercase tracking-widest font-bold">View All</Link>
          </div>

          {loadingHistory ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="w-8 h-8 animate-spin text-red-500" />
            </div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-zinc-500 font-mono text-sm">
              <Coins className="w-12 h-12 text-zinc-700 mb-3" />
              No reward history available. Watch some ads!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-zinc-900 text-zinc-500 font-mono uppercase text-xs">
                    <th className="py-3">Type</th>
                    <th className="py-3">Points</th>
                    <th className="py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {history.map((h) => (
                    <tr key={h.id} className="hover:bg-zinc-950/20 transition-colors">
                      <td className="py-3 font-medium">
                        {h.type === "ad" && <span className="text-amber-400 font-bold">📺 Rewarded Ad</span>}
                        {h.type === "daily" && <span className="text-green-400 font-bold">🎁 Daily Bonus</span>}
                        {h.type === "referral_bonus" && <span className="text-blue-400 font-bold">👥 Referral Reward</span>}
                        {h.type === "admin_adjustment" && <span className="text-pink-400 font-bold">⚙️ Admin Adjust</span>}
                      </td>
                      <td className="py-3 font-mono font-bold text-white">
                        {h.coinsEarned > 0 ? `+${h.coinsEarned}` : h.coinsEarned}
                      </td>
                      <td className="py-3 text-zinc-400 text-xs font-mono">
                        {new Date(h.timestamp).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Fast Redemptions Hub */}
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 flex flex-col justify-between" id="redeem-quick-widget">
          <div>
            <h3 className="text-lg font-extrabold text-white uppercase tracking-wider mb-2">Redeem Center</h3>
            <p className="text-zinc-400 text-sm mb-6">
              Spend your accumulated coin balance for active Roblox Robux bundles instantly.
            </p>

            <div className="space-y-3">
              <div className="bg-zinc-950 p-3 rounded border border-zinc-900 flex justify-between items-center text-xs font-mono">
                <div>
                  <div className="text-white font-bold">100 Robux Bundle</div>
                  <div className="text-zinc-500 font-semibold">Cost: 100 Coins</div>
                </div>
                <Link to="/redeem" className="px-3 py-1.5 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white rounded border border-red-500/20 font-bold text-[10px] uppercase transition-all">Redeem</Link>
              </div>
              <div className="bg-zinc-950 p-3 rounded border border-zinc-900 flex justify-between items-center text-xs font-mono">
                <div>
                  <div className="text-white font-bold">500 Robux Bundle</div>
                  <div className="text-zinc-500 font-semibold">Cost: 500 Coins</div>
                </div>
                <Link to="/redeem" className="px-3 py-1.5 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white rounded border border-red-500/20 font-bold text-[10px] uppercase transition-all">Redeem</Link>
              </div>
              <div className="bg-zinc-950 p-3 rounded border border-zinc-900 flex justify-between items-center text-xs font-mono">
                <div>
                  <div className="text-white font-bold">1000 Robux Bundle</div>
                  <div className="text-zinc-500 font-semibold">Cost: 1000 Coins</div>
                </div>
                <Link to="/redeem" className="px-3 py-1.5 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white rounded border border-red-500/20 font-bold text-[10px] uppercase transition-all">Redeem</Link>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <Link
              to="/redeem"
              className="flex items-center justify-center gap-2 w-full py-4 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white font-bold rounded-lg transition-all text-sm uppercase tracking-wider"
              id="redeem-quick-btn"
            >
              All Redemption Bundles
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Ad Play Modal Dialog (Simulated Player) */}
      <AnimatePresence>
        {isPlayingAd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            id="ad-modal"
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="max-w-xl w-full bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl relative"
            >
              {/* Fake Video Screen */}
              <div className="aspect-video bg-zinc-900 relative flex flex-col justify-center items-center text-center p-6 select-none border-b border-zinc-900">
                <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-sm border border-zinc-800 px-3 py-1.5 rounded-full font-mono text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 animate-spin" />
                  {adCountdown > 0 ? `Ad plays in ${adCountdown}s` : "Ad Finished!"}
                </div>

                <Play className="w-16 h-16 text-amber-400/40 mb-4 animate-ping absolute" />
                <Play className="w-16 h-16 text-amber-400 mb-4 z-10" />
                
                <h4 className="text-xl font-extrabold text-white uppercase tracking-wider mb-2 z-10">Roblox Premium Simulator</h4>
                <p className="text-zinc-400 text-sm max-w-sm z-10">
                  Earn unlimited virtual accessories, join premium games, and optimize sandbox performance instantly!
                </p>

                {/* Simulated Loading Bar */}
                <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-amber-500 to-red-500 transition-all duration-1000" style={{ width: `${(10 - adCountdown) * 10}%` }} />
              </div>

              {/* Reward Claim Box */}
              <div className="p-6 bg-zinc-950 text-center flex flex-col items-center">
                {isAdRewardClaimable ? (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full">
                    <p className="text-zinc-400 text-sm mb-4">Ad session completed successfully! Ready to secure points claim.</p>
                    <button
                      onClick={handleClaimAdReward}
                      disabled={claimingAd}
                      id="ad-claim-reward-btn"
                      className="w-full py-4 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-extrabold rounded-lg text-sm uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 hover:scale-[1.01] transition-all disabled:opacity-50"
                    >
                      {claimingAd ? <Loader2 className="w-5 h-5 animate-spin" /> : <Coins className="w-5 h-5" />}
                      {claimingAd ? "Verifying Transaction..." : "Claim +10 Coins Now"}
                    </button>
                  </motion.div>
                ) : (
                  <div>
                    <Loader2 className="w-8 h-8 animate-spin text-amber-400 mx-auto mb-3" />
                    <p className="text-zinc-500 text-xs font-mono uppercase tracking-widest">Awaiting sponsor video broadcast...</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
