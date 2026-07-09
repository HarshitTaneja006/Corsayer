'use client'

import Image from 'next/image'
import { Users } from 'lucide-react'
import { useUIStore } from '@/lib/store'

export interface PeopleItem {
  id: number
  name: string
  profilePath: string | null
  knownFor: { id: number; title: string; type: 'movie' | 'tv'; posterPath: string | null }[]
  knownForDepartment?: string
}

interface PeopleRowProps {
  items: PeopleItem[]
  loading?: boolean
}

export function PeopleRow({ items, loading }: PeopleRowProps) {
  const openPersonDetail = useUIStore(s => s.openPersonDetail)

  if (!loading && items.length === 0) return null

  return (
    <section className="relative py-4">
      <div className="flex items-center gap-2 mb-3 px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
        <Users className="size-5 text-accent" />
        <h2 className="font-display text-h3 font-semibold tracking-tight">Trending People</h2>
      </div>
      <div className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto pb-2">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="shrink-0 w-32 sm:w-36">
                <div className="aspect-square rounded-full shimmer mb-2" />
                <div className="h-3 w-3/4 rounded shimmer mx-auto" />
                <div className="h-2 w-1/2 rounded shimmer mx-auto mt-1" />
              </div>
            ))
          : items.map(p => (
              <button
                key={p.id}
                onClick={() => openPersonDetail(p.id)}
                className="group shrink-0 w-32 sm:w-36 text-center cursor-pointer"
              >
                <div className="relative aspect-square rounded-full overflow-hidden bg-muted mb-2 ring-2 ring-transparent group-hover:ring-primary/40 group-hover:scale-105 transition-all">
                  {p.profilePath ? (
                    <Image
                      src={p.profilePath}
                      alt={p.name}
                      fill
                      sizes="144px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-2xl font-bold">
                      {p.name.charAt(0)}
                    </div>
                  )}
                </div>
                <p className="font-medium text-body-sm truncate group-hover:text-primary transition-colors">{p.name}</p>
                {p.knownForDepartment && (
                  <p className="text-[10px] text-muted-foreground truncate">{p.knownForDepartment}</p>
                )}
                {p.knownFor.length > 0 && (
                  <p className="text-[9px] text-muted-foreground/70 mt-0.5 line-clamp-1">
                    {p.knownFor.map(k => k.title).join(', ')}
                  </p>
                )}
              </button>
            ))}
      </div>
    </section>
  )
}
