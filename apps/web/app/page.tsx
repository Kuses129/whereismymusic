'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'

export default function Home() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated } = useAuth()

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      router.push('/login')
    } else if (!user?.onboardingComplete) {
      router.push('/onboarding')
    } else {
      router.push('/dashboard')
    }
  }, [isLoading, isAuthenticated, user, router])

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-pulse text-lg">טוען...</div>
    </main>
  )
}
