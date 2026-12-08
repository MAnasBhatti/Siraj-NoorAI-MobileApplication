function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div
      className="glass-card rounded-[2.5rem] p-8 card-pop group flex flex-col items-center text-center"
    >
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-palm-500/15 to-gold-500/15 flex items-center justify-center text-palm-600 dark:text-gold-400 mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500 border border-palm-500/25 dark:border-gold-400/25">
        <Icon size={40} strokeWidth={1.5} />
      </div>

      <h2 className="text-2xl font-bold mb-4 text-palm-950 dark:text-white group-hover:text-palm-600 dark:group-hover:text-gold-300 transition-colors duration-300">
        {title}
      </h2>

      <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
        {description}
      </p>
    </div>
  );
}

export default FeatureCard;