import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { User, Shield, Info, Key, CheckCircle, Loader2 } from "lucide-react";
import { motion } from "motion/react";

export const ProfilePanel: React.FC = () => {
  const { profile, getAuthToken, refreshProfile, addToast } = useApp();
  const [usernameInput, setUsernameInput] = useState(profile?.robloxUsername || "");
  const [updating, setUpdating] = useState(false);

  if (!profile) return null;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) {
      addToast("Roblox username cannot be blank.", "error");
      return;
    }

    setUpdating(true);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ robloxUsername: usernameInput.trim() })
      });

      const data = await res.json();
      if (res.ok) {
        addToast("Roblox username updated successfully!", "success");
        await refreshProfile();
      } else {
        addToast(data.error || "Failed to update profile.", "error");
      }
    } catch (err) {
      addToast("Network request failed.", "error");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div id="profile-view" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-zinc-100 min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-black uppercase tracking-tight text-white mb-2">Profile & Preferences</h1>
        <p className="text-zinc-400 text-sm max-w-xl">
          Manage your account attributes, link your target Roblox username, and inspect global system access roles.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8" id="profile-grid">
        {/* Left Column - General Form */}
        <div className="md:col-span-2 bg-zinc-900/40 border border-zinc-900 rounded-xl p-6" id="profile-card-form">
          <h3 className="text-lg font-extrabold text-white uppercase tracking-wider mb-6">Roblox Association</h3>
          
          <form onSubmit={handleUpdateProfile} className="space-y-6" id="profile-update-form">
            <div>
              <label htmlFor="profile-username" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Linked Roblox Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                  <User className="w-5 h-5" />
                </div>
                <input
                  id="profile-username"
                  type="text"
                  required
                  placeholder="Enter Roblox Username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 bg-zinc-950 border border-zinc-850 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-sans"
                />
              </div>
              <p className="text-[11px] text-zinc-500 mt-2 font-mono uppercase tracking-wider">
                We use this username to verify and transfer rewards. Make sure it is spelled exactly as on Roblox!
              </p>
            </div>

            <button
              id="profile-save-btn"
              type="submit"
              disabled={updating}
              className="px-6 py-3 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-lg uppercase tracking-wider text-xs shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {updating ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              {updating ? "Saving Changes..." : "Save Profile"}
            </button>
          </form>

          {/* Guide Box */}
          <div className="mt-8 pt-8 border-t border-zinc-900" id="profile-guide-box">
            <h4 className="font-extrabold text-white text-sm uppercase tracking-wider mb-3">Redemption Instructions</h4>
            <ul className="space-y-3 text-xs text-zinc-400 leading-relaxed font-sans">
              <li className="flex gap-2">
                <span className="text-red-400 font-bold font-mono shrink-0">Step 1:</span>
                Assemble a balance of at least 100 reward coins by completed video ad sessions.
              </li>
              <li className="flex gap-2">
                <span className="text-red-400 font-bold font-mono shrink-0">Step 2:</span>
                Submit your redemption bundle in the Redeem Center. Make sure your Roblox name is associated correctly!
              </li>
              <li className="flex gap-2">
                <span className="text-red-400 font-bold font-mono shrink-0">Step 3:</span>
                Our moderators audit the request and disburse Robux via Roblox's Developer group payout system.
              </li>
            </ul>
          </div>
        </div>

        {/* Right Column - Status Attributes */}
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 h-max" id="profile-meta-sidebar">
          <h3 className="text-sm font-semibold text-zinc-500 font-mono uppercase tracking-wider mb-6">Security Settings</h3>

          <div className="space-y-6">
            {/* Field 1 */}
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-red-600/10 border border-red-500/20 rounded-lg flex items-center justify-center text-red-400 shrink-0">
                <Key className="w-4.5 h-4.5" />
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 font-mono uppercase block">Authentication Identifier</span>
                <span className="text-xs font-mono break-all font-medium text-zinc-300">{profile.uid}</span>
              </div>
            </div>

            {/* Field 2 */}
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center justify-center text-amber-400 shrink-0">
                <Shield className="w-4.5 h-4.5" />
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 font-mono uppercase block">Security Role</span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">{profile.role}</span>
              </div>
            </div>

            {/* Field 3 */}
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-green-500/10 border border-green-500/20 rounded-lg flex items-center justify-center text-green-400 shrink-0">
                <Info className="w-4.5 h-4.5" />
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 font-mono uppercase block">Compliance Node</span>
                <span className="text-xs text-green-400 font-bold font-mono">ENCRYPTED</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
