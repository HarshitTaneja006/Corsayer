'use client'

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useUIStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Server, KeyRound, Shield, Sliders, History, Bookmark, Plus, Trash2, CheckCircle2, XCircle, Loader2, ExternalLink, AlertTriangle, Play, ChevronDown, Database, AlertTriangle as Alert } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { DEBRID_PROVIDERS, SCRAPER_TYPES, EMBED_SOURCES } from '@/lib/sources'
import { revealChildren } from '@/lib/motion'

type Tab = 'sources' | 'debrid' | 'scrapers' | 'preferences' | 'data'

const TABS: { key: Tab; label: string; icon: any }[] = [
  { key: 'sources', label: 'Sources', icon: Server },
  { key: 'debrid', label: 'Debrid', icon: KeyRound },
  { key: 'scrapers', label: 'Scrapers', icon: Shield },
  { key: 'preferences', label: 'Preferences', icon: Sliders },
  { key: 'data', label: 'Data', icon: Database },
]
const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function SettingsSheet() {
  const open = useUIStore(s => s.settingsOpen)
  const setOpen = useUIStore(s => s.setSettingsOpen)
  const tab = useUIStore(s => s.settingsTab)
  const setTab = useUIStore(s => s.setSettingsTab)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && contentRef.current) revealChildren(contentRef.current, { y: 12, staggerMs: 50 })
  }, [open, tab])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full sm:max-w-2xl p-0 flex flex-col glass-strong border border-border/60 rounded-l-3xl">
        <SheetHeader className="px-6 py-4 border-b border-border/60 shrink-0">
          <SheetTitle className="flex items-center gap-2">
            <Sliders className="size-5 text-primary" />
            Settings &amp; Configuration
          </SheetTitle>
        </SheetHeader>

        {/* Tab strip */}
        <div className="flex items-center gap-1 px-3 py-2 border-b border-border/60 overflow-x-auto scrollbar-hide shrink-0">
          {TABS.map(t => (
            <Button
              key={t.key}
              variant="ghost"
              size="sm"
              className={cn(
                `rounded-full px-3 h-8 text-body-sm gap-1.5 shrink-0 ${focusRing}`,
                tab === t.key ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
              onClick={() => setTab(t.key)}
            >
              <t.icon className="size-4" />
              {t.label}
            </Button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          <div ref={contentRef} className="p-6">
            {tab === 'sources' && <SourcesTab />}
            {tab === 'debrid' && <DebridTab />}
            {tab === 'scrapers' && <ScrapersTab />}
            {tab === 'preferences' && <PreferencesTab />}
            {tab === 'data' && <DataTab />}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

// ============= Sources Tab =============

function SourcesTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['sources'],
    queryFn: async () => {
      const res = await fetch('/api/sources')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  if (isLoading) return <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-20 rounded-xl shimmer" />)}</div>

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-h4 font-semibold mb-1">Embed Sources</h3>
        <p className="text-body-sm text-muted-foreground mb-4">
          Public streaming embeds. Toggle them on/off based on what works for you.
        </p>
        <div className="space-y-2">
          {data?.defaults?.map((s: any) => (
            <SourceRow key={s.key} source={s} />
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-h4 font-semibold mb-1">Custom Sources</h3>
        <p className="text-body-sm text-muted-foreground mb-4">
          Add your own embed endpoints. Use <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{'{tmdb_id}'}</code>, <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{'{imdb_id}'}</code>, <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{'{season}'}</code>, <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{'{episode}'}</code> as placeholders.
        </p>
        <CustomSourceForm />
        {data?.custom?.length > 0 && (
          <div className="space-y-2 mt-3">
            {data.custom.map((c: any) => (
              <CustomSourceRow key={c.id} source={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function SourceRow({ source }: { source: any }) {
  const qc = useQueryClient()
  const [enabled, setEnabled] = useState(source.userOverride?.enabled ?? source.defaultEnabled)
  const [expanded, setExpanded] = useState(false)
  // Effective sandbox mode: user override ?? source default ?? none
  const [sandboxMode, setSandboxMode] = useState<'full' | 'minimal' | 'none'>(
    (source.userOverride?.sandboxMode as 'full' | 'minimal' | 'none') ??
    source.sandboxMode ??
    source.defaultSandboxMode ??
    'none'
  )

  const saveSource = useMutation({
    mutationFn: async (patch: any) => {
      const res = await fetch('/api/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceKey: source.key,
          name: source.name,
          urlTemplate: source.userOverride?.urlTemplate || EMBED_SOURCES.find(s => s.key === source.key)!.buildUrl({ mediaType: 'movie', tmdbId: 1 }),
          enabled: patch.enabled ?? enabled,
          sandboxMode: patch.sandboxMode ?? sandboxMode,
          supportsMovie: source.supportsMovie,
          supportsTv: source.supportsTv,
        }),
      })
      if (!res.ok) throw new Error()
    },
    onSuccess: (_data, vars) => {
      if (vars.enabled !== undefined) {
        setEnabled(vars.enabled)
        toast.success(`${source.name} ${vars.enabled ? 'enabled' : 'disabled'}`)
      }
      if (vars.sandboxMode !== undefined) {
        setSandboxMode(vars.sandboxMode)
        toast.success(`${source.name} sandbox: ${vars.sandboxMode}`)
      }
      qc.invalidateQueries({ queryKey: ['sources'] })
    },
    onError: () => toast.error('Failed to update'),
  })

  const sandboxLabel = {
    full: 'Full (most secure)',
    minimal: 'Minimal (scripts only)',
    none: 'None (most compatible)',
  }[sandboxMode]

  const sandboxColor = {
    full: 'text-emerald-500',
    minimal: 'text-amber-500',
    none: 'text-muted-foreground',
  }[sandboxMode]

  return (
    <div className="p-4 rounded-xl border border-border/60 bg-card/60">
      <div className="flex items-center justify-between gap-3">
        <button
          className={`flex-1 min-w-0 text-left ${focusRing}`}
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex items-center gap-2 mb-1">
            <Server className="size-4 text-muted-foreground" />
            <span className="font-medium">{source.name}</span>
            {source.qualities?.map((q: string) => (
              <Badge key={q} variant="secondary" className="text-[10px] py-0 h-4">{q}</Badge>
            ))}
            <ChevronDown className={cn('size-3.5 text-muted-foreground transition-transform ml-auto', expanded && 'rotate-180')} />
          </div>
          <p className="text-xs text-muted-foreground line-clamp-1">{source.description}</p>
        </button>
        <Switch
          checked={enabled}
          onCheckedChange={(v) => saveSource.mutate({ enabled: v })}
          disabled={saveSource.isPending}
          className={focusRing}
        />
      </div>
      {expanded && (
        <div className="mt-4 pt-4 border-t border-border/40 space-y-3 animate-fade-in-up">
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-xs flex items-center gap-1.5">
                <Shield className="size-3" />
                Sandbox Mode
              </Label>
              <span className={cn('text-[10px] font-medium', sandboxColor)}>{sandboxLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['full', 'minimal', 'none'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => saveSource.mutate({ sandboxMode: mode })}
                  className={cn(
                    `px-2 py-1.5 rounded-lg text-xs font-medium transition-all border ${focusRing}`,
                    sandboxMode === mode
                      ? 'bg-primary/10 border-primary/40 text-primary'
                      : 'bg-background border-border text-muted-foreground hover:text-foreground hover:border-primary/30'
                  )}
                >
                  {mode === 'full' ? 'Full' : mode === 'minimal' ? 'Minimal' : 'None'}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground/70 mt-2 leading-relaxed">
              {sandboxMode === 'full' && 'Most secure. Some providers (VidLink, VidSrc) detect sandbox and block playback.'}
              {sandboxMode === 'minimal' && 'Scripts + presentation only. Works with most providers.'}
              {sandboxMode === 'none' && 'No sandbox. Maximum compatibility for embed providers that require it.'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function CustomSourceForm() {
  const qc = useQueryClient()
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceKey: 'custom',
          name,
          urlTemplate: url,
          enabled: true,
          supportsMovie: true,
          supportsTv: true,
        }),
      })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      setName('')
      setUrl('')
      toast.success('Custom source added')
      qc.invalidateQueries({ queryKey: ['sources'] })
    },
    onError: () => toast.error('Failed to add'),
  })

  return (
    <div className="p-4 rounded-xl border border-border/60 bg-card/60 space-y-3">
      <div>
        <Label className="text-xs">Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="My Custom Source" className={`mt-1 ${focusRing}`} />
      </div>
      <div>
        <Label className="text-xs">URL Template</Label>
        <Input
          value={url}
          onChange={e => setUrl(e.target.value)}
          placeholder="https://example.com/embed/{type}/{tmdb_id}"
          className={`mt-1 font-mono text-xs ${focusRing}`}
        />
      </div>
      <Button size="sm" className={`rounded-full ${focusRing}`} disabled={!name || !url || create.isPending} onClick={() => create.mutate()}>
        <Plus className="size-4 mr-1" />
        Add Source
      </Button>
    </div>
  )
}

function CustomSourceRow({ source }: { source: any }) {
  const qc = useQueryClient()
  const del = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/sources/${source.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      toast.success('Removed')
      qc.invalidateQueries({ queryKey: ['sources'] })
    },
  })
  return (
    <div className="p-3 rounded-xl border border-border/60 bg-card/60 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-medium text-body-sm truncate">{source.name}</p>
        <p className="text-xs text-muted-foreground truncate font-mono">{source.urlTemplate}</p>
      </div>
      <Button variant="ghost" size="icon" className={`size-8 rounded-full hover:bg-destructive/10 hover:text-destructive ${focusRing}`} onClick={() => del.mutate()}>
        <Trash2 className="size-4" />
      </Button>
    </div>
  )
}

// ============= Debrid Tab =============

function DebridTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['debrid'],
    queryFn: async () => {
      const res = await fetch('/api/debrid')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  if (isLoading) return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 rounded-xl shimmer" />)}</div>

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-h4 font-semibold mb-1">Debrid Providers</h3>
        <p className="text-body-sm text-muted-foreground mb-4">
          Cloud storage services provide high-speed HTTP streaming from your personal storage. Add your API key to stream your media library.
        </p>
      </div>

      {data?.configs?.length > 0 && (
        <div className="space-y-2">
          {data.configs.map((c: any) => (
            <DebridConfigRow key={c.id} config={c} />
          ))}
        </div>
      )}

      <div>
        <h4 className="text-body font-semibold mb-3">Add a provider</h4>
        <div className="space-y-2">
          {data?.providers?.map((p: any) => (
            <DebridProviderRow key={p.key} provider={p} />
          ))}
        </div>
      </div>

      <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
        <div className="flex gap-3">
          <AlertTriangle className="size-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-body-sm">
            <p className="font-medium text-amber-600 dark:text-amber-400 mb-1">Security note</p>
            <p className="text-muted-foreground">
              API keys are encrypted (AES-256-GCM) before storage and never sent to the client.
              They are decrypted only server-side at call time.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function DebridConfigRow({ config }: { config: any }) {
  const qc = useQueryClient()
  const [testing, setTesting] = useState(false)

  const del = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/debrid/${config.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      toast.success('Removed')
      qc.invalidateQueries({ queryKey: ['debrid'] })
    },
  })

  const toggle = useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await fetch(`/api/debrid/${config.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['debrid'] }),
  })

  const test = async () => {
    setTesting(true)
    try {
      const res = await fetch(`/api/debrid/${config.id}?action=test`, { method: 'POST' })
      const data = await res.json()
      if (data.valid) {
        toast.success(`Key is valid. Expires ${data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : 'N/A'}`)
      } else {
        toast.error(`Key is invalid${data.error ? ': ' + data.error : ''}`)
      }
      qc.invalidateQueries({ queryKey: ['debrid'] })
    } catch {
      toast.error('Test failed')
    } finally {
      setTesting(false)
    }
  }

  const statusIcon = {
    valid: <CheckCircle2 className="size-4 text-emerald-500" />,
    invalid: <XCircle className="size-4 text-destructive" />,
    unknown: <div className="size-4 rounded-full border-2 border-muted-foreground/40" />,
  }[config.lastStatus]

  return (
    <div className="p-4 rounded-xl border border-border/60 bg-card/60">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" />
          <span className="font-medium">{config.providerInfo?.name ?? config.provider}</span>
          {statusIcon}
        </div>
        <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" className={`h-8 rounded-full ${focusRing}`} onClick={test} disabled={testing}>
        {testing ? <Loader2 className="size-3 animate-spin" /> : 'Test'}
      </Button>
          <Switch
            checked={config.enabled}
            onCheckedChange={(v) => toggle.mutate(v)}
            disabled={toggle.isPending}
            className={focusRing}
          />
          <Button size="icon" variant="ghost" className={`size-8 rounded-full hover:bg-destructive/10 hover:text-destructive ${focusRing}`} onClick={() => del.mutate()}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="font-mono">{config.maskedKey}</span>
        {config.lastChecked && (
          <span>checked {new Date(config.lastChecked).toLocaleDateString()}</span>
        )}
      </div>
      {config.label && <p className="text-xs text-muted-foreground mt-1">{config.label}</p>}
    </div>
  )
}

function DebridProviderRow({ provider }: { provider: any }) {
  const [adding, setAdding] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [label, setLabel] = useState('')
  const qc = useQueryClient()

  const add = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/debrid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: provider.key, apiKey, label }),
      })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      toast.success(`${provider.name} added`)
      setApiKey('')
      setLabel('')
      setAdding(false)
      qc.invalidateQueries({ queryKey: ['debrid'] })
    },
    onError: () => toast.error('Failed to add'),
  })

  return (
    <div className="p-4 rounded-xl border border-border/60 bg-card/60">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="size-2 rounded-full" style={{ background: provider.color }} />
            <span className="font-medium">{provider.name}</span>
          </div>
          <p className="text-xs text-muted-foreground mb-2">{provider.description}</p>
          <a
            href={provider.signupUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1 text-xs text-primary hover:underline ${focusRing}`}
          >
            Sign up <ExternalLink className="size-3" />
          </a>
        </div>
        {!adding ? (
          <Button size="sm" variant="outline" className={`rounded-full ${focusRing}`} onClick={() => setAdding(true)}>
            <Plus className="size-4 mr-1" />
            Add
          </Button>
        ) : null}
      </div>
      {adding && (
        <div className="mt-3 space-y-2">
          <div>
            <Label className="text-xs">API Key</Label>
            <Input
              type="password"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="Paste your API key"
              className={`mt-1 font-mono text-xs ${focusRing}`}
            />
          </div>
          <div>
            <Label className="text-xs">Label (optional)</Label>
            <Input value={label} onChange={e => setLabel(e.target.value)} placeholder="My account" className={`mt-1 ${focusRing}`} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" className={`rounded-full ${focusRing}`} disabled={!apiKey || add.isPending} onClick={() => add.mutate()}>
              {add.isPending ? <Loader2 className="size-3 animate-spin" /> : 'Save'}
            </Button>
            <Button size="sm" variant="ghost" className={`rounded-full ${focusRing}`} onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============= Scrapers Tab =============

function ScrapersTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['scrapers'],
    queryFn: async () => {
      const res = await fetch('/api/scraper')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  if (isLoading) return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 rounded-xl shimmer" />)}</div>

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-h4 font-semibold mb-1">Scraper Endpoints</h3>
        <p className="text-body-sm text-muted-foreground mb-4">
          Self-hosted indexing services. These run on your own server and help organize your media library by connecting to your existing indexers.
        </p>
      </div>

      {/* Scraper type cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {data?.types?.map((t: any) => (
          <div key={t.key} className="p-4 rounded-xl border border-border/60 bg-card/60">
            <div className="flex items-center gap-2 mb-1">
              <Shield className="size-4 text-accent" />
              <span className="font-medium">{t.name}</span>
            </div>
            <p className="text-xs text-muted-foreground mb-2">{t.description}</p>
            {t.repo && (
              <a href={t.repo} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 text-xs text-primary hover:underline ${focusRing}`}>
                Source <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        ))}
      </div>

      {/* User endpoints */}
      {data?.endpoints?.length > 0 && (
        <div>
          <h4 className="text-body font-semibold mb-3">Your Endpoints</h4>
          <div className="space-y-2">
            {data.endpoints.map((e: any) => <ScraperRow key={e.id} endpoint={e} />)}
          </div>
        </div>
      )}

      <ScraperForm />
    </div>
  )
}

function ScraperRow({ endpoint }: { endpoint: any }) {
  const qc = useQueryClient()
  const del = useMutation({
    mutationFn: async () => {
      await fetch(`/api/scraper/${endpoint.id}`, { method: 'DELETE' })
    },
    onSuccess: () => {
      toast.success('Removed')
      qc.invalidateQueries({ queryKey: ['scrapers'] })
    },
  })
  const toggle = useMutation({
    mutationFn: async (enabled: boolean) => {
      await fetch(`/api/scraper/${endpoint.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scrapers'] }),
  })
  return (
    <div className="p-3 rounded-xl border border-border/60 bg-card/60 flex items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-0.5">
          <Shield className="size-4 text-accent" />
          <span className="font-medium text-body-sm">{endpoint.name}</span>
          <Badge variant="outline" className="text-[10px] py-0 h-4">{endpoint.type}</Badge>
        </div>
        <p className="text-xs text-muted-foreground truncate font-mono">{endpoint.baseUrl}</p>
      </div>
      <Switch checked={endpoint.enabled} onCheckedChange={v => toggle.mutate(v)} className={focusRing} />
      <Button size="icon" variant="ghost" className={`size-8 rounded-full hover:bg-destructive/10 hover:text-destructive ${focusRing}`} onClick={() => del.mutate()}>
        <Trash2 className="size-4" />
      </Button>
    </div>
  )
}

function ScraperForm() {
  const qc = useQueryClient()
  const [name, setName] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [type, setType] = useState('jackett')
  const [apiKey, setApiKey] = useState('')

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/scraper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, baseUrl, type, apiKey }),
      })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      setName(''); setBaseUrl(''); setApiKey('')
      toast.success('Scraper endpoint added')
      qc.invalidateQueries({ queryKey: ['scrapers'] })
    },
    onError: () => toast.error('Failed to add'),
  })

  return (
    <div className="p-4 rounded-xl border border-border/60 bg-card/60 space-y-3">
      <h4 className="font-medium flex items-center gap-2">
        <Plus className="size-4 text-primary" /> Add Endpoint
      </h4>
      <div>
        <Label className="text-xs">Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="My Jackett" className={`mt-1 ${focusRing}`} />
      </div>
      <div>
        <Label className="text-xs">Base URL</Label>
        <Input value={baseUrl} onChange={e => setBaseUrl(e.target.value)} placeholder="http://localhost:9117" className={`mt-1 font-mono text-xs ${focusRing}`} />
      </div>
      <div>
        <Label className="text-xs">Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className={`mt-1 ${focusRing}`}><SelectValue /></SelectTrigger>
          <SelectContent>
            {SCRAPER_TYPES.map(t => <SelectItem key={t.key} value={t.key}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-xs">API Key (if required)</Label>
        <Input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="For Jackett/Prowlarr" className={`mt-1 font-mono text-xs ${focusRing}`} />
      </div>
      <Button size="sm" className={`rounded-full ${focusRing}`} disabled={!name || !baseUrl || create.isPending} onClick={() => create.mutate()}>
        <Plus className="size-4 mr-1" />
        Add Endpoint
      </Button>
    </div>
  )
}

// ============= Preferences Tab =============

function PreferencesTab() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })
  const settings = data?.settings

  const update = useMutation({
    mutationFn: async (patch: any) => {
      const res = await fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  })

  if (isLoading || !settings) return <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 rounded-xl shimmer" />)}</div>

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-h4 font-semibold mb-4">Playback</h3>
        <div className="space-y-3">
          <PrefRow label="Auto-play next episode" desc="Automatically play the next episode when one ends.">
            <Switch checked={settings.autoNext} onCheckedChange={v => update.mutate({ autoNext: v })} className={focusRing} />
          </PrefRow>
          <PrefRow label="Skip intros" desc="Skip detected intro sequences when available.">
            <Switch checked={settings.skipIntro} onCheckedChange={v => update.mutate({ skipIntro: v })} className={focusRing} />
          </PrefRow>
          <PrefRow label="Default quality" desc="Preferred video quality for sources that support it.">
            <Select value={settings.defaultQuality} onValueChange={v => update.mutate({ defaultQuality: v })}>
              <SelectTrigger className={`w-32 ${focusRing}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto</SelectItem>
                <SelectItem value="360">360p</SelectItem>
                <SelectItem value="480">480p</SelectItem>
                <SelectItem value="720">720p</SelectItem>
                <SelectItem value="1080">1080p</SelectItem>
                <SelectItem value="4k">4K</SelectItem>
              </SelectContent>
            </Select>
          </PrefRow>
          <PrefRow label="Volume" desc={`Default volume: ${settings.volume}%`}>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.volume}
              onChange={e => update.mutate({ volume: parseInt(e.target.value) })}
              className={`w-32 accent-primary ${focusRing}`}
            />
          </PrefRow>
          <PrefRow label="Playback speed" desc={`${settings.playbackSpeed}× speed`}>
            <Select value={String(settings.playbackSpeed)} onValueChange={v => update.mutate({ playbackSpeed: parseFloat(v) })}>
              <SelectTrigger className={`w-32 ${focusRing}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0.5">0.5×</SelectItem>
                <SelectItem value="0.75">0.75×</SelectItem>
                <SelectItem value="1">1×</SelectItem>
                <SelectItem value="1.25">1.25×</SelectItem>
                <SelectItem value="1.5">1.5×</SelectItem>
                <SelectItem value="2">2×</SelectItem>
              </SelectContent>
            </Select>
          </PrefRow>
        </div>
      </div>

      <div>
        <h3 className="text-h4 font-semibold mb-4">Appearance</h3>
        <div className="space-y-3">
          <PrefRow label="Theme" desc="Default color scheme.">
            <Select value={settings.theme} onValueChange={v => update.mutate({ theme: v })}>
              <SelectTrigger className={`w-32 ${focusRing}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </PrefRow>
          <PrefRow label="Region" desc="TMDB content region for availability.">
            <Select value={settings.region} onValueChange={v => update.mutate({ region: v })}>
              <SelectTrigger className={`w-32 ${focusRing}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="US">United States</SelectItem>
                <SelectItem value="IN">India</SelectItem>
                <SelectItem value="GB">United Kingdom</SelectItem>
                <SelectItem value="CA">Canada</SelectItem>
                <SelectItem value="AU">Australia</SelectItem>
                <SelectItem value="DE">Germany</SelectItem>
                <SelectItem value="JP">Japan</SelectItem>
                <SelectItem value="KR">South Korea</SelectItem>
              </SelectContent>
            </Select>
          </PrefRow>
        </div>
      </div>

      <div>
        <h3 className="text-h4 font-semibold mb-4">Profile</h3>
        <PrefRow label="Profile name" desc="Display name for your local profile.">
          <ProfileNameInput initial={data?.user?.name} />
        </PrefRow>
      </div>
    </div>
  )
}

function PrefRow({ label, desc, children }: { label: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 p-3 rounded-xl border border-border/60 bg-card/40">
      <div className="min-w-0">
        <p className="font-medium text-body-sm">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function ProfileNameInput({ initial }: { initial?: string }) {
  const [name, setName] = useState(initial ?? 'Viewer')
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: async () => {
      await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })
    },
    onSuccess: () => {
      toast.success('Profile name updated')
      qc.invalidateQueries({ queryKey: ['settings'] })
    },
  })
  return (
    <div className="flex gap-2">
      <Input value={name} onChange={e => setName(e.target.value)} className={`w-32 ${focusRing}`} />
      <Button size="sm" className={`rounded-full ${focusRing}`} disabled={save.isPending} onClick={() => save.mutate()}>Save</Button>
    </div>
  )
}

// ============= History Tab =============

function HistoryTab() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['history'],
    queryFn: async () => {
      const res = await fetch('/api/history')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const clearAll = useMutation({
    mutationFn: async () => { await fetch('/api/history', { method: 'DELETE' }) },
    onSuccess: () => {
      toast.success('History cleared')
      qc.invalidateQueries({ queryKey: ['history'] })
    },
  })

  if (isLoading) return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 rounded-xl shimmer" />)}</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-h4 font-semibold">Continue Watching</h3>
        {data?.items?.length > 0 && (
        <Button size="sm" variant="outline" className={`rounded-full ${focusRing}`} onClick={() => clearAll.mutate()}>
            <Trash2 className="size-4 mr-1" /> Clear
          </Button>
        )}
      </div>
      {data?.items?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
            <History className="size-8 text-muted-foreground/60" />
          </div>
          <p className="font-medium text-body mb-1">No watch history yet</p>
          <p className="text-body-sm text-muted-foreground max-w-xs">
            Start watching a movie or TV show and it&apos;ll show up here so you can pick up where you left off.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {data?.items?.map((h: any) => <HistoryRow key={h.id} item={h} />)}
        </div>
      )}
    </div>
  )
}

function HistoryRow({ item }: { item: any }) {
  const openPlayer = useUIStore(s => s.openPlayer)
  const qc = useQueryClient()
  const progress = item.duration > 0 ? (item.position / item.duration) * 100 : 0

  // Fetch title metadata for richer display
  const { data: title } = useQuery<any>({
    queryKey: ['title', item.mediaType, item.tmdbId],
    queryFn: async () => {
      const res = await fetch(`/api/title/${item.mediaType}/${item.tmdbId}`)
      if (!res.ok) return null
      return res.json()
    },
    staleTime: 10 * 60_000,
  })

  const titleName = title?.title || `TMDB #${item.tmdbId}`
  const poster = title?.posterPath

  const removeItem = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await fetch(`/api/history?id=${item.id}`, { method: 'DELETE' })
      toast.success('Removed from history')
      qc.invalidateQueries({ queryKey: ['history'] })
      qc.invalidateQueries({ queryKey: ['home'] })
    } catch {
      toast.error('Failed to remove')
    }
  }

  const markWatched = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mediaType: item.mediaType,
          tmdbId: item.tmdbId,
          season: item.season,
          episode: item.episode,
          position: item.duration || 1,
          duration: item.duration || 1,
          finished: true,
        }),
      })
      toast.success('Marked as watched')
      qc.invalidateQueries({ queryKey: ['history'] })
      qc.invalidateQueries({ queryKey: ['home'] })
    } catch {
      toast.error('Failed to update')
    }
  }

  return (
    <div
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openPlayer({ type: item.mediaType, id: item.tmdbId, season: item.season ?? undefined, episode: item.episode ?? undefined })
        }
      }}
      onClick={() => openPlayer({ type: item.mediaType, id: item.tmdbId, season: item.season ?? undefined, episode: item.episode ?? undefined })}
      className={`group w-full p-3 rounded-xl border border-border/60 bg-card/60 hover:border-primary/40 hover:bg-card transition-all text-left flex items-center gap-3 cursor-pointer ${focusRing}`}
    >
      {poster ? (
        <div className="w-10 h-14 rounded-md overflow-hidden bg-muted shrink-0">
          <img src={poster} alt={titleName} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="w-10 h-14 rounded-md bg-muted flex items-center justify-center shrink-0">
          <History className="size-4 text-muted-foreground/60" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-body-sm truncate">{titleName}</p>
        <div className="flex items-center gap-2 mt-0.5">
          {item.mediaType === 'tv' && (
            <Badge variant="secondary" className="text-[10px] py-0 h-4">S{item.season} E{item.episode}</Badge>
          )}
          <p className="text-xs text-muted-foreground">{new Date(item.watchedAt).toLocaleDateString()}</p>
        </div>
        {item.duration > 0 ? (
          <div className="mt-1.5 h-1 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-accent transition-all" style={{ width: `${Math.min(100, progress)}%` }} />
          </div>
        ) : (
          <p className="text-[10px] text-muted-foreground mt-1">Just started</p>
        )}
      </div>
      {/* Action buttons - appear on hover */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        {!item.finished && (
            <button
            onClick={markWatched}
            className={`size-8 rounded-full hover:bg-primary/10 flex items-center justify-center text-muted-foreground hover:text-primary ${focusRing}`}
            aria-label="Mark as watched"
            title="Mark as watched"
          >
            <CheckCircle2 className="size-4" />
          </button>
        )}
        <button
          onClick={removeItem}
          className={`size-8 rounded-full hover:bg-destructive/10 flex items-center justify-center text-muted-foreground hover:text-destructive ${focusRing}`}
          aria-label="Remove from history"
          title="Remove from history"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <Play className="size-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
    </div>
  )
}

// ============= Watchlist Tab =============

function WatchlistTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['watchlist'],
    queryFn: async () => {
      const res = await fetch('/api/watchlist')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  if (isLoading) return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 rounded-xl shimmer" />)}</div>

  return (
    <div>
      <h3 className="text-h4 font-semibold mb-4">My Watchlist</h3>
      {data?.items?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
            <Bookmark className="size-8 text-muted-foreground/60" />
          </div>
          <p className="font-medium text-body mb-1">Your watchlist is empty</p>
          <p className="text-body-sm text-muted-foreground max-w-xs">
            Hover over any poster and click the <Plus className="size-3 inline text-primary" /> button to save it here for later.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {data?.items?.map((item: any) => (
            <WatchlistItem key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

function WatchlistItem({ item }: { item: any }) {
  const openTitleDetail = useUIStore(s => s.openTitleDetail)

  const { data: title } = useQuery<any>({
    queryKey: ['title', item.mediaType, item.tmdbId],
    queryFn: async () => {
      const res = await fetch(`/api/title/${item.mediaType}/${item.tmdbId}`)
      if (!res.ok) return null
      return res.json()
    },
    staleTime: 10 * 60_000,
  })

  const titleName = title?.title || `TMDB #${item.tmdbId}`
  const poster = title?.posterPath

  return (
    <button
      onClick={() => openTitleDetail(item.mediaType, item.tmdbId)}
      className={`group p-3 rounded-xl border border-border/60 bg-card/60 hover:border-primary/40 hover:bg-card transition-all text-left flex items-center gap-3 ${focusRing}`}
    >
      {poster ? (
        <div className="w-10 h-14 rounded-md overflow-hidden bg-muted shrink-0">
          <img src={poster} alt={titleName} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="w-10 h-14 rounded-md bg-muted flex items-center justify-center shrink-0">
          <Bookmark className="size-4 text-muted-foreground/60" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-body-sm truncate">{titleName}</p>
        <Badge variant="outline" className="text-[10px] py-0 h-4 mt-1">
          {item.mediaType === 'tv' ? 'TV' : 'Movie'}
        </Badge>
        <p className="text-[10px] text-muted-foreground mt-1">Added {new Date(item.addedAt).toLocaleDateString()}</p>
      </div>
    </button>
  )
}

// ============= Data Tab =============

function DataTab() {
  const qc = useQueryClient()
  const [localStorageData, setLocalStorageData] = useState<Record<string, string>>({})

  // Fetch localStorage on mount
  useState(() => {
    const data: Record<string, string> = {}
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key) {
        const value = localStorage.getItem(key) ?? ''
        data[key] = value.length > 100 ? value.slice(0, 100) + '...' : value
      }
    }
    setLocalStorageData(data)
  })

  const refreshData = () => {
    const data: Record<string, string> = {}
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key) {
        const value = localStorage.getItem(key) ?? ''
        data[key] = value.length > 100 ? value.slice(0, 100) + '...' : value
      }
    }
    setLocalStorageData(data)
  }

  const clearLocalStorage = () => {
    localStorage.clear()
    toast.success('Local storage cleared')
    refreshData()
    qc.invalidateQueries()
  }

  const clearWatchlist = async () => {
    const res = await fetch('/api/watchlist')
    const data = await res.json()
    for (const item of data.items || []) {
      await fetch(`/api/watchlist?mediaType=${item.mediaType}&tmdbId=${item.tmdbId}`, { method: 'DELETE' })
    }
    toast.success('Watchlist cleared')
    qc.invalidateQueries({ queryKey: ['watchlist'] })
    qc.invalidateQueries({ queryKey: ['home'] })
  }

  const clearHistory = async () => {
    await fetch('/api/history', { method: 'DELETE' })
    toast.success('History cleared')
    qc.invalidateQueries({ queryKey: ['history'] })
    qc.invalidateQueries({ queryKey: ['home'] })
  }

  const clearAllData = async () => {
    await clearWatchlist()
    await clearHistory()
    localStorage.clear()
    toast.success('All data cleared')
    refreshData()
    qc.invalidateQueries()
  }

  const storageKeys = Object.keys(localStorageData)
  const storageSize = JSON.stringify(localStorageData).length

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-h4 font-semibold mb-1">Local Data</h3>
        <p className="text-body-sm text-muted-foreground mb-4">
          Manage your local storage, watch history, and watchlist data.
        </p>
      </div>

      {/* Storage overview */}
      <div className="p-4 rounded-xl border border-border/60 bg-card/60">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Database className="size-4 text-primary" />
            <span className="font-medium text-body-sm">Browser Storage</span>
          </div>
          <Badge variant="secondary" className="rounded-full">{storageKeys.length} keys {storageSize} bytes</Badge>
        </div>
        {storageKeys.length > 0 ? (
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {storageKeys.map(key => (
              <div key={key} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/30">
                <span className="text-xs font-mono text-muted-foreground truncate">{key}</span>
                <span className="text-xs text-muted-foreground/70 truncate max-w-[200px]">{localStorageData[key]}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">No local storage data</p>
        )}
      </div>

      {/* Clear options */}
      <div className="space-y-2">
        <h4 className="text-body font-semibold mb-2">Clear Data</h4>

        <button
          onClick={clearWatchlist}
          className={`w-full flex items-center justify-between p-3 rounded-xl border border-border/60 bg-card/60 hover:bg-card text-left ${focusRing}`}
        >
          <div className="flex items-center gap-2">
            <Bookmark className="size-4 text-primary" />
            <span className="text-body-sm font-medium">Clear Watchlist</span>
          </div>
          <Trash2 className="size-4 text-muted-foreground" />
        </button>

        <button
          onClick={clearHistory}
          className={`w-full flex items-center justify-between p-3 rounded-xl border border-border/60 bg-card/60 hover:bg-card text-left ${focusRing}`}
        >
          <div className="flex items-center gap-2">
            <History className="size-4 text-accent" />
            <span className="text-body-sm font-medium">Clear Watch History</span>
          </div>
          <Trash2 className="size-4 text-muted-foreground" />
        </button>

        <button
          onClick={clearLocalStorage}
          className={`w-full flex items-center justify-between p-3 rounded-xl border border-border/60 bg-card/60 hover:bg-card text-left ${focusRing}`}
        >
          <div className="flex items-center gap-2">
            <Database className="size-4 text-muted-foreground" />
            <span className="text-body-sm font-medium">Clear Browser Storage</span>
          </div>
          <Trash2 className="size-4 text-muted-foreground" />
        </button>
      </div>

      {/* Nuclear option */}
      <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/5">
        <div className="flex items-start gap-3">
          <Alert className="size-5 text-destructive shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium text-destructive mb-1">Clear All Data</p>
            <p className="text-xs text-muted-foreground mb-3">
              Removes all watchlist items, watch history, browser storage, and cached data. This cannot be undone.
            </p>
            <Button
              size="sm"
              variant="destructive"
              className={`rounded-full ${focusRing}`}
              onClick={clearAllData}
            >
              <Trash2 className="size-3.5 mr-1" />
              Clear Everything
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
