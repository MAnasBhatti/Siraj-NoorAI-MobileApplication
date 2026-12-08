import { Link, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { Home, BookOpen, Sparkles, User, LogIn, BookHeart, Bookmark } from 'lucide-react';

function BottomNav() {
  const location = useLocation();
  const { user } = useAuth();
  
  if (!user) return null;

  const tabs = [
    { name: "Home", path: "/", icon: Home },
    { name: "Stories", path: "/stories", icon: BookOpen },
    { name: "Quran", path: "/quran", icon: BookHeart },
    { name: "Vocab", path: "/vocab", icon: Sparkles },
    { name: "Bookmarks", path: "/bookmarks", icon: Bookmark },
    { name: user ? "Profile" : "Login", path: user ? "/profile" : "/login", icon: user ? User : LogIn }
  ];

  return (
    <div className="md:hidden fixed bottom-3 left-3 right-3 z-50 pb-[env(safe-area-inset-bottom)]">
      <div className="glass-panel rounded-[2rem] shadow-lift flex justify-around px-1.5 py-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.path;
          return (
            <Link
              key={tab.path}
              to={tab.path}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center min-w-[52px] min-h-[52px] px-2 rounded-full text-[11px] font-bold transition-all duration-300 ${
                isActive
                  ? "bg-gradient-to-br from-palm-500 to-palm-700 text-white shadow-palm-glow scale-105"
                  : "text-slate-500 dark:text-slate-400 hover:text-palm-700 dark:hover:text-white hover:bg-palm-600/10 dark:hover:bg-white/5 active:scale-95"
              }`}
            >
              <Icon size={23} className="mb-0.5" strokeWidth={isActive ? 2.5 : 2} />
              {tab.name}
            </Link>
          )
        })}
      </div>
    </div>
  );
}

export default BottomNav;