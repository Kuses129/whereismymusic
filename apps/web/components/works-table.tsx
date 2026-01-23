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

interface WorksTableProps {
  works: Work[]
  isLoading?: boolean
}

export function WorksTable({ works, isLoading }: WorksTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (works.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        לא נמצאו יצירות
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>שם היצירה</TableHead>
          <TableHead>יוצרים</TableHead>
          <TableHead>מבצעים</TableHead>
          <TableHead>תאריך פרסום</TableHead>
          <TableHead>פול</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {works.map((work) => (
          <TableRow key={work.id}>
            <TableCell className="font-medium">
              <div>
                <div>{work.titleHebrew}</div>
                {work.titleEnglish && (
                  <div className="text-sm text-muted-foreground">
                    <span dir="ltr">{work.titleEnglish}</span>
                  </div>
                )}
              </div>
            </TableCell>
            <TableCell>
              {work.creators.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {work.creators.map((creator, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">
                      {creator.nameHebrew}
                      <span className="ms-1 text-muted-foreground">
                        ({getRoleLabel(creator.role)})
                      </span>
                    </Badge>
                  ))}
                </div>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
            <TableCell>
              {work.performers.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {work.performers.map((performer, idx) => (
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
              {work.publicationDate || work.registrationDate || '-'}
            </TableCell>
            <TableCell>
              {work.pool ? (
                <Badge variant="outline">{work.pool}</Badge>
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

function getRoleLabel(role: string): string {
  switch (role) {
    case 'author':
      return 'מחבר'
    case 'composer':
      return 'מלחין'
    case 'arranger':
      return 'מעבד'
    case 'performer':
      return 'מבצע'
    default:
      return role
  }
}
