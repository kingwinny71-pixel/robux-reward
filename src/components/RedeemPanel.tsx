import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { Coins, Gift, Send, Loader2, Info, ArrowRight, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";

export const RedeemPanel: React.FC = () => {
  const { profile, getAuthToken, refreshProfile, addToast } = useApp();
  const [submittingOption, setSubmittingOption] = useState<string | null>(null);

  if (!profile) return null;

  const rewardOptions = [
    {
      id: "option-a",
      name: "100 Robux Reward Bundle",
      coinsRequired: 100,
      description: "Standard starter reward pack. Standard delivery within 24 hours directly to your designated Roblox account.",
      robuxAmount: 100
    },
    {
      id: "option-b",
      name: "500 Robux Reward Bundle",
      coinsRequired: 500,
      description: "Premium intermediate reward bundle. Priority handling and direct transfer within 12 hours.",
      robuxAmount: 500
    },
    {
      id: "option-c",
      name: "1000 Robux Reward Bundle",
      coinsRequired: 1000,
      description: "Ultimate champion reward bundle. Instant priority line delivery within 4 hours. Highly recommended!",
      robuxAmount: 1000
    }
  ];

  const handleRedeem = async (optionId: string, coinsRequired: number) => {
    if (!profile.robloxUsername || profile.robloxUsername.trim() === "") {
      addToast("You must set a Roblox Username in your profile before submitting redemptions.", "error");
      return;
    }

    if (profile.coins < coinsRequired) {
      addToast(`Insufficient coins. You need ${coinsRequired} coins to redeem this option.`, "error");
      return;
    }

    setSubmittingOption(optionId);
    try {
      const token = await getAuthToken();
      const res = await fetch("/api/redeem/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ optionId })
      });

      const data = await res.json();
      if (res.ok) {
        addToast(data.message, "success");
        await refreshProfile();
      } else {
        addToast(data.error || "Failed to submit redemption request.", "error");
      }
    } catch (error) {
      console.error(error);
      addToast("Redemption request failed. Please check network connection.", "error");
    } finally {
      setSubmittingOption(null);
    }
  };

  return (
    <div id="redeem-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-zinc-100 min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-black uppercase tracking-tight text-white mb-2">Robux Redeem Center</h1>
        <p className="text-zinc-400 text-sm max-w-2xl">
          Swap your verified earned coins for official Roblox Robux. Requests are reviewed and processed by our moderators within 24 hours.
        </p>
      </div>

      {/* Warning Alert if Roblox username not set */}
      {!profile.robloxUsername && (
        <div className="mb-8 p-4 bg-red-950/40 border border-red-800 text-red-200 rounded-lg text-sm flex items-start gap-3">
          <Info className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Roblox Account Missing!</p>
            <p>You cannot submit redemptions until you configure your Roblox Username in profile settings. This guarantees we send Robux to the correct account.</p>
          </div>
        </div>
      )}

      {/* Grid of options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12" id="redeem-options-grid">
        {rewardOptions.map((opt) => {
          const isAffordable = profile.coins >= opt.coinsRequired;
          const isProcessing = submittingOption === opt.id;

          return (
            <motion.div
              key={opt.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-zinc-900/40 border rounded-2xl p-6 flex flex-col justify-between transition-all relative overflow-hidden group ${
                isAffordable 
                  ? "border-zinc-800 hover:border-red-500/20 shadow-lg shadow-zinc-950/50" 
                  : "border-zinc-950 opacity-80"
              }`}
              id={`redeem-card-${opt.id}`}
            >
              {/* Highlight badge for largest pack */}
              {opt.id === "option-c" && (
                <div className="absolute top-0 right-0 bg-gradient-to-l from-red-600 to-amber-600 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-lg font-mono">
                  Best Value
                </div>
              )}

              <div>
                {/* Visual Icon Header */}
                <div className="w-12 h-12 bg-red-600/10 border border-red-500/20 rounded-xl flex items-center justify-center mb-6 text-red-400 group-hover:bg-red-600/20 transition-all">
                  <Gift className="w-6 h-6" />
                </div>

                <h3 className="text-xl font-extrabold text-white mb-2 uppercase">{opt.name}</h3>
                <p className="text-zinc-400 text-sm mb-6 leading-relaxed min-h-[4rem]">{opt.description}</p>

                {/* Coin Tag */}
                <div className="flex items-center gap-1.5 font-mono text-amber-400 font-bold text-sm bg-zinc-950/60 border border-zinc-900 px-3 py-1.5 rounded-lg w-max mb-6">
                  <Coins className="w-4 h-4 text-amber-400" />
                  Cost: {opt.coinsRequired} Coins
                </div>
              </div>

              <div>
                <button
                  id={`redeem-btn-${opt.id}`}
                  onClick={() => handleRedeem(opt.id, opt.coinsRequired)}
                  disabled={isProcessing || !isAffordable || !profile.robloxUsername}
                  className={`w-full py-3.5 rounded-lg text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                    isAffordable && profile.robloxUsername
                      ? "bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white shadow-lg shadow-red-950/20 hover:scale-[1.01]"
                      : "bg-zinc-950 border border-zinc-800 text-zinc-500 cursor-not-allowed"
                  }`}
                >
                  {isProcessing ? (
                    <Loader2 className="w-5 h-5 animate-spin text-red-500" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {isProcessing ? "Submitting..." : isAffordable ? "Submit Request" : "Insufficient Coins"}
                </button>

                {/* Requirements Help Label */}
                <p className="text-[10px] text-zinc-500 text-center font-mono mt-3 uppercase tracking-wider">
                  Target Account: {profile.robloxUsername || "None Set"}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Safety Policy Info Banner */}
      <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6" id="redeem-footer-banner">
        <div className="flex items-center gap-4 text-left">
          <div className="w-12 h-12 bg-green-500/10 border border-green-500/20 rounded-full flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-green-400" />
          </div>
          <div>
            <h4 className="font-extrabold text-white uppercase tracking-wider text-sm mb-1">Redemption Processing Policy</h4>
            <p className="text-zinc-400 text-xs leading-relaxed max-w-2xl">
              All reward redemptions are subject to standard moderator audit checks. Our system runs 100% on actual, legitimately sponsored Roblox assets and payout group distributions to comply strictly with general guidelines.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
