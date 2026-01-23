'use client'

import type { ArtistProfile } from '@whereismymusic/shared'
import { Badge } from '@/components/ui/badge'
import { User, Calendar } from 'lucide-react'

interface ProfileHeaderProps {
  profile: ArtistProfile
}

export function ProfileHeader({ profile }: ProfileHeaderProps) {
  return (
    <div className="flex items-center gap-4 mb-8">
      <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center">
        <User className="h-10 w-10 text-primary" />
      </div>
      <div>
        <h1 className="text-3xl font-bold">{profile.nameHebrew}</h1>
        {profile.nameEnglish && (
          <p className="text-lg text-muted-foreground">
            <span dir="ltr">{profile.nameEnglish}</span>
          </p>
        )}
        <div className="flex gap-2 mt-2">
          {profile.profession && (
            <Badge variant="secondary">{profile.profession}</Badge>
          )}
          {profile.joinYear && (
            <Badge variant="outline" className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              חבר מ-{profile.joinYear}
            </Badge>
          )}
        </div>
      </div>
    </div>
  )
}
