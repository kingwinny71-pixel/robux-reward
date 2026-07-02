import React from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Coins, Gift, ShieldCheck, Play, ArrowRight, Zap, Target, Star } from "lucide-react";

export const LandingPage: React.FC = () => {
  return (
    <div id="landing-page" className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between overflow-x-hidden">
      {/* Hero Section */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 flex-grow flex flex-col justify-center items-center text-center">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Animated Badge */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full text-xs font-semibold text-red-400 uppercase tracking-widest mb-6 font-mono"
          id="landing-badge"
        >
          <Zap className="w-3.5 h-3.5 animate-bounce" />
          Season 2026 Live
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white mb-6 uppercase max-w-4xl leading-none font-sans"
          id="landing-title"
        >
          Earn Free <span className="bg-gradient-to-r from-red-500 via-orange-500 to-amber-500 bg-clip-text text-transparent">Robux</span> by Playing Ads
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="text-zinc-400 text-lg sm:text-xl max-w-2xl mb-10 leading-relaxed font-sans"
          id="landing-subtitle"
        >
          The #1 legitimate Roblox rewards platform. Complete simple rewarded ads, earn reward coins, and redeem them instantly for official Robux bundles! Safe, secure, and 100% verified.
        </motion.p>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto justify-center items-center mb-20 z-10"
          id="landing-actions"
        >
          <Link
            to="/register"
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-lg shadow-lg hover:shadow-red-500/10 transition-all text-base uppercase tracking-wider"
            id="landing-btn-start"
          >
            Start Earning Now
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            to="/login"
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-800 hover:border-zinc-700 font-bold rounded-lg transition-all text-base uppercase tracking-wider"
            id="landing-btn-login"
          >
            Sign In Account
          </Link>
        </motion.div>

        {/* How it Works / Grid */}
        <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8 text-left" id="landing-features-grid">
          {/* Step 1 */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 relative hover:border-red-500/20 transition-all group"
            id="landing-feature-1"
          >
            <div className="w-12 h-12 bg-red-600/10 rounded-lg flex items-center justify-center mb-4 border border-red-500/20 group-hover:bg-red-600/20 transition-all">
              <Play className="w-6 h-6 text-red-400" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-white">1. Watch Ads</h3>
            <p className="text-zinc-400 text-sm">
              Watch simple rewarded video ads on our secure system. Ads are verified completely server-side to guarantee safe credit.
            </p>
          </motion.div>

          {/* Step 2 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 relative hover:border-amber-500/20 transition-all group"
            id="landing-feature-2"
          >
            <div className="w-12 h-12 bg-amber-500/10 rounded-lg flex items-center justify-center mb-4 border border-amber-500/20 group-hover:bg-amber-500/20 transition-all">
              <Coins className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-white">2. Accumulate Coins</h3>
            <p className="text-zinc-400 text-sm">
              Earn +10 coins for every completed ad, claim your daily bonuses (+25 coins), and refer friends to get instant referral bonuses!
            </p>
          </motion.div>

          {/* Step 3 */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-6 relative hover:border-red-500/20 transition-all group"
            id="landing-feature-3"
          >
            <div className="w-12 h-12 bg-red-600/10 rounded-lg flex items-center justify-center mb-4 border border-red-500/20 group-hover:bg-red-600/20 transition-all">
              <Gift className="w-6 h-6 text-red-400" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-white">3. Redeem Robux</h3>
            <p className="text-zinc-400 text-sm">
              Submit your redemption requests. Once approved by our team, Robux is transferred straight to your Roblox account!
            </p>
          </motion.div>
        </div>

        {/* Stats Row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="mt-20 w-full border-t border-zinc-900 pt-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-center"
          id="landing-stats"
        >
          <div>
            <div className="text-3xl font-extrabold text-white">100k+</div>
            <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider">Active Earners</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-white">5M+</div>
            <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider">Coins Claimed</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-white">250k+</div>
            <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider">Robux Redeemed</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-white">100%</div>
            <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider">Legit & Verified</div>
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <footer id="landing-footer" className="bg-zinc-950 border-t border-zinc-900 py-6 text-center text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 RobuxReward. We are not affiliated with Roblox Corporation, Unity Ads, or Google. Built with cloud security.</p>
        </div>
      </footer>
    </div>
  );
};
