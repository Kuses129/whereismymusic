'use client'

import type { Work } from '@whereismymusic/shared'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

interface RecordingsTableProps {
  recordings: Work[]
  isLoading?: boolean
}

export function RecordingsTable({ recordings, isLoading }: RecordingsTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (recordings.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        לא נמצאו הקלטות
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>שם ההקלטה</TableHead>
          <TableHead>מבצעים</TableHead>
          <TableHead>אלבום</TableHead>
          <TableHead>מיוצג ע"י</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {recordings.map((recording) => (
          <TableRow key={recording.id}>
            <TableCell className="font-medium">
              <div>
                <div>{recording.titleHebrew}</div>
                {recording.titleEnglish && recording.titleEnglish !== recording.titleHebrew && (
                  <div className="text-sm text-muted-foreground">
                    <span dir="ltr">{recording.titleEnglish}</span>
                  </div>
                )}
              </div>
            </TableCell>
            <TableCell>
              {recording.performers.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {recording.performers.map((performer, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {performer.nameHebrew}
                    </Badge>
                  ))}
                </div>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
            <TableCell>
              {recording.albums && recording.albums.length > 0
                ? recording.albums.join(', ')
                : '-'}
            </TableCell>
            <TableCell>
              {recording.pool ? (
                <Badge variant="outline">{recording.pool}</Badge>
              ) : (
                '-'
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
