'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Heart, 
  Copy, 
  Check, 
  Download, 
  ArrowLeft,
  Sparkles,
  Link2,
  QrCode
} from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { Button, Card } from '@/components/ui'
import Link from 'next/link'
import QRCode from 'qrcode'

export default function LinkPookiePage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [inviteToken, setInviteToken] = useState<string | null>(null)
  const [inviteUrl, setInviteUrl] = useState<string>('')
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('')
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const qrRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  const createInvite = async () => {
    if (!user) return

    setCreating(true)
    setError(null)

    try {
      const response = await fetch('/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.uid,
          userEmail: user.email,
          userName: user.displayName,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create invite')
      }

      setInviteToken(data.token)
      const url = `${window.location.origin}/invite/${data.token}`
      setInviteUrl(url)

      // Generate QR code
      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 300,
        margin: 2,
        color: {
          dark: '#4a5568',
          light: '#fffdfb',
        },
      })
      setQrCodeDataUrl(qrDataUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setCreating(false)
    }
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Failed to copy to clipboard')
    }
  }

  const downloadQRCode = () => {
    if (!qrCodeDataUrl) return

    const link = document.createElement('a')
    link.download = 'pookie-invite-qr.png'
    link.href = qrCodeDataUrl
    link.click()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        >
          <Heart className="w-12 h-12 text-peach-400" fill="currentColor" />
        </motion.div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-cream-200/50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sage-600 hover:text-sage-800 transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-peach-100 to-coral-100 p-2 rounded-xl">
              <Heart className="w-5 h-5 text-coral-500" fill="currentColor" />
            </div>
            <span className="font-display font-bold gradient-text">Link with Pookie</span>
          </div>
          <div className="w-20" /> {/* Spacer for centering */}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          {/* Floating hearts animation */}
          <div className="relative inline-block mb-6">
            <motion.div
              animate={{ 
                y: [0, -10, 0],
                rotate: [0, 5, -5, 0]
              }}
              transition={{ 
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="bg-gradient-to-br from-coral-100 to-peach-100 p-6 rounded-3xl shadow-soft"
            >
              <Link2 className="w-12 h-12 text-coral-500" />
            </motion.div>
            <motion.div
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute -top-2 -right-2"
            >
              <Sparkles className="w-6 h-6 text-lavender-400" />
            </motion.div>
          </div>

          <h1 className="heading-2 mb-3">
            Invite Your Love 💕
          </h1>
          <p className="text-sage-600 max-w-md mx-auto">
            Create a special link for your pookie to join. Once they sign up, 
            you&apos;ll be connected and can share your moments together.
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {!inviteToken ? (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="text-center">
                <div className="py-8">
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-peach-100 to-lavender-100 rounded-full mb-6">
                    <Heart className="w-10 h-10 text-coral-400" fill="currentColor" />
                  </div>
                  
                  <h2 className="font-display text-xl font-semibold text-sage-800 mb-2">
                    Ready to connect?
                  </h2>
                  <p className="text-sage-500 text-sm mb-6 max-w-sm mx-auto">
                    Generate a unique invite link that your special someone can use to create their account.
                  </p>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="mb-4 p-3 bg-red-50 text-red-600 rounded-xl text-sm"
                    >
                      {error}
                    </motion.div>
                  )}

                  <Button
                    onClick={createInvite}
                    disabled={creating}
                    size="lg"
                    className="w-full max-w-xs"
                  >
                    {creating ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      >
                        <Heart className="w-5 h-5" fill="currentColor" />
                      </motion.div>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        Create Love Link
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* QR Code Card */}
              <Card className="text-center overflow-hidden">
                <div className="bg-gradient-to-br from-peach-50 to-lavender-50 -m-5 mb-0 p-6 border-b border-cream-200">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2, type: "spring" }}
                    className="relative inline-block"
                  >
                    {qrCodeDataUrl ? (
                      <div className="bg-white p-4 rounded-2xl shadow-soft">
                        <img 
                          src={qrCodeDataUrl} 
                          alt="Invite QR Code" 
                          className="w-48 h-48 mx-auto"
                        />
                      </div>
                    ) : (
                      <div className="w-56 h-56 bg-cream-100 rounded-2xl flex items-center justify-center">
                        <QrCode className="w-12 h-12 text-sage-300" />
                      </div>
                    )}
                    <motion.div
                      animate={{ 
                        scale: [1, 1.3, 1],
                      }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                      className="absolute -bottom-2 -right-2 bg-white rounded-full p-2 shadow-md"
                    >
                      <Heart className="w-5 h-5 text-coral-400" fill="currentColor" />
                    </motion.div>
                  </motion.div>
                </div>

                <div className="pt-5">
                  <p className="text-sage-600 text-sm mb-4">
                    Have them scan this with their phone 📱
                  </p>
                  
                  <Button
                    variant="secondary"
                    onClick={downloadQRCode}
                    className="w-full max-w-xs"
                  >
                    <Download className="w-4 h-4" />
                    Download QR Code
                  </Button>
                </div>
              </Card>

              {/* Link Card */}
              <Card>
                <h3 className="font-semibold text-sage-800 mb-3 flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-sage-500" />
                  Or share this link
                </h3>
                
                <div className="flex gap-2">
                  <div className="flex-1 bg-cream-50 rounded-xl px-4 py-3 font-mono text-sm text-sage-600 truncate border border-cream-200">
                    {inviteUrl}
                  </div>
                  <Button
                    variant="secondary"
                    onClick={copyToClipboard}
                    className="shrink-0"
                  >
                    <AnimatePresence mode="wait">
                      {copied ? (
                        <motion.div
                          key="check"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                        >
                          <Check className="w-4 h-4 text-green-500" />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="copy"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                        >
                          <Copy className="w-4 h-4" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Button>
                </div>

                <p className="text-sage-400 text-xs mt-3">
                  This link expires in 7 days
                </p>
              </Card>

              {/* Sweet note */}
              <Card variant="glass" className="bg-gradient-to-br from-peach-50/80 to-lavender-50/80">
                <div className="text-center">
                  <p className="text-sage-700 italic">
                    &ldquo;Send this to your special someone and start your journey together&rdquo;
                  </p>
                  <div className="flex justify-center gap-1 mt-3">
                    {[...Array(5)].map((_, i) => (
                      <motion.div
                        key={i}
                        animate={{ 
                          y: [0, -5, 0],
                        }}
                        transition={{ 
                          duration: 1,
                          delay: i * 0.1,
                          repeat: Infinity,
                        }}
                      >
                        <Heart className="w-4 h-4 text-coral-300" fill="currentColor" />
                      </motion.div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Create new button */}
              <div className="text-center">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setInviteToken(null)
                    setInviteUrl('')
                    setQrCodeDataUrl('')
                  }}
                  className="text-sage-500"
                >
                  Create a new link
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}





