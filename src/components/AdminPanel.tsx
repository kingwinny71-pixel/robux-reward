import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Shield, Users, Coins, Gift, Check, X, Search, Plus, Minus, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { UserProfile, RedeemRequest } from "../types";

export const AdminPanel: React.FC = () => {
  const { profile, getAuthToken, addToast } = useApp();
  
  // Tabs: "stats" | "redeems" | "users"
  const [activeTab, setActiveTab] = useState<"stats" | "redeems" | "users">("stats");

  // Stats data
  const [stats, setStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Users data
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Redeems data
  const [redeems, setRedeems] = useState<RedeemRequest[]>([]);
  const [loadingRedeems, setLoadingRedeems] = useState(false);
  const [adminComments, setAdminComments] = useState<Record<string, string>>({});
  const [processingRedeemId, setProcessingRedeemId] = useState<string | null>(null);

  // Balance adjustment modal/panel state
  const [adjustingUserId, setAdjustingUserId] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustAction, setAdjustAction] = useState<"add" | "deduct">("add");
  const [submittingAdjustment, setSubmittingAdjustment] = useState(false);

  const fetchStats = async () => {
    try {
      setLoadingStats(true);
      const token = await getAuthToken();
      const res = await fetch("/api/admin/stats", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setStats(data.stats);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchRedeems = async () => {
    try {
      setLoadingRedeems(true);
      const token = await getAuthToken();
      const res = await fetch("/api/admin/redeems", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setRedeems(data.redeems || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingRedeems(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const token = await getAuthToken();
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(searchQuery)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (profile?.role === "admin") {
      if (activeTab === "stats") fetchStats();
      else if (activeTab === "redeems") fetchRedeems();
      else if (activeTab === "users") fetchUsers();
    }
  }, [activeTab, profile]);

  if (!profile || profile.role !== "admin") {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center" id="admin-unauthorized">
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4 animate-bounce" />
        <h2 className="text-2xl font-black uppercase text-white mb-2">Access Denied</h2>
        <p className="text-zinc-500 text-sm max-w-md mx-auto">
          You do not possess the required administrator authorizations to view this console node.
        </p>
      </div>
    );
  }

  // Handle Approve/Reject Redemptions
  const handleProcessRedeem = async (redeemId: string, status: "Approved" | "Rejected") => {
    setProcessingRedeemId(redeemId);
    try {
      const token = await getAuthToken();
      const res = await fetch(`/api/admin/redeems/${redeemId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status,
          adminComment: adminComments[redeemId] || ""
        })
      });

      const data = await res.json();
      if (res.ok) {
        addToast(data.message, "success");
        fetchRedeems();
      } else {
        addToast(data.error || "Failed to process redemption request.", "error");
      }
    } catch (err) {
      addToast("Failed to process request.", "error");
    } finally {
      setProcessingRedeemId(null);
    }
  };

  // Handle Balance adjustment submissions
  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingUserId || !adjustAmount) return;

    setSubmittingAdjustment(true);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/admin/adjust-balance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: adjustingUserId,
          amount: Number(adjustAmount),
          action: adjustAction
        })
      });

      const data = await res.json();
      if (res.ok) {
        addToast(data.message, "success");
        setAdjustingUserId(null);
        setAdjustAmount("");
        fetchUsers();
      } else {
        addToast(data.error || "Failed to adjust balance.", "error");
      }
    } catch (err) {
      addToast("Failed to update user balance.", "error");
    } finally {
      setSubmittingAdjustment(false);
    }
  };

  return (
    <div id="admin-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-zinc-100 min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-900 pb-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-white flex items-center gap-2">
            <Shield className="w-8 h-8 text-red-500" />
            Admin Command Node
          </h1>
          <p className="text-zinc-500 text-sm mt-1">Platform management console. Monitor statistics, review redeems, and adjust user balances.</p>
        </div>

        {/* Console Mode Indicator */}
        <span className="px-3 py-1 bg-red-600/10 border border-red-500/20 text-red-400 rounded text-xs font-mono font-bold uppercase tracking-widest flex items-center gap-1.5 animate-pulse">
          <Sparkles className="w-3.5 h-3.5" />
          Admin Session
        </span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-zinc-900 mb-8" id="admin-tabs">
        <button
          onClick={() => setActiveTab("stats")}
          className={`px-6 py-3 font-extrabold uppercase tracking-wider text-xs transition-all border-b-2 shrink-0 ${
            activeTab === "stats" ? "border-red-600 text-red-400 bg-red-600/5 font-bold" : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
          id="admin-tab-stats"
        >
          Overview Statistics
        </button>
        <button
          onClick={() => setActiveTab("redeems")}
          className={`px-6 py-3 font-extrabold uppercase tracking-wider text-xs transition-all border-b-2 shrink-0 ${
            activeTab === "redeems" ? "border-red-600 text-red-400 bg-red-600/5 font-bold" : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
          id="admin-tab-redeems"
        >
          Redemption Queue
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={`px-6 py-3 font-extrabold uppercase tracking-wider text-xs transition-all border-b-2 shrink-0 ${
            activeTab === "users" ? "border-red-600 text-red-400 bg-red-600/5 font-bold" : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
          id="admin-tab-users"
        >
          Accounts Manager
        </button>
      </div>

      {/* Overview stats view */}
      {activeTab === "stats" && (
        loadingStats ? (
          <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-red-500" /></div>
        ) : (
          <div className="space-y-8" id="admin-stats-view">
            {/* Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Stat 1 */}
              <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6" id="stat-card-users">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-zinc-500 font-mono text-xs uppercase">Total Users</span>
                  <Users className="w-5 h-5 text-zinc-600" />
                </div>
                <div className="text-3xl font-extrabold text-white font-mono">{stats?.totalUsers || 0}</div>
                <div className="text-[10px] text-zinc-500 font-mono uppercase mt-1">Registrations</div>
              </div>

              {/* Stat 2 */}
              <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6" id="stat-card-coins">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-zinc-500 font-mono text-xs uppercase">Total Coins</span>
                  <Coins className="w-5 h-5 text-amber-500" />
                </div>
                <div className="text-3xl font-extrabold text-amber-400 font-mono">{stats?.totalCoins || 0}</div>
                <div className="text-[10px] text-zinc-500 font-mono uppercase mt-1">Global Circulation</div>
              </div>

              {/* Stat 3 */}
              <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6" id="stat-card-redeems">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-zinc-500 font-mono text-xs uppercase">Pending Requests</span>
                  <Gift className="w-5 h-5 text-red-500" />
                </div>
                <div className="text-3xl font-extrabold text-red-400 font-mono">{stats?.pendingRedeems || 0}</div>
                <div className="text-[10px] text-zinc-500 font-mono uppercase mt-1">Awaiting Review</div>
              </div>

              {/* Stat 4 */}
              <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6" id="stat-card-robux">
                <div className="flex justify-between items-start mb-4">
                  <span className="text-zinc-500 font-mono text-xs uppercase">Robux Disbursed</span>
                  <Gift className="w-5 h-5 text-green-500" />
                </div>
                <div className="text-3xl font-extrabold text-green-400 font-mono">{stats?.totalRobuxSpent || 0} R$</div>
                <div className="text-[10px] text-zinc-500 font-mono uppercase mt-1">Total Payouts</div>
              </div>
            </div>

            {/* General diagnostics row */}
            <div className="bg-zinc-900/20 border border-zinc-900 p-6 rounded-xl flex justify-between items-center text-sm font-mono" id="stat-card-diagnostics">
              <div>
                <span className="text-zinc-500 mr-2 uppercase">Total Ads verification events:</span>
                <span className="text-white font-bold">{stats?.totalAdsWatched || 0} completions</span>
              </div>
              <div>
                <span className="text-zinc-500 mr-2 uppercase">Total Referral Claims:</span>
                <span className="text-white font-bold">{stats?.totalReferrals || 0} events</span>
              </div>
            </div>
          </div>
        )
      )}

      {/* Redeems tab */}
      {activeTab === "redeems" && (
        loadingRedeems ? (
          <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-red-500" /></div>
        ) : redeems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-zinc-500 font-mono text-sm" id="empty-redeems-queue">
            No redemptions filed in database yet.
          </div>
        ) : (
          <div className="space-y-6" id="redeems-queue-list">
            {redeems.map((req) => (
              <div key={req.id} className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6" id={`queue-item-${req.id}`}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                  <div>
                    <h4 className="text-lg font-extrabold text-white uppercase">{req.rewardOption}</h4>
                    <p className="text-xs text-zinc-400 font-mono">User ID: {req.userId} | Email: {req.email}</p>
                  </div>
                  
                  {/* Status Indicator */}
                  <span className={`px-2.5 py-1 rounded font-mono text-[10px] font-black uppercase ${
                    req.status === "Pending" ? "bg-yellow-500/10 border border-yellow-500/20 text-yellow-400" :
                    req.status === "Approved" ? "bg-green-500/10 border border-green-500/20 text-green-400" :
                    "bg-red-500/10 border border-red-500/20 text-red-400"
                  }`}>
                    {req.status}
                  </span>
                </div>

                {/* Grid stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-t border-b border-zinc-900 mb-4 text-xs font-mono">
                  <div>
                    <span className="text-zinc-500 block uppercase">Recipient Name</span>
                    <span className="text-white font-bold">{req.robloxUsername}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block uppercase">Coins Spent</span>
                    <span className="text-amber-400 font-bold">{req.coinsSpent} Coins</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block uppercase">Created At</span>
                    <span className="text-zinc-400">{new Date(req.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block uppercase">Processed At</span>
                    <span className="text-zinc-400">{req.processedAt ? new Date(req.processedAt).toLocaleDateString() : "Pending"}</span>
                  </div>
                </div>

                {/* Review Form (if pending) */}
                {req.status === "Pending" ? (
                  <div className="space-y-4 pt-2">
                    <div>
                      <label htmlFor={`comment-${req.id}`} className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Moderation/Disbursement Comments</label>
                      <input
                        id={`comment-${req.id}`}
                        type="text"
                        placeholder="e.g., Transfer verified via Roblox Group pay."
                        value={adminComments[req.id] || ""}
                        onChange={(e) => setAdminComments({ ...adminComments, [req.id]: e.target.value })}
                        className="block w-full px-3 py-2.5 bg-zinc-950 border border-zinc-850 rounded text-sm text-zinc-100 placeholder-zinc-700 focus:outline-none focus:ring-1 focus:ring-red-500"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleProcessRedeem(req.id, "Approved")}
                        disabled={processingRedeemId === req.id}
                        className="flex items-center gap-1.5 px-4 h-10 bg-green-600 hover:bg-green-500 text-black font-extrabold rounded text-xs uppercase tracking-wider"
                      >
                        {processingRedeemId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        Approve & Deliver
                      </button>
                      <button
                        onClick={() => handleProcessRedeem(req.id, "Rejected")}
                        disabled={processingRedeemId === req.id}
                        className="flex items-center gap-1.5 px-4 h-10 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-red-500 font-extrabold rounded text-xs uppercase tracking-wider"
                      >
                        {processingRedeemId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                        Reject & Refund
                      </button>
                    </div>
                  </div>
                ) : (
                  req.adminComment && (
                    <div className="text-xs bg-zinc-950/60 p-3 rounded border border-zinc-900 text-zinc-400 font-sans">
                      <span className="font-bold text-zinc-500 uppercase tracking-wider mr-2">Disbursement Note:</span>
                      {req.adminComment}
                    </div>
                  )
                )}
              </div>
            ))}
          </div>
        )
      )}

      {/* Users tab */}
      {activeTab === "users" && (
        <div className="space-y-6" id="admin-users-view">
          {/* Search bar */}
          <div className="flex gap-2">
            <div className="relative flex-grow">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500"><Search className="w-5 h-5" /></div>
              <input
                id="search-users-input"
                type="text"
                placeholder="Search accounts by Email or Roblox Username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 bg-zinc-950 border border-zinc-850 rounded-lg text-sm text-zinc-100 placeholder-zinc-600"
              />
            </div>
            <button onClick={fetchUsers} className="px-6 py-3 bg-zinc-900 hover:bg-zinc-850 rounded-lg font-bold border border-zinc-800 transition-colors uppercase tracking-wider text-xs">Search</button>
          </div>

          {loadingUsers ? (
            <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-red-500" /></div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-zinc-500 font-mono text-sm">
              No matching accounts discovered in the database.
            </div>
          ) : (
            <div className="overflow-x-auto bg-zinc-900/40 border border-zinc-900 rounded-xl p-6" id="admin-users-table">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-zinc-900 text-zinc-500 font-mono uppercase text-xs">
                    <th className="py-3">Email Address</th>
                    <th className="py-3">Roblox Account</th>
                    <th className="py-3">Member Since</th>
                    <th className="py-3">Balance</th>
                    <th className="py-3 text-right">Moderator Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {users.map((u) => (
                    <tr key={u.uid} className="hover:bg-zinc-950/20 transition-colors">
                      <td className="py-4">
                        <span className="text-white font-medium">{u.email}</span>
                        <span className="block text-[10px] text-zinc-500 font-mono mt-0.5">UID: {u.uid}</span>
                      </td>
                      <td className="py-4 font-sans font-medium text-zinc-300">
                        {u.robloxUsername || "Not Linked"}
                        <span className="block text-[10px] text-zinc-500 font-mono mt-0.5">Ref Code: {u.referralCode} ({u.referralsCount || 0} referrals)</span>
                      </td>
                      <td className="py-4 text-zinc-400 text-xs font-mono">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 font-mono font-bold text-amber-400">
                        {u.coins} COINS
                      </td>
                      <td className="py-4 text-right">
                        {adjustingUserId === u.uid ? (
                          <form onSubmit={handleAdjustBalance} className="inline-flex items-center gap-1.5" id={`adjust-form-${u.uid}`}>
                            <select
                              value={adjustAction}
                              onChange={(e) => setAdjustAction(e.target.value as "add" | "deduct")}
                              className="px-1.5 py-1 bg-zinc-950 border border-zinc-800 rounded text-xs font-mono"
                              id={`adjust-select-${u.uid}`}
                            >
                              <option value="add">Add</option>
                              <option value="deduct">Deduct</option>
                            </select>
                            <input
                              id={`adjust-input-${u.uid}`}
                              type="number"
                              required
                              placeholder="Amount"
                              value={adjustAmount}
                              onChange={(e) => setAdjustAmount(e.target.value)}
                              className="w-16 px-1.5 py-1 bg-zinc-950 border border-zinc-800 rounded text-xs text-center font-mono"
                            />
                            <button
                              type="submit"
                              disabled={submittingAdjustment}
                              id={`adjust-submit-${u.uid}`}
                              className="p-1.5 bg-green-600 hover:bg-green-500 text-black rounded transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setAdjustingUserId(null)}
                              id={`adjust-cancel-${u.uid}`}
                              className="p-1.5 bg-zinc-950 border border-zinc-800 text-zinc-400 rounded transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </form>
                        ) : (
                          <button
                            id={`control-adjust-btn-${u.uid}`}
                            onClick={() => {
                              setAdjustingUserId(u.uid);
                              setAdjustAction("add");
                              setAdjustAmount("");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 rounded text-xs font-mono font-semibold uppercase transition-colors"
                          >
                            <Coins className="w-3.5 h-3.5 text-amber-500" />
                            Adjust Coins
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
