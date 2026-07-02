import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Coins, History, Gift, CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { RewardHistory, RedeemRequest } from "../types";

export const HistoryPanel: React.FC = () => {
  const { profile, getAuthToken } = useApp();
  const [activeTab, setActiveTab] = useState<"earnings" | "redemptions">("earnings");
  const [earningsList, setEarningsList] = useState<RewardHistory[]>([]);
  const [redemptionsList, setRedemptionsList] = useState<RedeemRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHistoryData = async () => {
    if (!profile) return;
    try {
      setLoading(true);
      const { collection, query, where, orderBy, getDocs } = await import("firebase/firestore");
      const { db } = await import("../lib/firebase");

      // 1. Fetch Earning history
      const eq = query(
        collection(db, "reward_history"),
        where("userId", "==", profile.uid),
        orderBy("timestamp", "desc")
      );
      const eqSnap = await getDocs(eq);
      const earnings: RewardHistory[] = [];
      eqSnap.forEach((doc) => {
        earnings.push({ id: doc.id, ...doc.data() } as RewardHistory);
      });
      setEarningsList(earnings);

      // 2. Fetch Redemptions history
      const rq = query(
        collection(db, "redeems"),
        where("userId", "==", profile.uid),
        orderBy("createdAt", "desc")
      );
      const rqSnap = await getDocs(rq);
      const redeems: RedeemRequest[] = [];
      rqSnap.forEach((doc) => {
        redeems.push({ id: doc.id, ...doc.data() } as RedeemRequest);
      });
      setRedemptionsList(redeems);

    } catch (error) {
      console.error("Error fetching historical logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistoryData();
  }, [profile]);

  if (!profile) return null;

  return (
    <div id="history-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-zinc-100 min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-black uppercase tracking-tight text-white mb-2">History & Logs</h1>
        <p className="text-zinc-400 text-sm max-w-2xl">
          Track and review all your earned reward coins, daily bonuses, and processed Robux bundle redemption requests.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-900 mb-8" id="history-tabs">
        <button
          onClick={() => setActiveTab("earnings")}
          className={`px-6 py-3 font-extrabold uppercase tracking-wider text-xs transition-all border-b-2 shrink-0 ${
            activeTab === "earnings"
              ? "border-red-600 text-red-400 bg-red-600/5 font-bold"
              : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
          id="tab-btn-earnings"
        >
          <span className="flex items-center gap-2">
            <History className="w-4 h-4" />
            Earning logs ({earningsList.length})
          </span>
        </button>
        <button
          onClick={() => setActiveTab("redemptions")}
          className={`px-6 py-3 font-extrabold uppercase tracking-wider text-xs transition-all border-b-2 shrink-0 ${
            activeTab === "redemptions"
              ? "border-red-600 text-red-400 bg-red-600/5 font-bold"
              : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
          id="tab-btn-redemptions"
        >
          <span className="flex items-center gap-2">
            <Gift className="w-4 h-4" />
            Redeem Orders ({redemptionsList.length})
          </span>
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-red-500" />
        </div>
      ) : activeTab === "earnings" ? (
        /* Earnings History Table */
        earningsList.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-zinc-500 font-mono text-sm" id="empty-earnings">
            <Coins className="w-12 h-12 text-zinc-700 mb-3" />
            No earning logs recorded yet. Play some ads to begin!
          </div>
        ) : (
          <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 overflow-x-auto" id="earnings-history-table">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 font-mono uppercase text-xs">
                  <th className="py-3">Earning Source</th>
                  <th className="py-3">Coins Earned</th>
                  <th className="py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900 font-sans">
                {earningsList.map((h) => (
                  <tr key={h.id} className="hover:bg-zinc-950/20 transition-colors">
                    <td className="py-4 font-medium flex items-center gap-2">
                      {h.type === "ad" && <span className="text-amber-400 font-bold">📺 Rewarded Ad completion</span>}
                      {h.type === "daily" && <span className="text-green-400 font-bold">🎁 Daily Login Reward</span>}
                      {h.type === "referral_bonus" && <span className="text-blue-400 font-bold">👥 Referral Sign-up Bonus</span>}
                      {h.type === "admin_adjustment" && <span className="text-pink-400 font-bold">⚙️ Moderator Balance Adjustment</span>}
                    </td>
                    <td className="py-4 font-mono font-bold text-white">
                      {h.coinsEarned > 0 ? `+${h.coinsEarned}` : h.coinsEarned}
                    </td>
                    <td className="py-4 text-zinc-400 text-xs font-mono">
                      {new Date(h.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* Redemptions History List */
        redemptionsList.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-zinc-500 font-mono text-sm" id="empty-redemptions">
            <Gift className="w-12 h-12 text-zinc-700 mb-3" />
            No redemptions ordered yet. Convert coins above!
          </div>
        ) : (
          <div className="space-y-4" id="redemptions-history-list">
            {redemptionsList.map((r) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6"
                id={`redemption-row-${r.id}`}
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                  <div>
                    <h4 className="text-lg font-extrabold text-white uppercase">{r.rewardOption}</h4>
                    <p className="text-xs text-zinc-400 font-mono">Order ID: {r.id}</p>
                  </div>
                  
                  {/* Status Badges */}
                  <div className="font-mono text-xs font-bold uppercase tracking-wider">
                    {r.status === "Pending" && (
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 rounded-full">
                        <Clock className="w-4 h-4" />
                        Pending Review
                      </span>
                    )}
                    {r.status === "Approved" && (
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full">
                        <CheckCircle2 className="w-4 h-4" />
                        Approved & Delivered
                      </span>
                    )}
                    {r.status === "Rejected" && (
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full">
                        <XCircle className="w-4 h-4" />
                        Rejected / Refunded
                      </span>
                    )}
                  </div>
                </div>

                {/* Info Fields */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-t border-b border-zinc-900 text-sm">
                  <div>
                    <div className="text-zinc-500 font-mono text-xs uppercase">Coins Cost</div>
                    <div className="text-white font-bold font-mono">{r.coinsSpent} Coins</div>
                  </div>
                  <div>
                    <div className="text-zinc-500 font-mono text-xs uppercase">Robux Recipient</div>
                    <div className="text-white font-bold">{r.robloxUsername}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500 font-mono text-xs uppercase">Created Date</div>
                    <div className="text-zinc-400 font-mono text-xs mt-0.5">{new Date(r.createdAt).toLocaleDateString()}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500 font-mono text-xs uppercase">Processed Date</div>
                    <div className="text-zinc-400 font-mono text-xs mt-0.5">{r.processedAt ? new Date(r.processedAt).toLocaleDateString() : "Pending"}</div>
                  </div>
                </div>

                {/* Moderator Comment Section */}
                {r.adminComment && (
                  <div className="mt-4 p-3 bg-zinc-950/60 border border-zinc-900 rounded text-xs text-zinc-400">
                    <span className="font-bold text-zinc-300 font-mono uppercase mr-2">[Moderator Note]:</span>
                    {r.adminComment}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )
      )}
    </div>
  );
};
