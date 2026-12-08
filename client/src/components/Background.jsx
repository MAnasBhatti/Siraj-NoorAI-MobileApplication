import { Moon } from 'lucide-react';

function Background() {
  return (
    <>
      {/* Phase 5 base: soft cream + subtle Islamic pattern (light) /
          deep emerald night (dark), with ambient emerald + gold glows. */}
      <div className="fixed inset-0 -z-50 bg-cream-100 dark:bg-night-950 transition-colors duration-300">
        {/* Geometric pattern — light theme only, very subtle */}
        <div className="absolute inset-0 pattern-islamic opacity-60 dark:hidden" />

        {/* Ambient glows */}
        <div
          className="absolute inset-0 dark:hidden"
          style={{
            backgroundImage: `
              radial-gradient(circle at 80% 20%, rgba(245,158,11,0.10) 0%, rgba(245,158,11,0) 50%),
              radial-gradient(circle at 20% 80%, rgba(20,117,82,0.10) 0%, rgba(20,117,82,0) 50%)
            `
          }}
        />
        <div
          className="absolute inset-0 hidden dark:block"
          style={{
            backgroundImage: `
              radial-gradient(circle at 80% 20%, rgba(20,117,82,0.35) 0%, rgba(20,117,82,0) 50%),
              radial-gradient(circle at 20% 80%, rgba(11,61,46,0.5) 0%, rgba(11,61,46,0) 55%),
              radial-gradient(circle at 60% 90%, rgba(245,158,11,0.06) 0%, rgba(245,158,11,0) 45%)
            `
          }}
        />
      </div>

      {/* Elegant Crescent Moon — dark theme only */}
      <div className="fixed top-12 right-12 md:top-20 md:right-24 -z-30 pointer-events-none opacity-40 mix-blend-screen hidden dark:block">
        <div className="relative">
          {/* Subtle glow behind moon */}
          <div
            className="absolute inset-0 rounded-full scale-[2]"
            style={{ background: 'radial-gradient(circle, rgba(253,230,138,0.15) 0%, rgba(253,230,138,0) 70%)' }}
          />
          <Moon
            size={120}
            strokeWidth={1}
            className="text-amber-100/80 drop-shadow-[0_0_15px_rgba(253,230,138,0.3)] relative z-10"
            fill="currentColor"
          />
        </div>
      </div>
    </>
  );
}

export default Background;
