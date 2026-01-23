import type { DashboardData } from '@whereismymusic/shared'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'

export async function getDashboard(): Promise<DashboardData> {
  const response = await fetch(`${API_BASE_URL}/dashboard`)

  if (!response.ok) {
    throw new Error(`Failed to fetch dashboard: ${response.statusText}`)
  }

  return response.json()
}
