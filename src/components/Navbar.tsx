import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { Coins, LogOut, User, LayoutDashboard, Gift, History, Trophy, ShieldAlert } from "lucide-react";

export const Navbar: React.FC = () => {
  const { profile, logout } = useApp();
  const location = useLocation();

  if (!profile) return null;

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav id="app-navbar" className="bg-zinc-950 border-b border-zinc-900 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/dashboard" className="flex items-center gap-2" id="nav-brand">
              <span className="text-xl font-extrabold tracking-wider bg-gradient-to-r from-red-500 to-amber-500 bg-clip-text text-transparent uppercase font-sans">
                Robux<span className="text-zinc-100">Reward</span>
              </span>
            </Link>
          </div>

          {/* Navigation Links - Desktop */}
          <div className="hidden md:flex items-center space-x-1" id="nav-links">
            <Link
              to="/dashboard"
              id="nav-link-dashboard"
              className={`flex items-center gap-2 px-3 h-10 rounded-md text-sm font-medium transition-all ${
                isActive("/dashboard")
                  ? "bg-red-600/10 text-red-400 border border-red-500/20"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </Link>

            <Link
              to="/redeem"
              id="nav-link-redeem"
              className={`flex items-center gap-2 px-3 h-10 rounded-md text-sm font-medium transition-all ${
                isActive("/redeem")
                  ? "bg-red-600/10 text-red-400 border border-red-500/20"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
              }`}
            >
              <Gift className="w-4 h-4" />
              Redeem
            </Link>

            <Link
              to="/history"
              id="nav-link-history"
              className={`flex items-center gap-2 px-3 h-10 rounded-md text-sm font-medium transition-all ${
                isActive("/history")
                  ? "bg-red-600/10 text-red-400 border border-red-500/20"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
              }`}
            >
              <History className="w-4 h-4" />
              History
            </Link>

            <Link
              to="/leaderboard"
              id="nav-link-leaderboard"
              className={`flex items-center gap-2 px-3 h-10 rounded-md text-sm font-medium transition-all ${
                isActive("/leaderboard")
                  ? "bg-red-600/10 text-red-400 border border-red-500/20"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
              }`}
            >
              <Trophy className="w-4 h-4" />
              Leaderboard
            </Link>

            <Link
              to="/profile"
              id="nav-link-profile"
              className={`flex items-center gap-2 px-3 h-10 rounded-md text-sm font-medium transition-all ${
                isActive("/profile")
                  ? "bg-red-600/10 text-red-400 border border-red-500/20"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
              }`}
            >
              <User className="w-4 h-4" />
              Profile
            </Link>

            {profile.role === "admin" && (
              <Link
                to="/admin"
                id="nav-link-admin"
                className={`flex items-center gap-2 px-3 h-10 rounded-md text-sm font-medium transition-all ${
                  isActive("/admin")
                    ? "bg-amber-600/15 text-amber-400 border border-amber-500/20"
                    : "text-amber-500/80 hover:text-amber-300 hover:bg-amber-500/5"
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                Admin Panel
              </Link>
            )}
          </div>

          {/* User Info & Actions */}
          <div className="flex items-center gap-4">
            <div
              id="nav-balance-pill"
              className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-full text-sm font-semibold text-amber-400 font-mono shadow-inner"
            >
              <Coins className="w-4 h-4 text-amber-400 animate-pulse" />
              {profile.coins} COINS
            </div>

            <div className="hidden md:flex items-center gap-3">
              <span className="text-zinc-400 text-sm font-medium font-mono" id="nav-username">
                {profile.robloxUsername || "Anonymous"}
              </span>
              <button
                onClick={logout}
                className="text-zinc-400 hover:text-red-400 p-2 rounded-md transition-colors"
                id="nav-btn-logout"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile navigation row (scrollable sub-header for absolute mobile ergonomics) */}
      <div className="md:hidden flex items-center overflow-x-auto px-4 py-2 gap-1.5 border-t border-zinc-900 bg-zinc-950/80 scrollbar-none" id="nav-mobile-links">
        <Link
          to="/dashboard"
          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium shrink-0 transition-all ${
            isActive("/dashboard") ? "bg-red-600 text-white" : "text-zinc-400 bg-zinc-900"
          }`}
          id="nav-mobile-link-dashboard"
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          Dashboard
        </Link>
        <Link
          to="/redeem"
          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium shrink-0 transition-all ${
            isActive("/redeem") ? "bg-red-600 text-white" : "text-zinc-400 bg-zinc-900"
          }`}
          id="nav-mobile-link-redeem"
        >
          <Gift className="w-3.5 h-3.5" />
          Redeem
        </Link>
        <Link
          to="/history"
          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium shrink-0 transition-all ${
            isActive("/history") ? "bg-red-600 text-white" : "text-zinc-400 bg-zinc-900"
          }`}
          id="nav-mobile-link-history"
        >
          <History className="w-3.5 h-3.5" />
          History
        </Link>
        <Link
          to="/leaderboard"
          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium shrink-0 transition-all ${
            isActive("/leaderboard") ? "bg-red-600 text-white" : "text-zinc-400 bg-zinc-900"
          }`}
          id="nav-mobile-link-leaderboard"
        >
          <Trophy className="w-3.5 h-3.5" />
          Leaders
        </Link>
        <Link
          to="/profile"
          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium shrink-0 transition-all ${
            isActive("/profile") ? "bg-red-600 text-white" : "text-zinc-400 bg-zinc-900"
          }`}
          id="nav-mobile-link-profile"
        >
          <User className="w-3.5 h-3.5" />
          Profile
        </Link>
        {profile.role === "admin" && (
          <Link
            to="/admin"
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium shrink-0 transition-all ${
              isActive("/admin") ? "bg-amber-600 text-black font-semibold" : "text-amber-400 bg-zinc-900"
            }`}
            id="nav-mobile-link-admin"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Admin
          </Link>
        )}
        <button
          onClick={logout}
          className="flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-red-400 bg-zinc-900 shrink-0"
          id="nav-mobile-btn-logout"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>
    </nav>
  );
};
