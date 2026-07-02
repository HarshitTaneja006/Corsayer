import { Skull, Github, Shield, Heart } from 'lucide-react'
import { FooterLinks } from '@/components/footer-links'

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/60 bg-card/40 backdrop-blur-sm">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <span className="flex size-7 items-center justify-center rounded-md bg-gradient-to-br from-primary to-accent">
                <Skull className="size-4 text-primary-foreground" />
              </span>
              <span className="font-display font-semibold text-gradient-gold">Corsayer</span>
            </div>
            <p className="text-body-sm text-muted-foreground leading-relaxed">
              Pirate streaming, liberated. Multi-server playback, debrid integration, and immortal self-hosted scrapers.
            </p>
          </div>

          <div>
            <h4 className="text-overline text-muted-foreground mb-3">Browse</h4>
            <ul className="space-y-2 text-body-sm">
              <FooterLinks section="home" label="Home" />
              <FooterLinks section="movies" label="Movies" />
              <FooterLinks section="tv" label="TV Shows" />
              <FooterLinks section="trending" label="Trending" />
            </ul>
          </div>

          <div>
            <h4 className="text-overline text-muted-foreground mb-3">Sources</h4>
            <ul className="space-y-2 text-body-sm">
              <FooterLinks settings label="VidLink.pro" />
              <FooterLinks settings label="ApiPlayer.ru" />
              <FooterLinks settings label="WFS.lol" />
              <FooterLinks settings label="Debrid Providers" />
            </ul>
          </div>

          <div>
            <h4 className="text-overline text-muted-foreground mb-3">Legal</h4>
            <ul className="space-y-2 text-body-sm">
              <li className="flex items-start gap-2 text-muted-foreground">
                <Shield className="size-3.5 mt-0.5 shrink-0 text-accent" />
                <span>Corsayer does not host any content. It aggregates publicly-available embeds and user-configured debrid endpoints.</span>
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <Github className="size-3.5" />
                <span>Open-source under MIT</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-caption text-muted-foreground">
            © {new Date().getFullYear()} Corsayer. For educational use only.
          </p>
          <p className="text-caption text-muted-foreground flex items-center gap-1.5">
            Built with <Heart className="size-3 text-destructive fill-destructive" /> by privateers
          </p>
        </div>
      </div>
    </footer>
  )
}
