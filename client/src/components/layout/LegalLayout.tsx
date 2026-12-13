'use client';

import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1] as const;

type Section = {
  id: string;
  title: string;
  content: React.ReactNode;
};

type Props = {
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: Section[];
};

export function LegalLayout({ title, subtitle, lastUpdated, sections }: Props) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background text-foreground">
        {/* Header simple */}
        <header className="border-b border-border">
          <div className="container mx-auto flex h-16 max-w-screen-2xl items-center justify-between px-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[15px] font-bold tracking-[0.08em]"
            >
              BENELYO
              <span className="h-2 w-2 rounded-[3px] border border-accent bg-accent/25" />
            </Link>
            <Link
              href="/"
              className="text-[13px] text-muted hover:text-foreground"
            >
              ← Retour à l&apos;accueil
            </Link>
          </div>
        </header>

        <main className="container mx-auto max-w-screen-2xl px-6 py-16 lg:py-20">
          <div className="grid gap-14 lg:grid-cols-[220px_1fr]">
            {/* Sommaire sticky */}
            <aside className="hidden lg:block">
              <nav className="sticky top-24 space-y-1">
                <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-2">
                  Sommaire
                </p>
                {sections.map((s, i) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="block rounded-lg px-2 py-1.5 text-[13px] text-muted transition-colors hover:bg-surface-1 hover:text-foreground"
                  >
                    <span className="mr-2 font-mono text-[10px] text-muted-2">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {s.title}
                  </a>
                ))}
              </nav>
            </aside>

            {/* Contenu */}
            <motion.article
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="max-w-[720px]"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                Document légal · Version en vigueur
              </p>
              <h1 className="mt-3 text-[42px] font-semibold leading-[1.05] tracking-[-0.035em] md:text-[52px]">
                {title}
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">
                {subtitle}
              </p>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-2">
                Dernière mise à jour · {lastUpdated}
              </p>

              <div className="mt-12 space-y-12">
                {sections.map((s, i) => (
                  <section key={s.id} id={s.id} className="scroll-mt-24">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[11px] text-accent">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <h2 className="text-[22px] font-semibold tracking-[-0.02em]">
                        {s.title}
                      </h2>
                    </div>
                    <div className="mt-4 space-y-3 text-[14px] leading-[1.75] text-muted [&_a]:text-accent [&_a:hover]:underline [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
                      {s.content}
                    </div>
                  </section>
                ))}
              </div>

              <div className="mt-16 border-t border-border pt-8">
                <p className="text-[13px] text-muted-2">
                  Une question sur ce document ?{' '}
                  <a
                    href="mailto:benelyo.sa@gmail.com"
                    className="text-accent hover:underline"
                  >
                    benelyo.sa@gmail.com
                  </a>
                </p>
              </div>
            </motion.article>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}