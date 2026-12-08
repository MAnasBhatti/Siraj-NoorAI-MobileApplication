function CategoryFilter({ selected, setSelected }) {
  const categories = [
    "All",
    "Prophets",
    "Seerah",
    "Sahaba",
    "Islamic Values"
  ];

  return (
    <div className="flex gap-2 min-w-max">
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => setSelected(cat)}
          className={`px-5 py-2.5 min-h-[44px] rounded-full font-bold text-sm transition-all duration-300 active:scale-95 ${
            selected === cat
              ? "bg-gradient-to-r from-palm-600 to-palm-500 text-white shadow-palm-glow"
              : "bg-white dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-palm-600/10 dark:hover:bg-white/20 hover:text-palm-700 dark:hover:text-white border border-palm-900/10 dark:border-white/5"
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}

export default CategoryFilter;