import type { DashboardData } from '@whereismymusic/shared'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'

async function fetchWithCredentials(url: string, options: RequestInit = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.message || `Request failed: ${response.statusText}`)
  }

  return response.json()
}

// Dashboard API
export async function getDashboard(): Promise<DashboardData> {
  return fetchWithCredentials(`${API_BASE_URL}/dashboard`)
}

// Auth API
export interface RegisterInput {
  email: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface User {
  id: string
  email: string
  emailVerified: boolean
  onboardingComplete: boolean
  profile?: {
    firstNameHebrew: string
    lastNameHebrew: string
    stageNameHebrew?: string
    acumId?: string
    ifpiNameVariants: string[]
  }
}

export async function register(input: RegisterInput): Promise<{ message: string }> {
  return fetchWithCredentials(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function login(input: LoginInput): Promise<{ user: User }> {
  return fetchWithCredentials(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function logout(): Promise<void> {
  await fetchWithCredentials(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
  })
}

export async function getMe(): Promise<User> {
  return fetchWithCredentials(`${API_BASE_URL}/auth/me`)
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  return fetchWithCredentials(`${API_BASE_URL}/auth/verify-email`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  })
}

export async function resendVerification(email: string): Promise<{ message: string }> {
  return fetchWithCredentials(`${API_BASE_URL}/auth/resend-verification`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export function getGoogleAuthUrl(): string {
  return `${API_BASE_URL}/auth/google`
}

// Onboarding API
export interface ArtistProfileInput {
  firstNameHebrew: string
  lastNameHebrew: string
  stageNameHebrew?: string
  firstNameEnglish?: string
  lastNameEnglish?: string
  stageNameEnglish?: string
}

export interface AcumCreator {
  id: string
  nameHebrew: string
  nameEnglish: string
  workCount: number
  profession?: string
}

export async function saveArtistProfile(input: ArtistProfileInput) {
  return fetchWithCredentials(`${API_BASE_URL}/onboarding/profile`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function getOnboardingStatus() {
  return fetchWithCredentials(`${API_BASE_URL}/onboarding/status`)
}

export async function searchAcum(name: string): Promise<{ creators: AcumCreator[]; query: string }> {
  return fetchWithCredentials(`${API_BASE_URL}/onboarding/search-acum`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

export async function linkAcum(acumId: string) {
  return fetchWithCredentials(`${API_BASE_URL}/onboarding/link-acum`, {
    method: 'POST',
    body: JSON.stringify({ acumId }),
  })
}

export async function searchIfpi(artist: string) {
  return fetchWithCredentials(`${API_BASE_URL}/onboarding/search-ifpi`, {
    method: 'POST',
    body: JSON.stringify({ artist }),
  })
}

export async function confirmIfpi(nameVariants: string[]): Promise<{ message: string }> {
  return fetchWithCredentials(`${API_BASE_URL}/onboarding/confirm-ifpi`, {
    method: 'POST',
    body: JSON.stringify({ nameVariants }),
  })
}

export async function getIfpiVariants(): Promise<{ variants: string[] }> {
  return fetchWithCredentials(`${API_BASE_URL}/onboarding/ifpi-variants`)
}
