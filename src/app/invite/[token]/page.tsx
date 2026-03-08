'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Heart, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff,
  User,
  Sparkles,
  AlertCircle
} from 'lucide-react'
import { Button, Card } from '@/components/ui'
import { auth, googleProvider } from '@/lib/firebase'
import { 
  createUserWithEmailAndPassword, 
  signInWithPopup,
  updateProfile,
  signInWithEmailAndPassword
} from 'firebase/auth'

interface InviteData {
  valid: boolean
  creatorName?: string
  creatorEmail?: string
  error?: string
}

export default function InviteOnboardingPage() {
  const router = useRouter()
  const params = useParams()
  const token = params.token as string

  const [inviteData, setInviteData] = useState<InviteData | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [isLogin, setIsLogin] = useState(false)

  // Form state
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    async function validateInvite() {
      try {
        const response = await fetch(`/api/invite?token=${token}`)
        const data = await response.json()
        setInviteData(data)
      } catch {
        setInviteData({ valid: false, error: 'Failed to validate invite' })
      } finally {
        setLoading(false)
      }
    }

    if (token) {
      validateInvite()
    }
  }, [token])

  const claimInvite = async (userId: string, userEmail: string, userName: string, photoURL?: string) => {
    const response = await fetch('/api/invite/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        userId,
        userEmail,
        userName,
        photoURL,
      }),
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.error || 'Failed to claim invite')
    }

    return data
  }

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      let userCredential

      if (isLogin) {
        // Sign in existing user
        userCredential = await signInWithEmailAndPassword(auth, email, password)
      } else {
        // Create new user
        if (!displayName.trim()) {
          throw new Error('Please enter your name')
        }
        userCredential = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(userCredential.user, { displayName: displayName.trim() })
      }

      const user = userCredential.user

      // Claim the invite
      await claimInvite(
        user.uid, 
        user.email || email, 
        user.displayName || displayName,
        user.photoURL || undefined
      )

      // Redirect to home
      router.push('/')
    } catch (err) {
      if (err instanceof Error) {
        // Make Firebase errors more friendly
        if (err.message.includes('auth/email-already-in-use')) {
          setError('This email is already registered. Try signing in instead!')
          setIsLogin(true)
        } else if (err.message.includes('auth/weak-password')) {
          setError('Password should be at least 6 characters')
        } else if (err.message.includes('auth/invalid-email')) {
          setError('Please enter a valid email address')
        } else if (err.message.includes('auth/wrong-password') || err.message.includes('auth/invalid-credential')) {
          setError('Incorrect password. Please try again!')
        } else if (err.message.includes('auth/user-not-found')) {
          setError('No account found with this email. Try creating one!')
          setIsLogin(false)
        } else {
          setError(err.message)
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError(null)
    setSubmitting(true)

    try {
      const result = await signInWithPopup(auth, googleProvider)
      const user = result.user

      // Claim the invite
      await claimInvite(
        user.uid,
        user.email || '',
        user.displayName || 'Pookie',
        user.photoURL || undefined
      )

      // Redirect to home
      router.push('/')
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes('popup-closed')) {
          setError('Sign-in was cancelled')
        } else {
          setError(err.message)
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-peach-50 via-cream-50 to-lavender-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        >
          <Heart className="w-12 h-12 text-peach-400" fill="currentColor" />
        </motion.div>
      </div>
    )
  }

  if (!inviteData?.valid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-peach-50 via-cream-50 to-lavender-50 p-4">
        <Card className="max-w-md w-full text-center">
          <div className="py-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-50 rounded-full mb-4">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h1 className="heading-3 mb-2">Oops!</h1>
            <p className="text-sage-600 mb-6">
              {inviteData?.error || 'This invite link is invalid or has expired.'}
            </p>
            <Button onClick={() => router.push('/login')}>
              Go to Login
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-peach-50 via-cream-50 to-lavender-50">
      {/* Decorative background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ 
            y: [0, 20, 0],
            rotate: [0, 5, 0],
          }}
          transition={{ duration: 6, repeat: Infinity }}
          className="absolute top-20 left-10 w-20 h-20 bg-peach-200/30 rounded-full blur-2xl"
        />
        <motion.div
          animate={{ 
            y: [0, -20, 0],
            rotate: [0, -5, 0],
          }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute bottom-40 right-10 w-32 h-32 bg-lavender-200/30 rounded-full blur-2xl"
        />
      </div>

      <main className="relative z-10 max-w-md mx-auto px-4 py-12">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <motion.div
            animate={{ 
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 2, repeat: Infinity }}
            className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-peach-100 to-coral-100 rounded-full mb-6 shadow-soft"
          >
            <Heart className="w-10 h-10 text-coral-500" fill="currentColor" />
          </motion.div>

          <h1 className="heading-2 mb-2">Welcome, Pookie! 💕</h1>
          <p className="text-sage-600">
            <span className="font-medium text-sage-700">{inviteData.creatorName}</span> has invited you 
            to share your moments together
          </p>
        </motion.div>

        {/* Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="overflow-hidden">
            {/* Tab Header */}
            <div className="flex border-b border-cream-200 -mx-5 -mt-5 mb-5">
              <button
                onClick={() => setIsLogin(false)}
                className={`flex-1 py-3 text-sm font-medium transition-colors ${
                  !isLogin 
                    ? 'text-coral-600 border-b-2 border-coral-400 bg-coral-50/50' 
                    : 'text-sage-500 hover:text-sage-700'
                }`}
              >
                Create Account
              </button>
              <button
                onClick={() => setIsLogin(true)}
                className={`flex-1 py-3 text-sm font-medium transition-colors ${
                  isLogin 
                    ? 'text-coral-600 border-b-2 border-coral-400 bg-coral-50/50' 
                    : 'text-sage-500 hover:text-sage-700'
                }`}
              >
                Sign In
              </button>
            </div>

            {/* Google Sign In */}
            <Button
              variant="secondary"
              onClick={handleGoogleSignIn}
              disabled={submitting}
              className="w-full mb-4"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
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
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </Button>

            {/* Divider */}
            <div className="flex items-center gap-4 my-4">
              <div className="flex-1 h-px bg-cream-200" />
              <span className="text-sage-400 text-sm">or</span>
              <div className="flex-1 h-px bg-cream-200" />
            </div>

            {/* Email Form */}
            <form onSubmit={handleEmailAuth}>
              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="mb-4 p-3 bg-red-50 text-red-600 rounded-xl text-sm flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-4">
                {!isLogin && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-sm font-medium text-sage-700 mb-1">
                      Your name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-sage-400" />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="What should we call you?"
                        className="w-full pl-10 pr-4 py-3 bg-cream-50 border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-peach-300 focus:border-transparent transition-all"
                        required={!isLogin}
                      />
                    </div>
                  </motion.div>
                )}

                <div>
                  <label className="block text-sm font-medium text-sage-700 mb-1">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-sage-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="w-full pl-10 pr-4 py-3 bg-cream-50 border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-peach-300 focus:border-transparent transition-all"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-sage-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-sage-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isLogin ? 'Your password' : 'Create a password'}
                      className="w-full pl-10 pr-12 py-3 bg-cream-50 border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-peach-300 focus:border-transparent transition-all"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-sage-400 hover:text-sage-600"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full"
                  size="lg"
                >
                  {submitting ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    >
                      <Heart className="w-5 h-5" fill="currentColor" />
                    </motion.div>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      {isLogin ? 'Sign In & Connect' : 'Create Account & Connect'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </motion.div>

        {/* Footer note */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center text-sage-400 text-sm mt-6"
        >
          By joining, you&apos;ll be connected with {inviteData.creatorName} 💕
        </motion.p>
      </main>
    </div>
  )
}





