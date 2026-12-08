import { Search } from "lucide-react";

function SearchBar({ search, setSearch }) {
  return (
    <div className="relative w-full">
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
        <Search size={20} />
      </div>
      <input
        type="text"
        placeholder="Search for a story..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full bg-white dark:bg-black/20 border border-palm-900/15 dark:border-white/10 rounded-full py-4 pl-12 pr-6 text-palm-950 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-palm-500/40 focus:border-palm-500/60 transition-all duration-300 shadow-soft dark:shadow-none"
      />
    </div>
  );
}

export default SearchBar;