'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LoginForm } from '@/components/auth/login-form'
import { SignupForm } from '@/components/auth/signup-form'
import { GoogleButton } from '@/components/auth/google-button'
import { useAuth } from '@/lib/auth-context'

export default function LoginPage() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated } = useAuth()
  const [showVerificationMessage, setShowVerificationMessage] = useState(false)

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      if (user.onboardingComplete) {
        router.push('/dashboard')
      } else {
        router.push('/onboarding')
      }
    }
  }, [isLoading, isAuthenticated, user, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse">טוען...</div>
      </div>
    )
  }

  if (isAuthenticated) {
    return null // Will redirect
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">WhereIsMyMusic</CardTitle>
          <CardDescription>לוח בקרה אישי לאמנים ישראליים</CardDescription>
        </CardHeader>
        <CardContent>
          {showVerificationMessage ? (
            <div className="text-center space-y-4">
              <div className="p-4 bg-green-50 text-green-700 rounded-md">
                <p className="font-medium">נשלח אימייל אימות!</p>
                <p className="text-sm mt-1">
                  בדוק את תיבת הדואר שלך ולחץ על הקישור לאימות.
                </p>
              </div>
              <button
                onClick={() => setShowVerificationMessage(false)}
                className="text-sm text-primary hover:underline"
              >
                חזרה להתחברות
              </button>
            </div>
          ) : (
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">התחברות</TabsTrigger>
                <TabsTrigger value="signup">הרשמה</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-4">
                <LoginForm />
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">או</span>
                  </div>
                </div>
                <GoogleButton />
              </TabsContent>

              <TabsContent value="signup" className="space-y-4">
                <SignupForm onSuccess={() => setShowVerificationMessage(true)} />
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">או</span>
                  </div>
                </div>
                <GoogleButton />
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
