'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Loader2, Sparkles, Copy, FileText } from 'lucide-react'
import { callAIAgent } from '@/lib/aiAgent'
import { createPaymentIntent } from '@/lib/external/stripe'
import { copyToClipboard } from '@/lib/clipboard'

const AGENT_ID = '697a740ba510675ab67a006a'

interface PoemResponse {
  poem: string
  topic: string
  style: string
}

const PoemCard = ({
  poem,
  topic,
  style,
  onNewPoem
}: {
  poem: string
  topic: string
  style: string
  onNewPoem: () => void
}) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const success = await copyToClipboard(poem)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleShare = async () => {
    const shareText = `${topic}\n\n${poem}\n\n(${style})`
    await copyToClipboard(shareText)
  }

  return (
    <div className="w-full max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Card className="border-2 border-purple-200 shadow-lg bg-gradient-to-br from-purple-50 to-pink-50">
        <CardHeader className="border-b border-purple-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-purple-600 font-medium mb-1">Your Poem About:</p>
              <h3 className="text-lg font-semibold text-purple-900">{topic}</h3>
            </div>
            <Sparkles className="w-6 h-6 text-purple-500" />
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="mb-6 p-6 bg-white rounded-lg border border-purple-100 shadow-sm">
            <pre className="font-serif text-base text-gray-800 whitespace-pre-wrap leading-relaxed">
              {poem}
            </pre>
          </div>

          <div className="text-xs text-purple-600 italic mb-4 text-center">
            Style: {style}
          </div>

          <div className="flex gap-3 justify-center">
            <Button
              onClick={handleCopy}
              variant="outline"
              size="sm"
              className="border-purple-300 hover:bg-purple-50"
            >
              <Copy className="w-4 h-4 mr-2" />
              {copied ? 'Copied!' : 'Copy Poem'}
            </Button>
            <Button
              onClick={handleShare}
              variant="outline"
              size="sm"
              className="border-purple-300 hover:bg-purple-50"
            >
              <FileText className="w-4 h-4 mr-2" />
              Copy to Share
            </Button>
          </div>

          <div className="mt-6 pt-6 border-t border-purple-100">
            <Button
              onClick={onNewPoem}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
            >
              Create Another Poem
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function PoemPay() {
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [poem, setPoem] = useState<PoemResponse | null>(null)
  const [stripeLoaded, setStripeLoaded] = useState(false)
  const [stripe, setStripe] = useState<any>(null)

  useEffect(() => {
    const loadStripe = async () => {
      const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
      if (publishableKey && typeof window !== 'undefined') {
        const script = document.createElement('script')
        script.src = 'https://js.stripe.com/v3/'
        script.async = true
        script.onload = () => {
          const stripeInstance = (window as any).Stripe(publishableKey)
          setStripe(stripeInstance)
          setStripeLoaded(true)
        }
        document.body.appendChild(script)
      } else {
        setStripeLoaded(true)
      }
    }
    loadStripe()
  }, [])

  const handlePaymentAndGenerate = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic for your poem')
      return
    }

    setLoading(true)
    setError(null)

    try {
      if (stripe && process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
        const paymentResult = await createPaymentIntent()

        if (!paymentResult.success || !paymentResult.data?.client_secret) {
          setError(paymentResult.error || 'Payment setup failed')
          setLoading(false)
          return
        }

        const { error: stripeError } = await stripe.confirmPayment({
          clientSecret: paymentResult.data.client_secret,
          confirmParams: {
            return_url: window.location.href,
          },
          redirect: 'if_required',
        })

        if (stripeError) {
          setError(stripeError.message || 'Payment failed')
          setLoading(false)
          return
        }
      }

      const result = await callAIAgent(
        `Generate a fun, humorous poem about: ${topic}`,
        AGENT_ID
      )

      if (result.success && result.response.status === 'success') {
        const poemData = result.response.result as PoemResponse
        setPoem(poemData)
        setTopic('')
      } else {
        setError(result.response.message || 'Failed to generate poem')
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleNewPoem = () => {
    setPoem(null)
    setError(null)
  }

  const isTopicValid = topic.trim().length > 0 && topic.length <= 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-purple-50">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <header className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Sparkles className="w-8 h-8 text-purple-600" />
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              PoemPay
            </h1>
            <Sparkles className="w-8 h-8 text-pink-600" />
          </div>
          <p className="text-purple-700 text-lg">Fun poems, one dollar at a time</p>
        </header>

        {!poem ? (
          <div className="w-full max-w-2xl mx-auto">
            <Card className="border-2 border-purple-200 shadow-xl">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="topic" className="block text-sm font-medium text-purple-900 mb-2">
                      Enter your poem topic
                    </label>
                    <Input
                      id="topic"
                      type="text"
                      placeholder="e.g., pizza-loving dinosaurs, my cat who steals socks"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      maxLength={100}
                      className="text-base border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && isTopicValid && !loading) {
                          handlePaymentAndGenerate()
                        }
                      }}
                    />
                    <div className="flex justify-between items-center mt-2">
                      <p className="text-xs text-purple-600">
                        {isTopicValid ? 'Ready to create magic!' : 'Enter a topic to get started'}
                      </p>
                      <p className="text-xs text-purple-500">
                        {topic.length}/100
                      </p>
                    </div>
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )}

                  <Button
                    onClick={handlePaymentAndGenerate}
                    disabled={!isTopicValid || loading || !stripeLoaded}
                    className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105 active:scale-95"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Generating your poem...
                      </>
                    ) : (
                      <>
                        {stripe ? 'Pay $1 & Generate Poem' : 'Generate Poem'}
                      </>
                    )}
                  </Button>

                  {!stripe && stripeLoaded && (
                    <p className="text-xs text-center text-purple-600 italic">
                      Payment processing not configured. Generating poems in demo mode.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <PoemCard
            poem={poem.poem}
            topic={poem.topic}
            style={poem.style}
            onNewPoem={handleNewPoem}
          />
        )}
      </div>
    </div>
  )
}
