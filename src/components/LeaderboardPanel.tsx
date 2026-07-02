import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Trophy, Users, Award, Coins, Copy, ClipboardCheck, ArrowRight, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { LeaderboardEntry } from "../types";

export const LeaderboardPanel: React.FC = () => {
  const { profile, getAuthToken, refreshProfile, addToast } = useApp();
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Referral inputs
  const [copiedCode, setCopiedCode] = useState(false);
  const [referralInput, setReferralInput] = useState("");
  const [claimingReferral, setClaimingReferral] = useState(false);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/leaderboard");
      const data = await res.json();
      if (res.ok && data.success) {
        setLeaders(data.leaderboard || []);
      }
    } catch (err) {
      console.error("Error loading leaderboard stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  if (!profile) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(profile.referralCode);
    setCopiedCode(true);
    addToast("Referral code copied to clipboard!", "success");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleClaimReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralInput.trim()) {
      addToast("Please enter a referral code.", "error");
      return;
    }

    setClaimingReferral(true);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/referral/claim", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ code: referralInput.trim() })
      });

      const data = await res.json();
      if (res.ok) {
        addToast(data.message, "success");
        await refreshProfile();
        setReferralInput("");
        fetchLeaderboard(); // Update stats
      } else {
        addToast(data.error || "Failed to claim referral bonus.", "error");
      }
    } catch (err) {
      addToast("Failed to verify referral code.", "error");
    } finally {
      setClaimingReferral(false);
    }
  };

  return (
    <div id="leaderboard-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-zinc-100 min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-black uppercase tracking-tight text-white mb-2">Leaders & Referrals</h1>
        <p className="text-zinc-400 text-sm max-w-2xl">
          Scale the global high score leaderboards or invite your friends using your custom referral code to secure points bonuses.
        </p>
      </div>

      {/* Grid of Bento Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="leaderboard-grid">
        {/* Referral System Panel */}
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 flex flex-col justify-between h-full" id="referrals-panel">
          <div>
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs font-semibold text-zinc-500 font-mono uppercase tracking-wider">Referral Program</span>
              <span className="px-2.5 py-0.5 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-full text-[10px] font-bold font-mono">Invite Friends</span>
            </div>

            <h3 className="text-xl font-extrabold text-white uppercase tracking-wider mb-2">Claim Earning Bonus</h3>
            <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
              Share your custom code with friends. Once they sign up, you earn <span className="text-amber-400 font-bold font-mono">+25 coins</span> and they get <span className="text-green-400 font-bold font-mono">+50 coins</span>!
            </p>

            {/* Code Box */}
            <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-lg flex items-center justify-between gap-4 mb-6" id="referral-code-box">
              <div>
                <span className="text-[10px] text-zinc-500 font-mono uppercase">Your Referral Code</span>
                <p className="text-lg font-black text-white font-mono tracking-wider">{profile.referralCode}</p>
              </div>
              <button
                onClick={handleCopyCode}
                className="p-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-lg transition-colors shrink-0 flex items-center gap-2 text-xs font-mono font-bold"
                id="referral-copy-btn"
              >
                {copiedCode ? <ClipboardCheck className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-zinc-400" />}
                {copiedCode ? "Copied" : "Copy"}
              </button>
            </div>

            {/* Referrals Count Indicator */}
            <div className="flex items-center gap-3 p-4 bg-zinc-950/60 border border-zinc-900 rounded-lg mb-8 text-sm" id="referral-stats-box">
              <div className="w-10 h-10 bg-blue-500/10 border border-blue-500/20 rounded-lg flex items-center justify-center text-blue-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-zinc-400">Total Referred Users</p>
                <p className="text-lg font-bold text-white font-mono">{profile.referralsCount || 0} Registered</p>
              </div>
            </div>
          </div>

          {/* Redeem Code Form */}
          <div className="pt-6 border-t border-zinc-900">
            {profile.referredBy ? (
              <div className="bg-zinc-950 border border-zinc-900 p-4 rounded text-zinc-500 text-xs font-mono uppercase text-center">
                Referral code already claimed.
              </div>
            ) : (
              <form onSubmit={handleClaimReferral} className="space-y-3" id="referral-claim-form">
                <label htmlFor="ref-input" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider font-mono">Claim Friend's Code</label>
                <div className="flex gap-2">
                  <input
                    id="ref-input"
                    type="text"
                    required
                    placeholder="ENTER CODE"
                    value={referralInput}
                    onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                    className="block w-full px-3 py-2 bg-zinc-950 border border-zinc-850 rounded-md text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-mono tracking-wider uppercase"
                  />
                  <button
                    type="submit"
                    disabled={claimingReferral}
                    id="referral-claim-submit"
                    className="px-4 py-2 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-md uppercase tracking-wider text-xs shadow-lg flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {claimingReferral ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Global Leaderboard Panel */}
        <div className="lg:col-span-2 bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 h-full flex flex-col justify-between" id="leaderboard-panel">
          <div>
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs font-semibold text-zinc-500 font-mono uppercase tracking-wider">High Scores</span>
              <span className="flex items-center gap-1 text-amber-400 text-xs font-bold font-mono"><Trophy className="w-3.5 h-3.5 animate-bounce" /> Hall of Fame</span>
            </div>

            <h3 className="text-xl font-extrabold text-white uppercase tracking-wider mb-2">Global Leaderboard</h3>
            <p className="text-zinc-400 text-sm mb-6">
              Compete against other active earners to rise to the top of our community hall of fame leaderboard.
            </p>

            {loading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-red-500" />
              </div>
            ) : leaders.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-zinc-500 font-mono text-sm">
                No earners recorded yet. Be the first to scale!
              </div>
            ) : (
              <div className="overflow-x-auto" id="leaderboard-table">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-900 text-zinc-500 font-mono uppercase text-xs">
                      <th className="py-3 px-2">Rank</th>
                      <th className="py-3">Roblox User</th>
                      <th className="py-3">Referrals</th>
                      <th className="py-3 text-right">Coin Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900">
                    {leaders.map((lead, idx) => {
                      const isSelf = lead.uid === profile.uid;
                      let rankStyle = "text-zinc-400 font-mono font-medium";
                      if (idx === 0) rankStyle = "text-amber-400 font-extrabold";
                      else if (idx === 1) rankStyle = "text-zinc-300 font-extrabold";
                      else if (idx === 2) rankStyle = "text-amber-600 font-extrabold";

                      return (
                        <tr key={lead.uid} className={`hover:bg-zinc-950/10 transition-colors ${isSelf ? "bg-red-600/5 font-semibold" : ""}`}>
                          <td className="py-3.5 px-2">
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded ${rankStyle}`}>
                              #{idx + 1}
                            </span>
                          </td>
                          <td className="py-3.5 flex items-center gap-2">
                            <span className="text-white font-medium">{lead.robloxUsername}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 bg-red-600/10 border border-red-500/20 text-red-400 rounded text-[9px] font-black uppercase tracking-wider font-mono">You</span>
                            )}
                          </td>
                          <td className="py-3.5 font-mono text-zinc-400 text-xs">
                            {lead.referralsCount || 0} users
                          </td>
                          <td className="py-3.5 text-right font-mono font-bold text-amber-400">
                            {lead.coins} COINS
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
