'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { verifyEmail } from '@/lib/api'

function VerifyEmailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('קישור לא תקין')
      return
    }

    async function verify() {
      if (!token) return
      try {
        const result = await verifyEmail(token)
        setStatus('success')
        setMessage(result.message)
      } catch (err) {
        setStatus('error')
        setMessage(err instanceof Error ? err.message : 'שגיאה באימות')
      }
    }

    verify()
  }, [token])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {status === 'verifying' && 'מאמת...'}
            {status === 'success' && 'האימייל אומת!'}
            {status === 'error' && 'שגיאה באימות'}
          </CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          {status === 'verifying' && (
            <div className="animate-pulse">אנא המתן...</div>
          )}
          {status === 'success' && (
            <Button onClick={() => router.push('/login')} className="mt-4">
              המשך להתחברות
            </Button>
          )}
          {status === 'error' && (
            <Button onClick={() => router.push('/login')} variant="outline" className="mt-4">
              חזרה להתחברות
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse">טוען...</div>
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  )
}
