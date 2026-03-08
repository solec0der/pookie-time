'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowLeft, Dice5, Heart, Sparkles, Tag, Trash2 } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { Badge, Button, Card, Input } from '@/components/ui'
import { db } from '@/lib/firebase'
import { dateIdeasCollection } from '@/lib/firestore-collections'
import {
  Timestamp,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
} from 'firebase/firestore'
import type { DateIdea, DateIdeaCost } from '@/types'

function parseTags(input: string): string[] {
  return input
    .split(',')
    .map(t => t.trim())
    .filter(Boolean)
    .filter((t, i, arr) => arr.indexOf(t) === i)
}

const COST_LABEL: Record<DateIdeaCost, string> = {
  free: 'Free',
  cheap: 'Cheap',
  splurge: 'Splurge',
}

export default function DateJarPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  const [ideas, setIdeas] = useState<DateIdea[]>([])
  const [loadingIdeas, setLoadingIdeas] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [durationMins, setDurationMins] = useState<string>('')
  const [tagsInput, setTagsInput] = useState('')
  const [cost, setCost] = useState<DateIdeaCost | ''>('')
  const [saving, setSaving] = useState(false)

  const [pickedId, setPickedId] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    async function fetchIdeas() {
      if (!user || typeof window === 'undefined') return
      setLoadingIdeas(true)
      setError(null)
      try {
        const q = query(dateIdeasCollection(db), orderBy('createdAt', 'desc'))
        const snapshot = await getDocs(q)
        const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as DateIdea[]
        setIdeas(data)
      } catch (e) {
        console.error('Error fetching date ideas:', e)
        setError('Failed to load date ideas.')
      } finally {
        setLoadingIdeas(false)
      }
    }
    if (user) fetchIdeas()
  }, [user])

  const picked = useMemo(() => ideas.find(i => i.id === pickedId) || null, [ideas, pickedId])

  const createIdea = async () => {
    if (!title.trim()) return
    if (!user) return

    setSaving(true)
    setError(null)
    try {
      const tags = parseTags(tagsInput)
      const duration = durationMins.trim() ? Number(durationMins.trim()) : undefined
      const now = Timestamp.now()

      const payload = {
        title: title.trim(),
        durationMins: Number.isFinite(duration as number) ? duration : undefined,
        tags,
        cost: cost || undefined,
        createdAt: now,
        updatedAt: now,
      }

      const ref = await addDoc(dateIdeasCollection(db), payload)
      const newIdea: DateIdea = { id: ref.id, ...(payload as any) }
      setIdeas(prev => [newIdea, ...prev])
      setTitle('')
      setDurationMins('')
      setTagsInput('')
      setCost('')
      setPickedId(ref.id)
    } catch (e) {
      console.error('Error creating date idea:', e)
      setError('Failed to save date idea.')
    } finally {
      setSaving(false)
    }
  }

  const removeIdea = async (idea: DateIdea) => {
    const ok = window.confirm('Delete this date idea?')
    if (!ok) return
    try {
      await deleteDoc(doc(db, 'dateIdeas', idea.id))
      setIdeas(prev => prev.filter(i => i.id !== idea.id))
      setPickedId(prev => (prev === idea.id ? null : prev))
    } catch (e) {
      console.error('Error deleting date idea:', e)
      setError('Failed to delete date idea.')
    }
  }

  const pickRandom = () => {
    if (ideas.length === 0) return
    const idx = Math.floor(Math.random() * ideas.length)
    setPickedId(ideas[idx].id)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
          <Heart className="w-12 h-12 text-peach-400" fill="currentColor" />
        </motion.div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 glass border-b border-cream-200/50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-lavender-100 to-lavender-200 p-2 rounded-xl">
              <Dice5 className="w-5 h-5 text-lavender-700" />
            </div>
            <span className="font-display font-semibold text-lg text-sage-800">Date Jar</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Card variant="glass" className="bg-gradient-to-br from-peach-50/80 to-lavender-50/80">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="heading-2 mb-1">Pick a date idea</h2>
              <p className="text-sage-600 text-sm">A tiny randomizer so planning feels playful, not heavy.</p>
            </div>
            <Button onClick={pickRandom} disabled={ideas.length === 0}>
              <Dice5 className="w-4 h-4" />
              Pick one for us
            </Button>
          </div>

          {picked ? (
            <div className="mt-4 bg-white/70 rounded-3xl p-5 border border-cream-200/50">
              <p className="text-xs text-sage-500 mb-1">Picked</p>
              <p className="font-display font-bold text-xl text-sage-800">{picked.title}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {picked.cost && <Badge variant="success">{COST_LABEL[picked.cost]}</Badge>}
                {picked.durationMins && <Badge variant="default">{picked.durationMins} min</Badge>}
                {(picked.tags || []).map(t => (
                  <Badge key={`${picked.id}-${t}`} variant="default">
                    {t}
                  </Badge>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-sage-600">Hit “Pick one” whenever you want a cute suggestion.</p>
          )}
        </Card>

        <Card>
          <h3 className="heading-3 mb-4">Add an idea</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <Input
              id="idea-title"
              label="Title"
              placeholder="Hot chocolate + walk"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
            <Input
              id="idea-duration"
              label="Duration (minutes, optional)"
              type="number"
              inputMode="numeric"
              placeholder="45"
              value={durationMins}
              onChange={e => setDurationMins(e.target.value)}
            />
            <div className="md:col-span-2">
              <Input
                id="idea-tags"
                label="Tags (comma separated)"
                placeholder="cozy, outdoors, food"
                value={tagsInput}
                onChange={e => setTagsInput(e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-sage-600 mb-1.5">Cost (optional)</label>
              <div className="inline-flex items-center gap-2 bg-cream-50 rounded-2xl px-4 py-3 border border-cream-200">
                <Tag className="w-4 h-4 text-sage-500" />
                <select
                  value={cost}
                  onChange={e => setCost(e.target.value as DateIdeaCost | '')}
                  className="bg-transparent text-sm text-sage-700 focus:outline-none w-full"
                >
                  <option value="">No cost label</option>
                  <option value="free">Free</option>
                  <option value="cheap">Cheap</option>
                  <option value="splurge">Splurge</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-sage-500">{ideas.length} idea(s) in the jar</p>
            <Button onClick={createIdea} disabled={!title.trim()} isLoading={saving}>
              <Sparkles className="w-4 h-4" />
              Save idea
            </Button>
          </div>

          {error && <p className="mt-3 text-sm text-coral-600">{error}</p>}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="heading-3">All ideas</h3>
          </div>

          {loadingIdeas ? (
            <div className="flex items-center justify-center py-10">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
                <Heart className="w-8 h-8 text-peach-300" fill="currentColor" />
              </motion.div>
            </div>
          ) : ideas.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sage-600">No ideas yet.</p>
              <p className="text-sm text-sage-500 mt-1">Add a few, then let the jar surprise you.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {ideas.map(idea => (
                <div key={idea.id} className="bg-cream-50 rounded-2xl p-4 border border-cream-200/60">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sage-800 truncate">{idea.title}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {idea.cost && <Badge variant="success">{COST_LABEL[idea.cost]}</Badge>}
                        {idea.durationMins && <Badge variant="default">{idea.durationMins} min</Badge>}
                        {(idea.tags || []).map(t => (
                          <Badge key={`${idea.id}-${t}`} variant="default">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setPickedId(idea.id)}>
                        <Dice5 className="w-4 h-4" />
                        Pick
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => removeIdea(idea)}>
                        <Trash2 className="w-4 h-4 text-sage-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </main>
    </div>
  )
}






