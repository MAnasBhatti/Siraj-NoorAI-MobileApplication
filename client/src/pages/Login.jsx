import { useState } from "react";
import LoginForm from "../components/Auth/LoginForm";
import { Moon, Sparkles, ShieldCheck, ArrowLeft, Star } from "lucide-react";
import { Link } from "react-router-dom";

function Login() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-cream-100 dark:bg-night-950 relative overflow-hidden font-sans selection:bg-gold-500/30 selection:text-gold-700 dark:selection:text-gold-200 transition-colors duration-300">

      {/* Phase 5 background: soft cream gradient, Islamic pattern, emerald + gold glows */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 pattern-islamic opacity-70 dark:opacity-30"></div>
        <div className="absolute top-[-20%] left-[-10%] w-[60vw] h-[60vw] bg-palm-500/15 dark:bg-palm-600/20 rounded-full blur-[150px] pointer-events-none animate-pulse-slow"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] bg-gold-500/15 dark:bg-gold-600/10 rounded-full blur-[150px] pointer-events-none animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-[30%] left-[50%] w-[40vw] h-[40vw] bg-teal-400/10 dark:bg-teal-500/10 rounded-full blur-[150px] pointer-events-none animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      {/* Back Button - Top Left Screen */}
      <Link
        to="/"
        className="absolute top-6 left-6 sm:top-10 sm:left-10 z-50 flex items-center gap-2 min-h-[44px] text-slate-600 dark:text-slate-300 hover:text-palm-700 dark:hover:text-white bg-white/70 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] px-4 py-2 rounded-full backdrop-blur-md border border-palm-900/10 dark:border-white/10 shadow-soft dark:shadow-none transition-all duration-300 group"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        <span className="text-sm font-bold">Back to Home</span>
      </Link>

      {/* Center Form Card */}
      <div className="w-full max-w-md card-surface rounded-[2.5rem] relative z-10 overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700 p-8 sm:p-10 group/card hover:border-gold-400/50 transition-colors duration-500">

        {/* Glowing border top */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent opacity-60 group-hover/card:opacity-100 transition-opacity duration-700"></div>

        <div className="flex flex-col items-center mb-8 relative z-10">
          <div className="mb-5 group-hover/card:scale-110 group-hover/card:rotate-[-2deg] transition-transform duration-500">
            <img
              src="/logo.jpg"
              alt="NoorKids Logo"
              className="w-16 h-16 rounded-2xl shadow-gold-glow border-2 border-gold-400/50 object-cover"
            />
          </div>
          <h1 className="text-3xl font-black text-palm-950 dark:text-white tracking-tight mb-2 text-center">
            Welcome back
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium text-center">
            Log in to continue the learning journey.
          </p>
        </div>

        {/* The Form Itself */}
        <div className="relative">
          <LoginForm />
        </div>

        {/* Admin Link */}
        <div className="mt-8 pt-6 border-t border-palm-900/10 dark:border-white/5 text-center">
          <Link
            to="/admin-login"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] text-xs font-bold text-slate-500 hover:text-palm-600 dark:hover:text-palm-300 transition-colors px-4 py-2 rounded-full hover:bg-palm-600/10 group/admin"
          >
            <ShieldCheck size={14} className="group-hover/admin:rotate-12 transition-transform" />
            Go to Admin Portal
          </Link>
        </div>

      </div>
    </div>
  );
}

export default Login;
