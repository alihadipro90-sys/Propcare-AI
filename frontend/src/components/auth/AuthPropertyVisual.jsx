import { motion, useReducedMotion } from 'motion/react'
import { CheckCircle2, Wrench } from 'lucide-react'

const AMBIENT_DOTS = [
  { id: 'd1', cx: 64, cy: 48, r: 2.5, delay: 0 },
  { id: 'd2', cx: 316, cy: 62, r: 3, delay: 1.2 },
  { id: 'd3', cx: 344, cy: 178, r: 2, delay: 0.6 },
  { id: 'd4', cx: 42, cy: 196, r: 2.5, delay: 1.8 },
  { id: 'd5', cx: 292, cy: 236, r: 2, delay: 0.9 },
]

export function AuthPropertyVisual() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="relative mx-auto flex h-72 w-full max-w-[390px] items-center justify-center select-none">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-56 w-56 rounded-full bg-[#0EA5E9]/25 blur-3xl"
      />

      <motion.div
        animate={reduceMotion ? undefined : { y: [-6, 6, -6] }}
        transition={
          reduceMotion ? undefined : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
        }
        className="relative z-10 w-full"
      >
        <svg
          viewBox="0 0 380 260"
          fill="none"
          aria-hidden="true"
          className="h-auto w-full drop-shadow-[0_24px_40px_rgba(3,12,38,0.45)]"
        >
          <defs>
            <linearGradient id="towerMain" x1="120" y1="36" x2="260" y2="226" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#091A44" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="towerWing" x1="65" y1="92" x2="145" y2="226" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#172E6E" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#071333" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="towerRight" x1="235" y1="80" x2="315" y2="226" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0369A1" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#0B1E4D" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="baseGlow" x1="70" y1="226" x2="310" y2="226" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {AMBIENT_DOTS.map((dot) => (
            <motion.circle
              key={dot.id}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              fill="#7DD3FC"
              initial={{ opacity: 0.25 }}
              animate={
                reduceMotion
                  ? { opacity: 0.35 }
                  : { opacity: [0.2, 0.75, 0.2], y: [0, -6, 0] }
              }
              transition={
                reduceMotion
                  ? undefined
                  : { duration: 4.5, delay: dot.delay, repeat: Infinity, ease: 'easeInOut' }
              }
            />
          ))}

          <ellipse cx="190" cy="230" rx="120" ry="12" fill="#0284C7" fillOpacity="0.18" />
          <line x1="68" y1="224" x2="312" y2="224" stroke="url(#baseGlow)" strokeWidth="2" />

          <rect
            x="76"
            y="108"
            width="64"
            height="116"
            rx="8"
            fill="url(#towerWing)"
            stroke="#38BDF8"
            strokeOpacity="0.24"
          />
          <rect x="90" y="124" width="14" height="14" rx="3" fill="#38BDF8" fillOpacity="0.28" />
          <rect x="112" y="124" width="14" height="14" rx="3" fill="#38BDF8" fillOpacity="0.52" />
          <rect x="90" y="148" width="14" height="14" rx="3" fill="#38BDF8" fillOpacity="0.45" />
          <rect x="112" y="148" width="14" height="14" rx="3" fill="#38BDF8" fillOpacity="0.2" />
          <rect x="90" y="172" width="14" height="14" rx="3" fill="#38BDF8" fillOpacity="0.22" />
          <rect x="112" y="172" width="14" height="14" rx="3" fill="#38BDF8" fillOpacity="0.6" />

          <rect
            x="240"
            y="92"
            width="64"
            height="132"
            rx="8"
            fill="url(#towerRight)"
            stroke="#7DD3FC"
            strokeOpacity="0.28"
          />
          <rect x="254" y="110" width="14" height="14" rx="3" fill="#BAE6FD" fillOpacity="0.65" />
          <rect x="276" y="110" width="14" height="14" rx="3" fill="#BAE6FD" fillOpacity="0.28" />
          <rect x="254" y="134" width="14" height="14" rx="3" fill="#BAE6FD" fillOpacity="0.28" />
          <rect x="276" y="134" width="14" height="14" rx="3" fill="#BAE6FD" fillOpacity="0.7" />
          <rect x="254" y="158" width="14" height="14" rx="3" fill="#BAE6FD" fillOpacity="0.5" />
          <rect x="276" y="158" width="14" height="14" rx="3" fill="#BAE6FD" fillOpacity="0.24" />
          <rect x="254" y="182" width="36" height="10" rx="3" fill="#38BDF8" fillOpacity="0.22" />

          <rect
            x="134"
            y="42"
            width="112"
            height="182"
            rx="10"
            fill="url(#towerMain)"
            stroke="#7DD3FC"
            strokeOpacity="0.38"
            strokeWidth="1.2"
          />
          <rect x="158" y="28" width="64" height="14" rx="4" fill="#0EA5E9" fillOpacity="0.3" stroke="#7DD3FC" strokeOpacity="0.4" />
          <rect x="152" y="60" width="18" height="16" rx="3" fill="#7DD3FC" fillOpacity="0.72" />
          <rect x="181" y="60" width="18" height="16" rx="3" fill="#38BDF8" fillOpacity="0.32" />
          <rect x="210" y="60" width="18" height="16" rx="3" fill="#7DD3FC" fillOpacity="0.62" />

          <rect x="152" y="88" width="18" height="16" rx="3" fill="#38BDF8" fillOpacity="0.28" />
          <rect x="181" y="88" width="18" height="16" rx="3" fill="#7DD3FC" fillOpacity="0.82" />
          <rect x="210" y="88" width="18" height="16" rx="3" fill="#38BDF8" fillOpacity="0.32" />

          <rect x="152" y="116" width="18" height="16" rx="3" fill="#7DD3FC" fillOpacity="0.68" />
          <rect x="181" y="116" width="18" height="16" rx="3" fill="#38BDF8" fillOpacity="0.3" />
          <rect x="210" y="116" width="18" height="16" rx="3" fill="#BAE6FD" fillOpacity="0.85" />

          <rect x="152" y="144" width="18" height="16" rx="3" fill="#38BDF8" fillOpacity="0.32" />
          <rect x="181" y="144" width="18" height="16" rx="3" fill="#7DD3FC" fillOpacity="0.65" />
          <rect x="210" y="144" width="18" height="16" rx="3" fill="#38BDF8" fillOpacity="0.28" />

          <rect x="174" y="182" width="32" height="42" rx="4" fill="#071333" stroke="#38BDF8" strokeOpacity="0.45" />
          <line x1="190" y1="182" x2="190" y2="224" stroke="#38BDF8" strokeOpacity="0.3" />
        </svg>

        <motion.div
          animate={reduceMotion ? undefined : { y: [-4, 4, -4] }}
          transition={
            reduceMotion ? undefined : { duration: 4.8, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }
          }
          className="absolute top-6 right-1 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md shadow-lg"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <CheckCircle2 className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" />
          <span>Rent Verified</span>
        </motion.div>

        <motion.div
          animate={reduceMotion ? undefined : { y: [4, -4, 4] }}
          transition={
            reduceMotion ? undefined : { duration: 5.2, delay: 0.9, repeat: Infinity, ease: 'easeInOut' }
          }
          className="absolute bottom-6 left-1 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md shadow-lg"
        >
          <Wrench className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          <span>Maintenance Sync</span>
        </motion.div>
      </motion.div>
    </div>
  )
}
