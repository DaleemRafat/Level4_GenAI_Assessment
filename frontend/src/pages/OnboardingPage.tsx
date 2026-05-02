import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { GraduationCap, ArrowRight, ArrowLeft, Check } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { LearningStylePicker } from '@/components/features/study/LearningStylePicker'
import { usersApi } from '@/lib/api'
import { useUserStore } from '@/store/userStore'
import { getInitials } from '@/lib/utils'
import type { LearningStyle } from '@/types'

const AVATAR_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f59e0b', '#10b981', '#06b6d4', '#3b82f6',
]

const slide = {
  enter: (d: number) => ({ x: d * 48, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit:   (d: number) => ({ x: -d * 48, opacity: 0 }),
}

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { activeUser, setActiveUser } = useUserStore()

  // If already logged in, go to app
  if (activeUser) {
    navigate('/materials', { replace: true })
    return null
  }

  const [step, setStep] = useState(0)
  const dir = useRef(1)

  const [name, setName]               = useState('')
  const [avatarColor, setAvatarColor] = useState('#6366f1')
  const [style, setStyle]             = useState<LearningStyle>('simple')

  const canNext = name.trim().length >= 2

  const next = () => { dir.current = 1;  setStep(s => s + 1) }
  const back = () => { dir.current = -1; setStep(s => s - 1) }

  const createMutation = useMutation({
    mutationFn: () => usersApi.create(name.trim(), style, avatarColor),
    onSuccess: (user) => {
      setActiveUser(user)
      toast.success(`Welcome, ${user.name}! Let's get started 🚀`)
      navigate('/materials', { replace: true })
    },
    onError: (err: Error) => toast.error(err.message ?? "Couldn't set up your profile. Try once more?"),
  })

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6"
      style={{ background: 'var(--bg)' }}
    >
      {/* Subtle background glow */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(79,70,229,0.10) 0%, transparent 70%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg relative z-10"
      >
        {/* Brand */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
            style={{
              background: 'linear-gradient(135deg, var(--primary) 0%, #818cf8 100%)',
              boxShadow: '0 8px 28px rgba(79,70,229,0.40)',
            }}
          >
            <GraduationCap size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Study Buddy
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Learn it once. Own it forever.
          </p>
        </div>

        {/* Step dots */}
        <div className="flex justify-center items-center gap-2 mb-6">
          {['Profile', 'Learning Style'].map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              {i > 0 && (
                <div
                  className="w-8 h-px transition-all duration-500"
                  style={{ background: i <= step ? 'var(--primary)' : 'var(--border)' }}
                />
              )}
              <div className="flex items-center gap-1.5">
                <div
                  className="flex items-center justify-center rounded-full text-xs font-bold transition-all duration-300"
                  style={{
                    width: 24, height: 24,
                    background: i < step ? 'var(--primary)' : i === step ? 'var(--primary)' : 'var(--bg-elevated)',
                    color: i <= step ? '#fff' : 'var(--text-muted)',
                    border: i === step ? '2px solid var(--primary)' : '2px solid var(--border)',
                  }}
                >
                  {i < step ? <Check size={12} strokeWidth={3} /> : i + 1}
                </div>
                <span
                  className="text-xs font-medium hidden sm:block"
                  style={{ color: i === step ? 'var(--primary)' : 'var(--text-muted)' }}
                >
                  {label}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Card */}
        <div
          className="overflow-hidden"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 20,
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          <AnimatePresence mode="wait" custom={dir.current}>
            {/* ─── Step 0: Name + Color ─── */}
            {step === 0 && (
              <motion.div
                key="step0"
                custom={dir.current}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="p-8"
              >
                <p
                  className="text-xs font-bold uppercase tracking-widest mb-1"
                  style={{ color: 'var(--primary)' }}
                >
                  Step 1: Profile
                </p>
                <h2
                  className="text-xl font-bold mb-1"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Create your profile
                </h2>
                <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                  Your name and colour make your experience personal.
                </p>

                <Input
                  label="Your name"
                  placeholder="e.g. Alex Johnson"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && canNext && next()}
                  autoFocus
                />

                <p className="text-sm font-medium mt-5 mb-3" style={{ color: 'var(--text-secondary)' }}>
                  Pick your colour
                </p>
                <div className="flex gap-3 flex-wrap">
                  {AVATAR_COLORS.map(c => (
                    <button
                      key={c}
                      onClick={() => setAvatarColor(c)}
                      className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200"
                      style={{
                        background: c,
                        boxShadow: avatarColor === c
                          ? `0 0 0 3px white, 0 0 0 5px ${c}`
                          : 'none',
                        transform: avatarColor === c ? 'scale(1.18)' : 'scale(1)',
                      }}
                    >
                      {avatarColor === c && (
                        <Check size={14} className="text-white" strokeWidth={3} />
                      )}
                    </button>
                  ))}
                </div>

                {/* Live preview */}
                <AnimatePresence>
                  {name.trim().length >= 2 && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-5 flex items-center gap-3 p-3 rounded-xl"
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                        style={{ background: avatarColor }}
                      >
                        {getInitials(name)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {name.trim()}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Your Study Buddy profile
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-6 flex justify-end">
                  <Button
                    variant="primary"
                    onClick={next}
                    disabled={!canNext}
                    iconRight={<ArrowRight size={15} />}
                  >
                    Continue
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ─── Step 1: Learning Style ─── */}
            {step === 1 && (
              <motion.div
                key="step1"
                custom={dir.current}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="p-8"
              >
                <p
                  className="text-xs font-bold uppercase tracking-widest mb-1"
                  style={{ color: 'var(--primary)' }}
                >
                  Step 2: Learning Style
                </p>
                <h2
                  className="text-xl font-bold mb-1"
                  style={{ color: 'var(--text-primary)' }}
                >
                  How do you learn best?
                </h2>
                <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                  We'll tune explanations to your style. You can switch this anytime.
                </p>

                <LearningStylePicker value={style} onChange={setStyle} />

                <div className="mt-6 flex justify-between">
                  <Button
                    variant="secondary"
                    onClick={back}
                    icon={<ArrowLeft size={15} />}
                  >
                    Back
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => createMutation.mutate()}
                    loading={createMutation.isPending}
                    iconRight={<Check size={15} />}
                  >
                    Start Learning
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="text-center text-xs mt-5" style={{ color: 'var(--text-muted)' }}>
          Built with care by Daleem Rafat. Your data stays on your machine.
        </p>
      </motion.div>
    </div>
  )
}
