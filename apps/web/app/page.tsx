'use client'

import { useEffect, useState } from 'react'
import type { DashboardData } from '@whereismymusic/shared'
import { ProfileHeader } from '@/components/profile-header'
import { StatsCard } from '@/components/stats-card'
import { WorksTable } from '@/components/works-table'
import { RecordingsTable } from '@/components/recordings-table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { getDashboard } from '@/lib/api'
import { Music, Disc, PenTool, Piano, Wand2, Building } from 'lucide-react'

export default function Dashboard() {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<DashboardData | null>(null)

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const dashboardData = await getDashboard()
        setData(dashboardData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard')
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  if (isLoading) {
    return (
      <main className="min-h-screen bg-background">
        <div className="container mx-auto py-8 px-4">
          <div className="flex items-center gap-4 mb-8">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-5 w-32" />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </main>
    )
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-background">
        <div className="container mx-auto py-8 px-4">
          <div className="text-center text-destructive p-8 bg-destructive/10 rounded-md">
            {error || 'Failed to load dashboard'}
          </div>
        </div>
      </main>
    )
  }

  const { profile, stats, works, recordings } = data

  // Get top pools for display
  const topPools = Object.entries(stats.worksByPool)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <ProfileHeader profile={profile} />

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <StatsCard
            title="סה״כ יצירות"
            value={stats.totalWorks}
            description="ב-ACUM"
            icon={<Music className="h-4 w-4" />}
          />
          <StatsCard
            title="הקלטות"
            value={stats.totalRecordings}
            description="ב-IFPI"
            icon={<Disc className="h-4 w-4" />}
          />
          <StatsCard
            title="מחבר"
            value={stats.worksByRole.author}
            description={`מלחין: ${stats.worksByRole.composer} | מעבד: ${stats.worksByRole.arranger}`}
            icon={<PenTool className="h-4 w-4" />}
          />
          <StatsCard
            title="פולים"
            value={Object.keys(stats.worksByPool).length}
            description={topPools.map(([pool]) => pool).join(', ')}
            icon={<Building className="h-4 w-4" />}
          />
        </div>

        {/* Works by Year Chart - simplified as a row of badges */}
        {Object.keys(stats.worksByYear).length > 0 && (
          <div className="mb-8 p-4 border rounded-lg bg-card">
            <h3 className="text-sm font-medium mb-3">יצירות לפי שנה</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(stats.worksByYear)
                .sort(([a], [b]) => b.localeCompare(a))
                .map(([year, count]) => (
                  <div
                    key={year}
                    className="px-3 py-1.5 bg-primary/10 rounded-full text-sm"
                  >
                    <span className="font-medium">{year}</span>
                    <span className="text-muted-foreground mr-1">({count})</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Works and Recordings Tabs */}
        <Tabs defaultValue="works" className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md mb-6">
            <TabsTrigger value="works" className="flex items-center gap-2">
              <Music className="h-4 w-4" />
              יצירות ({stats.totalWorks})
            </TabsTrigger>
            <TabsTrigger value="recordings" className="flex items-center gap-2">
              <Disc className="h-4 w-4" />
              הקלטות ({stats.totalRecordings})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="works">
            <WorksTable works={works} />
          </TabsContent>

          <TabsContent value="recordings">
            <RecordingsTable recordings={recordings} />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
