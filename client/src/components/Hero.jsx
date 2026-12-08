import { useMemo, useRef } from "react";
import { Sparkles, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useMotionValue, useSpring } from "framer-motion";

// Custom 4-Point Star SVG Component
function FourPointStar({ className, style }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="currentColor" 
      className={className}
      style={style}
    >
      <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
    </svg>
  );
}

function Hero() {
  const sectionRef = useRef(null);

  // Scroll Parallax Integration
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"]
  });

  const titleY = useTransform(scrollYProgress, [0, 1], [0, -50]);
  const titleScale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  const starParallaxY = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const glowScale = useTransform(scrollYProgress, [0, 1], [1, 1.5]);
  const glowOpacity = useTransform(scrollYProgress, [0, 0.5, 1], [0.85, 1, 0.3]);

  // Interactive Mouse Tilt & Parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 150, damping: 20 });

  const handleMouseMove = (e) => {
    if (!sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const x = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const y = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    mouseX.set(x * 20);
    mouseY.set(y * 15);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Generate 32 unique star particles emitted from behind the title letters
  const starParticles = useMemo(() => {
    const particles = [];
    const colors = [
      "text-amber-300 fill-amber-300",
      "text-yellow-200 fill-yellow-200",
      "text-amber-400 fill-amber-400",
      "text-amber-100 fill-amber-100",
      "text-orange-300 fill-orange-300",
      "text-yellow-400 fill-yellow-400"
    ];
    
    // Distribution positions corresponding to the letters "NoorKids AI"
    const letterPositions = [
      { left: 12, top: 45 }, { left: 18, top: 40 }, { left: 24, top: 50 },
      { left: 30, top: 42 }, { left: 36, top: 48 }, { left: 42, top: 38 },
      { left: 48, top: 52 }, { left: 54, top: 44 }, { left: 60, top: 48 },
      { left: 66, top: 40 }, { left: 74, top: 46 }, { left: 82, top: 42 },
      { left: 88, top: 48 }
    ];

    for (let i = 0; i < 32; i++) {
      const basePos = letterPositions[i % letterPositions.length];
      const offsetX = (Math.sin(i * 99) * 8); // slight offset around letter
      const offsetY = (Math.cos(i * 77) * 12);
      
      const type = i % 4; // 0: 4-point star, 1: lucide star, 2: sparkles, 3: glowing stardust dot
      const size = 10 + (i % 5) * 4; // 10px to 26px
      const duration = 2.2 + (i % 6) * 0.4; // 2.2s to 4.2s
      const delay = (i * 0.15) % 2.5; // staggered delays
      
      // Floating animation drift parameters
      const floatX = (Math.sin(i * 1.5) * 35); // -35px to +35px
      const floatY = -40 - (i % 5) * 20; // -40px to -120px upward emit

      particles.push({
        id: i,
        left: `calc(${basePos.left}% + ${offsetX}px)`,
        top: `calc(${basePos.top}% + ${offsetY}px)`,
        size,
        type,
        colorClass: colors[i % colors.length],
        duration,
        delay,
        floatX,
        floatY,
        maxScale: 1.1 + (i % 3) * 0.35,
        rotation: (i * 45) % 360
      });
    }
    return particles;
  }, []);

  return (
    <section 
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="text-center mt-12 md:mt-24 px-4 relative max-w-7xl mx-auto overflow-visible select-none"
    >
      
      {/* 1. DECORATIVE EMITTING BACK-LIGHT AURA (GLOW BEHIND LETTERS) */}
      <motion.div 
        style={{ scale: glowScale, opacity: glowOpacity }}
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0"
      >
        {/* Core Intense Amber/Gold Halo */}
        <motion.div 
          animate={{ 
            scale: [1, 1.18, 1],
            opacity: [0.75, 1, 0.75]
          }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="w-[320px] sm:w-[550px] md:w-[750px] h-[160px] sm:h-[240px] bg-gradient-to-r from-amber-500/40 via-yellow-400/50 to-orange-500/40 rounded-full blur-[70px] sm:blur-[100px]"
        />

        {/* Secondary Outer Expanding Radiance */}
        <motion.div 
          animate={{ 
            scale: [1.1, 1.35, 1.1],
            opacity: [0.3, 0.6, 0.3]
          }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute inset-0 w-full h-full bg-gradient-to-tr from-yellow-300/30 via-amber-400/30 to-amber-600/20 rounded-full blur-[110px]"
        />
      </motion.div>


      {/* 2. EMITTING STAR PARTICLES LAYER (POSITIONS BEHIND THE LOGO TEXT) */}
      <motion.div 
        style={{ y: starParallaxY }}
        className="absolute inset-0 pointer-events-none z-0 overflow-visible"
      >
        {starParticles.map((star) => (
          <motion.div
            key={star.id}
            initial={{ opacity: 0, scale: 0.2, x: 0, y: 0, rotate: star.rotation }}
            animate={{ 
              opacity: [0, 0.9, 1, 0.8, 0],
              scale: [0.2, star.maxScale, star.maxScale * 0.8, 0.3],
              x: [0, star.floatX * 0.5, star.floatX],
              y: [0, star.floatY * 0.5, star.floatY],
              rotate: [star.rotation, star.rotation + 90, star.rotation + 180]
            }}
            transition={{
              duration: star.duration,
              repeat: Infinity,
              delay: star.delay,
              ease: "easeInOut"
            }}
            style={{
              position: "absolute",
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size
            }}
            className="flex items-center justify-center filter drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]"
          >
            {star.type === 0 && (
              <FourPointStar className={`w-full h-full ${star.colorClass}`} />
            )}
            {star.type === 1 && (
              <Star className={`w-full h-full ${star.colorClass}`} />
            )}
            {star.type === 2 && (
              <Sparkles className={`w-full h-full ${star.colorClass}`} />
            )}
            {star.type === 3 && (
              <div 
                className="w-full h-full rounded-full bg-amber-200 shadow-[0_0_15px_#f59e0b]"
                style={{ width: star.size * 0.5, height: star.size * 0.5 }}
              />
            )}
          </motion.div>
        ))}
      </motion.div>


      {/* 3. HERO CONTENT CONTAINER WITH SCROLL & MOUSE PARALLAX */}
      <motion.div 
        style={{ 
          y: titleY, 
          scale: titleScale,
          x: springX,
          rotateX: springY
        }}
        className="relative z-10 transition-transform duration-75 ease-out"
      >
        
        {/* LOGO TITLE WITH MULTI-TIERED EMITTING GLOW */}
        <div className="relative inline-block group cursor-default">
          
          {/* Backlight halo wrapper directly behind text */}
          <motion.div 
            animate={{ opacity: [0.6, 0.95, 0.6], scale: [0.98, 1.03, 0.98] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -inset-4 bg-gradient-to-r from-amber-400/30 via-yellow-300/40 to-amber-500/30 rounded-3xl blur-xl -z-10 group-hover:blur-2xl transition-all"
          />

          <h1 className="
            text-6xl sm:text-7xl md:text-8xl lg:text-9xl
            font-black
            text-transparent bg-clip-text
            bg-gradient-to-b from-palm-800 via-palm-600 to-gold-500 dark:from-amber-100 dark:via-amber-300 dark:to-amber-500
            drop-shadow-[0_0_25px_rgba(251,191,36,0.35)]
            hover:drop-shadow-[0_0_45px_rgba(245,158,11,0.6)]
            tracking-tight
            mb-6
            transition-all duration-300
          ">
            NoorKids AI
          </h1>

          {/* Micro floating stars right around title border */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute -top-3 -right-3 text-amber-300 pointer-events-none hidden sm:block"
          >
            <FourPointStar className="w-8 h-8 fill-amber-300 drop-shadow-[0_0_10px_#f59e0b]" />
          </motion.div>

          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
            className="absolute -bottom-2 -left-4 text-amber-200 pointer-events-none hidden sm:block"
          >
            <Sparkles className="w-7 h-7 fill-amber-200 drop-shadow-[0_0_10px_#fbbf24]" />
          </motion.div>
        </div>


        {/* SUBTITLE */}
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-6 text-xl md:text-2xl lg:text-3xl max-w-4xl mx-auto text-slate-600 dark:text-slate-300 font-medium leading-relaxed drop-shadow-md"
        >
          Embark on a beautiful journey of Islamic storytelling. <br className="hidden md:block" />
          <span className="text-palm-700 dark:text-amber-200/90 font-semibold drop-shadow-[0_0_12px_rgba(251,191,36,0.4)]">
            Listen, read, and chat with AI.
          </span>
        </motion.p>


        {/* CTA BUTTON */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-10 md:mt-12"
        >
          <Link
            to="/stories"
            className="
              relative
              inline-flex items-center gap-3
              bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500
              hover:from-amber-300 hover:via-amber-400 hover:to-orange-400
              text-slate-950
              text-xl
              font-black
              px-10
              py-5
              rounded-full
              transition-all duration-300
              hover:scale-105
              shadow-[0_0_30px_rgba(245,158,11,0.5)]
              hover:shadow-[0_0_55px_rgba(245,158,11,0.85)]
              group
              overflow-hidden
            "
          >
            {/* Button Shimmer Effect */}
            <span className="absolute inset-0 bg-white/20 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out pointer-events-none" />

            <Sparkles className="w-6 h-6 group-hover:rotate-45 transition-transform duration-300 text-slate-950" />
            <span>Start Your Journey</span>
          </Link>
        </motion.div>

      </motion.div>
      
    </section>
  );
}

export default Hero;