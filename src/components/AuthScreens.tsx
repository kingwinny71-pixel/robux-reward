import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { useApp } from "../context/AppContext";
import { Eye, EyeOff, Mail, Lock, User, Key, ArrowLeft, Loader2 } from "lucide-react";
import { motion } from "motion/react";

export const LoginScreen: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loadingState, setLoadingState] = useState(false);
  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);
  
  const { addToast, refreshProfile } = useApp();
  const navigate = useNavigate();

  const handleGoogleSignIn = async () => {
    setLoadingState(true);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const idToken = await userCredential.user.getIdToken();
      
      // Bootstrap secure profile document on first access
      const response = await fetch("/api/user/profile", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      });

      if (!response.ok) {
        throw new Error("Failed to bootstrap secure user profile document.");
      }

      addToast("Successfully authenticated with Google!", "success");
      await refreshProfile();
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Google authentication error:", error);
      let errMsg = "Failed to authenticate with Google.";
      if (error.code === "auth/popup-closed-by-user") {
        errMsg = "Sign-in popup closed before completion.";
      } else if (error.code === "auth/operation-not-allowed") {
        errMsg = "Google sign-in is not enabled in Firebase Authentication console. Please enable it under Authentication -> Sign-in method.";
      }
      addToast(errMsg, "error");
    } finally {
      setLoadingState(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      addToast("Please fill in all fields.", "error");
      return;
    }

    setLoadingState(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      addToast("Successfully logged in!", "success");
      await refreshProfile();
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Login error:", error);
      let errMsg = "Failed to log in. Please check your credentials.";
      if (error.code === "auth/invalid-credential") {
        errMsg = "Incorrect email or password.";
      } else if (error.code === "auth/user-not-found") {
        errMsg = "Account does not exist.";
      } else if (error.code === "auth/wrong-password") {
        errMsg = "Incorrect password.";
      } else if (error.code === "auth/operation-not-allowed") {
        errMsg = "Email/Password sign-in is disabled. Please enable it in Firebase Console (Authentication -> Sign-in method), or authenticate with Google.";
      }
      addToast(errMsg, "error");
    } finally {
      setLoadingState(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      addToast("Please enter your email address.", "error");
      return;
    }

    setLoadingState(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      addToast("Password reset link sent to your email!", "success");
      setForgotPasswordMode(false);
    } catch (error: any) {
      console.error("Forgot password error:", error);
      addToast(error.message || "Failed to send reset link.", "error");
    } finally {
      setLoadingState(false);
    }
  };

  if (forgotPasswordMode) {
    return (
      <div id="forgot-password-screen" className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 bg-zinc-950 text-zinc-100 py-12">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-zinc-900/60 border border-zinc-800 rounded-xl p-8 shadow-2xl backdrop-blur-md"
        >
          <button
            onClick={() => setForgotPasswordMode(false)}
            className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-100 mb-6 text-sm font-semibold transition-colors"
            id="forgot-back-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </button>

          <h2 className="text-2xl font-bold tracking-tight text-white mb-2 uppercase font-sans">Reset Password</h2>
          <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
            Enter your account email below. We will transmit a customized password reset link so you can recover your reward coins.
          </p>

          <form onSubmit={handleForgotPassword} className="space-y-4" id="forgot-form">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-mono"
                />
              </div>
            </div>

            <button
              id="forgot-submit-btn"
              type="submit"
              disabled={loadingState}
              className="w-full flex items-center justify-center h-12 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-lg uppercase tracking-wider text-sm shadow-lg disabled:opacity-50"
            >
              {loadingState ? <Loader2 className="w-5 h-5 animate-spin" /> : "Send Reset Link"}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div id="login-screen" className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 bg-zinc-950 text-zinc-100 py-12 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-600/5 rounded-full blur-3xl pointer-events-none" />
      
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-zinc-900/60 border border-zinc-800 rounded-xl p-8 shadow-2xl backdrop-blur-md z-10"
      >
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold tracking-wider bg-gradient-to-r from-red-500 to-amber-500 bg-clip-text text-transparent uppercase font-sans">
            RobuxReward
          </h2>
          <p className="text-zinc-400 text-sm mt-2">Sign in to claim daily coins and redeem Robux</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4" id="login-form">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Mail className="w-5 h-5" />
              </div>
              <input
                id="login-email"
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Lock className="w-5 h-5" />
              </div>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full pl-10 pr-10 py-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-300"
                id="login-toggle-password"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono font-medium">
            <label className="flex items-center gap-2 text-zinc-400 hover:text-zinc-300 cursor-pointer">
              <input
                id="login-remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-zinc-800 bg-zinc-950 text-red-600 focus:ring-red-500 focus:ring-offset-0 focus:ring-opacity-0 w-4 h-4 cursor-pointer"
              />
              Remember Me
            </label>
            <button
              type="button"
              onClick={() => setForgotPasswordMode(true)}
              className="text-red-400 hover:text-red-300 transition-colors uppercase tracking-wider"
              id="login-forgot-btn"
            >
              Forgot Password?
            </button>
          </div>

          <button
            id="login-submit-btn"
            type="submit"
            disabled={loadingState}
            className="w-full flex items-center justify-center h-12 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-lg uppercase tracking-wider text-sm shadow-lg disabled:opacity-50"
          >
            {loadingState ? <Loader2 className="w-5 h-5 animate-spin" /> : "Sign In Account"}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-zinc-800"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase tracking-wider font-mono">
            <span className="bg-zinc-900/60 px-3 text-zinc-500 font-semibold backdrop-blur-md">Or Auth Via</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loadingState}
          className="w-full flex items-center justify-center gap-2 h-12 bg-zinc-950 hover:bg-zinc-900 text-zinc-100 border border-zinc-800 hover:border-zinc-700 font-bold rounded-lg uppercase tracking-wider text-xs shadow-md transition-all disabled:opacity-50"
          id="login-google-btn"
        >
          <svg className="w-4 h-4 shrink-0 text-red-500" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Continue With Google
        </button>

        <div className="mt-6 pt-6 border-t border-zinc-800 text-center text-sm">
          <span className="text-zinc-500">Don't have an account? </span>
          <Link to="/register" className="text-red-400 hover:text-red-300 font-bold transition-all" id="login-to-register">
            Register Here
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export const RegisterScreen: React.FC = () => {
  const [email, setEmail] = useState("");
  const [robloxUsername, setRobloxUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loadingState, setLoadingState] = useState(false);
  
  const { addToast, refreshProfile } = useApp();
  const navigate = useNavigate();

  const handleGoogleSignIn = async () => {
    setLoadingState(true);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const idToken = await userCredential.user.getIdToken();
      
      // Bootstrap secure profile document on first access
      const response = await fetch("/api/user/profile", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      });

      if (!response.ok) {
        throw new Error("Failed to bootstrap secure user profile document.");
      }

      addToast("Successfully authenticated with Google!", "success");
      await refreshProfile();
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Google authentication error:", error);
      let errMsg = "Failed to authenticate with Google.";
      if (error.code === "auth/popup-closed-by-user") {
        errMsg = "Sign-in popup closed before completion.";
      } else if (error.code === "auth/operation-not-allowed") {
        errMsg = "Google sign-in is not enabled in Firebase Authentication console. Please enable it under Authentication -> Sign-in method.";
      }
      addToast(errMsg, "error");
    } finally {
      setLoadingState(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !robloxUsername || !password || !confirmPassword) {
      addToast("Please fill in all fields.", "error");
      return;
    }

    if (password.length < 6) {
      addToast("Password must be at least 6 characters.", "error");
      return;
    }

    if (password !== confirmPassword) {
      addToast("Passwords do not match.", "error");
      return;
    }

    setLoadingState(true);
    try {
      // 1. Create User Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      
      // 2. Obtain verification token to authenticate custom profile builder API
      const idToken = await userCredential.user.getIdToken();
      
      // 3. Register user profile document securely via server
      const response = await fetch("/api/user/profile", {
        method: "GET", // Calling Profile GET automatically bootstraps their Firestore profile on first access
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      });

      if (!response.ok) {
        throw new Error("Failed to bootstrap secure user profile document.");
      }

      // 4. Update Roblox Username securely via server
      const usernameResponse = await fetch("/api/user/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify({ robloxUsername: robloxUsername.trim() })
      });

      if (!usernameResponse.ok) {
        throw new Error("Failed to set Roblox Username on profile.");
      }

      addToast("Account registered and configured successfully!", "success");
      await refreshProfile();
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Registration error:", error);
      let errMsg = error.message || "Failed to create account.";
      if (error.code === "auth/email-already-in-use") {
        errMsg = "This email is already registered.";
      } else if (error.code === "auth/invalid-email") {
        errMsg = "Invalid email address format.";
      } else if (error.code === "auth/operation-not-allowed") {
        errMsg = "Email/Password sign-in is disabled. Please enable it in Firebase Console (Authentication -> Sign-in method), or authenticate with Google.";
      }
      addToast(errMsg, "error");
    } finally {
      setLoadingState(false);
    }
  };

  return (
    <div id="register-screen" className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 bg-zinc-950 text-zinc-100 py-12 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-600/5 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-zinc-900/60 border border-zinc-800 rounded-xl p-8 shadow-2xl backdrop-blur-md z-10"
      >
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold tracking-wider bg-gradient-to-r from-red-500 to-amber-500 bg-clip-text text-transparent uppercase font-sans">
            RobuxReward
          </h2>
          <p className="text-zinc-400 text-sm mt-2">Create an account to start earning coins</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4" id="register-form">
          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Mail className="w-5 h-5" />
              </div>
              <input
                id="reg-email"
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-username" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Roblox Username</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <User className="w-5 h-5" />
              </div>
              <input
                id="reg-username"
                type="text"
                required
                placeholder="Builderman"
                value={robloxUsername}
                onChange={(e) => setRobloxUsername(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-sans"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Lock className="w-5 h-5" />
              </div>
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 font-mono">Confirm Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Key className="w-5 h-5" />
              </div>
              <input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 bg-zinc-950/80 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-start text-xs font-mono font-medium">
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-zinc-400 hover:text-zinc-300 transition-colors uppercase tracking-wider flex items-center gap-1.5"
              id="register-toggle-password"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showPassword ? "Hide Passwords" : "Show Passwords"}
            </button>
          </div>

          <button
            id="register-submit-btn"
            type="submit"
            disabled={loadingState}
            className="w-full flex items-center justify-center h-12 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-lg uppercase tracking-wider text-sm shadow-lg disabled:opacity-50"
          >
            {loadingState ? <Loader2 className="w-5 h-5 animate-spin" /> : "Create Free Account"}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-zinc-800"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase tracking-wider font-mono">
            <span className="bg-zinc-900/60 px-3 text-zinc-500 font-semibold backdrop-blur-md">Or Auth Via</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loadingState}
          className="w-full flex items-center justify-center gap-2 h-12 bg-zinc-950 hover:bg-zinc-900 text-zinc-100 border border-zinc-800 hover:border-zinc-700 font-bold rounded-lg uppercase tracking-wider text-xs shadow-md transition-all disabled:opacity-50"
          id="register-google-btn"
        >
          <svg className="w-4 h-4 shrink-0 text-red-500" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Continue With Google
        </button>

        <div className="mt-6 pt-6 border-t border-zinc-800 text-center text-sm">
          <span className="text-zinc-500">Already registered? </span>
          <Link to="/login" className="text-red-400 hover:text-red-300 font-bold transition-all" id="register-to-login">
            Login Here
          </Link>
        </div>
      </motion.div>
    </div>
  );
};
