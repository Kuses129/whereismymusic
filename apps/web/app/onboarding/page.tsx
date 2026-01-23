'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/lib/auth-context'
import {
  saveArtistProfile,
  searchAcum,
  linkAcum,
  searchIfpi,
  confirmIfpi,
  getIfpiVariants,
  AcumCreator,
  ArtistProfileInput,
} from '@/lib/api'
import { Check, ChevronLeft, ChevronRight, Search, User, Music, Disc } from 'lucide-react'

type Step = 'profile' | 'acum' | 'ifpi'

export default function OnboardingPage() {
  const router = useRouter()
  const { user, isLoading: authLoading, isAuthenticated, refreshUser } = useAuth()

  const [step, setStep] = useState<Step>('profile')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Profile form
  const [profile, setProfile] = useState<ArtistProfileInput>({
    firstNameHebrew: '',
    lastNameHebrew: '',
    stageNameHebrew: '',
    firstNameEnglish: '',
    lastNameEnglish: '',
    stageNameEnglish: '',
  })

  // ACUM search
  const [acumResults, setAcumResults] = useState<AcumCreator[]>([])
  const [selectedAcumId, setSelectedAcumId] = useState<string | null>(null)
  const [acumSearching, setAcumSearching] = useState(false)

  // IFPI search
  const [ifpiVariants, setIfpiVariants] = useState<string[]>([])
  const [ifpiRecordings, setIfpiRecordings] = useState<any[]>([])
  const [ifpiSearching, setIfpiSearching] = useState(false)

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login')
    }

    if (!authLoading && user?.onboardingComplete) {
      router.push('/dashboard')
    }
  }, [authLoading, isAuthenticated, user, router])

  const handleProfileSubmit = async () => {
    if (!profile.firstNameHebrew || !profile.lastNameHebrew) {
      setError('יש למלא שם פרטי ושם משפחה בעברית')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      await saveArtistProfile(profile)

      // Auto-search ACUM
      setAcumSearching(true)
      const searchName = `${profile.firstNameHebrew} ${profile.lastNameHebrew}`
      const results = await searchAcum(searchName)
      setAcumResults(results.creators)
      setAcumSearching(false)

      setStep('acum')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בשמירת הפרופיל')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAcumSelect = async (acumId: string) => {
    setSelectedAcumId(acumId)
    setIsLoading(true)
    setError(null)

    try {
      await linkAcum(acumId)
      await proceedToIfpi()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בקישור ACUM')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSkipAcum = async () => {
    await proceedToIfpi()
  }

  const proceedToIfpi = async () => {
    setIfpiSearching(true)
    setStep('ifpi')

    try {
      // Get generated variants
      const variantsResult = await getIfpiVariants()
      setIfpiVariants(variantsResult.variants)

      // Search with first variant
      if (variantsResult.variants.length > 0) {
        const ifpiResult = await searchIfpi(variantsResult.variants[0])
        setIfpiRecordings(ifpiResult.recordings || [])
      }
    } catch (err) {
      console.error('IFPI search error:', err)
    } finally {
      setIfpiSearching(false)
    }
  }

  const handleIfpiConfirm = async () => {
    setIsLoading(true)
    setError(null)

    try {
      await confirmIfpi(ifpiVariants)
      await refreshUser()
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בסיום ההרשמה')
    } finally {
      setIsLoading(false)
    }
  }

  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse">טוען...</div>
      </main>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <main className="min-h-screen bg-background py-8 px-4">
      <div className="container mx-auto max-w-2xl">
        {/* Progress indicator */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center gap-2">
            <StepIndicator step={1} current={step === 'profile'} completed={step !== 'profile'} label="פרופיל" />
            <div className="w-8 h-0.5 bg-muted" />
            <StepIndicator step={2} current={step === 'acum'} completed={step === 'ifpi'} label="ACUM" />
            <div className="w-8 h-0.5 bg-muted" />
            <StepIndicator step={3} current={step === 'ifpi'} completed={false} label="IFPI" />
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 text-sm text-red-500 bg-red-50 rounded-md">
            {error}
          </div>
        )}

        {/* Step 1: Profile */}
        {step === 'profile' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                פרטי האמן
              </CardTitle>
              <CardDescription>
                הזן את פרטיך כפי שהם מופיעים באקו"ם ו-IFPI
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">שם פרטי בעברית *</label>
                  <Input
                    value={profile.firstNameHebrew}
                    onChange={(e) => setProfile({ ...profile, firstNameHebrew: e.target.value })}
                    placeholder="ישראל"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">שם משפחה בעברית *</label>
                  <Input
                    value={profile.lastNameHebrew}
                    onChange={(e) => setProfile({ ...profile, lastNameHebrew: e.target.value })}
                    placeholder="ישראלי"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">שם במה בעברית</label>
                <Input
                  value={profile.stageNameHebrew || ''}
                  onChange={(e) => setProfile({ ...profile, stageNameHebrew: e.target.value })}
                  placeholder="אופציונלי"
                />
              </div>

              <div className="border-t pt-4 mt-4">
                <p className="text-sm text-muted-foreground mb-4">שמות באנגלית (אופציונלי)</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">First Name</label>
                    <Input
                      value={profile.firstNameEnglish || ''}
                      onChange={(e) => setProfile({ ...profile, firstNameEnglish: e.target.value })}
                      placeholder="Israel"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Last Name</label>
                    <Input
                      value={profile.lastNameEnglish || ''}
                      onChange={(e) => setProfile({ ...profile, lastNameEnglish: e.target.value })}
                      placeholder="Israeli"
                      dir="ltr"
                    />
                  </div>
                </div>
                <div className="space-y-2 mt-4">
                  <label className="text-sm font-medium">Stage Name</label>
                  <Input
                    value={profile.stageNameEnglish || ''}
                    onChange={(e) => setProfile({ ...profile, stageNameEnglish: e.target.value })}
                    placeholder="Optional"
                    dir="ltr"
                  />
                </div>
              </div>

              <Button
                onClick={handleProfileSubmit}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? 'שומר...' : 'המשך'}
                <ChevronLeft className="h-4 w-4 ms-2" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2: ACUM */}
        {step === 'acum' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Music className="h-5 w-5" />
                קישור לאקו"ם
              </CardTitle>
              <CardDescription>
                בחר את הפרופיל שלך מתוצאות החיפוש
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {acumSearching ? (
                <div className="space-y-2">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : acumResults.length > 0 ? (
                <div className="space-y-2">
                  {acumResults.map((creator) => (
                    <button
                      key={creator.id}
                      onClick={() => handleAcumSelect(creator.id)}
                      disabled={isLoading}
                      className={`w-full p-4 border rounded-lg text-start hover:bg-accent transition-colors ${
                        selectedAcumId === creator.id ? 'border-primary bg-primary/5' : ''
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">{creator.nameHebrew}</div>
                          {creator.nameEnglish && (
                            <div className="text-sm text-muted-foreground">{creator.nameEnglish}</div>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {creator.workCount} יצירות
                        </div>
                      </div>
                      {creator.profession && (
                        <div className="text-sm text-muted-foreground mt-1">
                          {creator.profession}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  לא נמצאו תוצאות באקו"ם
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setStep('profile')}
                  disabled={isLoading}
                >
                  <ChevronRight className="h-4 w-4 me-2" />
                  חזרה
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleSkipAcum}
                  disabled={isLoading}
                  className="flex-1"
                >
                  דלג על שלב זה
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: IFPI */}
        {step === 'ifpi' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Disc className="h-5 w-5" />
                אימות הקלטות IFPI
              </CardTitle>
              <CardDescription>
                אשר שההקלטות הבאות שייכות לך
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {ifpiSearching ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (
                <>
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-sm font-medium mb-2">שמות לחיפוש:</p>
                    <div className="flex flex-wrap gap-2">
                      {ifpiVariants.map((variant, i) => (
                        <span key={i} className="px-2 py-1 bg-background rounded text-sm">
                          {variant}
                        </span>
                      ))}
                    </div>
                  </div>

                  {ifpiRecordings.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      <p className="text-sm text-muted-foreground">
                        נמצאו {ifpiRecordings.length} הקלטות:
                      </p>
                      {ifpiRecordings.slice(0, 10).map((recording, i) => (
                        <div key={i} className="p-2 border rounded text-sm">
                          <div className="font-medium">{recording.titleHebrew}</div>
                          {recording.performers?.[0] && (
                            <div className="text-muted-foreground">
                              {recording.performers[0].nameHebrew}
                            </div>
                          )}
                        </div>
                      ))}
                      {ifpiRecordings.length > 10 && (
                        <p className="text-sm text-muted-foreground text-center">
                          ועוד {ifpiRecordings.length - 10} הקלטות...
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      לא נמצאו הקלטות ב-IFPI
                    </div>
                  )}
                </>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setStep('acum')}
                  disabled={isLoading}
                >
                  <ChevronRight className="h-4 w-4 me-2" />
                  חזרה
                </Button>
                <Button
                  onClick={handleIfpiConfirm}
                  disabled={isLoading}
                  className="flex-1"
                >
                  {isLoading ? 'מסיים...' : 'סיום הרשמה'}
                  <Check className="h-4 w-4 ms-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  )
}

function StepIndicator({
  step,
  current,
  completed,
  label,
}: {
  step: number
  current: boolean
  completed: boolean
  label: string
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
          completed
            ? 'bg-primary text-primary-foreground'
            : current
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-muted-foreground'
        }`}
      >
        {completed ? <Check className="h-4 w-4" /> : step}
      </div>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}
