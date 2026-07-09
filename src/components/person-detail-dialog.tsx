'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useUIStore } from '@/lib/store'
import { useQuery } from '@tanstack/react-query'
import Image from 'next/image'
import { X, MapPin, Calendar, Globe, Film, Award, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PosterCard } from '@/components/poster-card'
import { useEffect, useRef } from 'react'
import { revealChildren } from '@/lib/motion'

interface PersonDetail {
  id: number
  name: string
  profilePath: string | null
  birthday: string | null
  deathday: string | null
  placeOfBirth: string | null
  biography: string
  knownForDepartment: string
  homepage: string | null
  imdbId: string | null
  filmography: any[]
  crewCredits: any[]
  images: string[]
}

export function PersonDetailDialog() {
  const personDetail = useUIStore(s => s.personDetail)
  const closePersonDetail = useUIStore(s => s.closePersonDetail)
  const openTitleDetail = useUIStore(s => s.openTitleDetail)

  const { data, isLoading, error } = useQuery<PersonDetail>({
    queryKey: ['person', personDetail?.id],
    queryFn: async () => {
      const res = await fetch(`/api/person/${personDetail!.id}`)
      if (!res.ok) throw new Error('Failed to load')
      return res.json()
    },
    enabled: !!personDetail,
    staleTime: 10 * 60_000,
  })

  const handleOpenChange = (open: boolean) => {
    if (!open) closePersonDetail()
  }

  const age = data?.birthday
    ? calcAge(data.birthday, data.deathday)
    : null
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (data && bodyRef.current) revealChildren(bodyRef.current, { y: 12, staggerMs: 50 })
  }, [data])

  return (
    <Dialog open={!!personDetail} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-5xl w-[95vw] h-[90vh] p-0 gap-0 overflow-hidden glass-strong border border-border/60 rounded-3xl">
        <DialogTitle className="sr-only">
          {data?.name ?? 'Person details'}
        </DialogTitle>
        {/* Close button — fixed position relative to dialog */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-4 right-4 z-30 rounded-full bg-black/50 backdrop-blur-md hover:bg-black/80 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={closePersonDetail}
        >
          <X className="size-5" />
        </Button>
        <div className="h-full overflow-y-auto overflow-x-hidden">
          {isLoading && <PersonSkeleton />}
          {error && (
            <div className="p-12 text-center">
              <p className="text-muted-foreground">Failed to load person details.</p>
            </div>
          )}
          {data && (
            <div className="relative">
              {/* Hero header with profile + info */}
              <div className="relative bg-gradient-to-br from-card via-card to-accent/10 p-6 sm:p-8 border-b border-border/60">
                <div className="flex flex-col sm:flex-row gap-6">
                  {/* Profile photo */}
                  <div className="w-32 h-48 sm:w-40 sm:h-60 rounded-xl overflow-hidden bg-muted shrink-0 mx-auto sm:mx-0 shadow-2xl border-2 border-card">
                    {data.profilePath ? (
                      <Image
                        src={data.profilePath}
                        alt={data.name}
                        width={160}
                        height={240}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-4xl font-bold">
                        {data.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <h1 className="font-display text-h1 font-semibold tracking-tight mb-2">{data.name}</h1>
                    {data.knownForDepartment && (
                      <Badge className="bg-primary/90 text-primary-foreground border-0 mb-4">
                        <Award className="size-3 mr-1" />
                        {data.knownForDepartment}
                      </Badge>
                    )}
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 mb-4 text-body-sm text-muted-foreground">
                      {data.birthday && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="size-3.5" />
                          <span>
                            {new Date(data.birthday).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                            {age !== null && <span className="text-muted-foreground/70"> age {age} yrs</span>}
                            {data.deathday && <span className="text-muted-foreground/70"> to {new Date(data.deathday).getFullYear()}</span>}
                          </span>
                        </div>
                      )}
                      {data.placeOfBirth && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="size-3.5" />
                          <span className="truncate max-w-[200px]">{data.placeOfBirth}</span>
                        </div>
                      )}
                    </div>
                    {/* External links */}
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      {data.imdbId && (
                        <Button variant="outline" size="sm" asChild className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          <a href={`https://www.imdb.com/name/${data.imdbId}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="size-3.5 mr-1" /> IMDB
                          </a>
                        </Button>
                      )}
                      {data.homepage && (
                        <Button variant="outline" size="sm" asChild className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          <a href={data.homepage} target="_blank" rel="noopener noreferrer">
                            <Globe className="size-3.5 mr-1" /> Website
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Body */}
              <div ref={bodyRef} className="p-6 sm:p-8 space-y-8">
                {/* Biography */}
                {data.biography && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-3">Biography</h3>
                    <p className="text-body text-muted-foreground leading-relaxed whitespace-pre-line line-clamp-[12]">
                      {data.biography}
                    </p>
                  </div>
                )}

                {/* Known For — filmography grid */}
                {data.filmography.length > 0 && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-4 flex items-center gap-2">
                      <Film className="size-5 text-primary" />
                      Known For
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                      {data.filmography.slice(0, 12).map((item: any) => (
                        <PosterCard
                          key={`${item.type}-${item.id}`}
                          id={item.id}
                          type={item.type}
                          title={item.title}
                          posterPath={item.posterPath}
                          year={item.year}
                          rating={item.rating}
                          size="sm"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Full filmography table */}
                {data.filmography.length > 0 && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-4">Filmography</h3>
                    <div className="space-y-1 max-h-[400px] overflow-y-auto pr-2">
                      {data.filmography.map((item: any, i: number) => (
                        <button
                          key={`${item.type}-${item.id}-${i}`}
                          onClick={() => openTitleDetail(item.type, item.id)}
                          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-muted/60 transition-colors text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="w-10 h-14 rounded-md overflow-hidden bg-muted shrink-0">
                            {item.posterPath ? (
                              <Image
                                src={item.posterPath}
                                alt={item.title}
                                width={40}
                                height={56}
                                className="w-full h-full object-cover"
                                unoptimized
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-muted-foreground">
                                {item.type === 'movie' ? 'M' : 'TV'}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-body-sm truncate group-hover:text-primary transition-colors">{item.title}</p>
                            <p className="text-xs text-muted-foreground truncate">
                            {item.year || 'n/a'} {item.character && `as ${item.character}`}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-[10px] py-0 h-4 shrink-0">
                            {item.type === 'movie' ? 'Movie' : 'TV'}
                          </Badge>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Crew credits */}
                {data.crewCredits.length > 0 && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-4">Behind the Camera</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {data.crewCredits.map((item: any, i: number) => (
                        <button
                          key={`${item.type}-${item.id}-${i}`}
                          onClick={() => openTitleDetail(item.type, item.id)}
                          className="p-3 rounded-xl border border-border/60 bg-card/60 hover:border-primary/40 hover:bg-card transition-all text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <p className="font-medium text-body-sm truncate group-hover:text-primary transition-colors">{item.title}</p>
                          <p className="text-xs text-muted-foreground">{item.year || 'n/a'} {item.job}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function calcAge(birthday: string, deathday: string | null): number | null {
  const birth = new Date(birthday)
  const end = deathday ? new Date(deathday) : new Date()
  if (isNaN(birth.getTime())) return null
  let age = end.getFullYear() - birth.getFullYear()
  const m = end.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && end.getDate() < birth.getDate())) age--
  return age >= 0 && age < 130 ? age : null
}

function PersonSkeleton() {
  return (
    <div className="p-8 space-y-6">
      <div className="flex gap-6">
        <div className="w-40 h-60 rounded-xl shimmer shrink-0" />
        <div className="flex-1 space-y-3">
          <div className="h-10 w-2/3 rounded shimmer" />
          <div className="h-6 w-32 rounded shimmer" />
          <div className="h-4 w-48 rounded shimmer" />
          <div className="h-4 w-40 rounded shimmer" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-6 w-24 rounded shimmer" />
        <div className="h-4 w-full rounded shimmer" />
        <div className="h-4 w-full rounded shimmer" />
        <div className="h-4 w-3/4 rounded shimmer" />
      </div>
    </div>
  )
}
