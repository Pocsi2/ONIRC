"use client";

import { ArrowUpRight, Eye, LockKeyhole, PenLine } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ElectricTrail } from "@/components/landing/electric-trail";
import { PageTransition } from "@/components/motion/page-transition";
import { ViewTransitionLink } from "@/components/view-transition-link";
import { reducedTransition, transitions } from "@/lib/motion/tokens";

const acts = {
  write: "landing-write",
  roam: "landing-roam",
} as const;

function ActMarker({ number, label }: { number: string; label: string }) {
  return (
    <div className="mb-7 flex items-center gap-4 text-[0.62rem] uppercase tracking-[0.34em] text-text-muted sm:mb-10">
      <span aria-hidden="true">{number}</span>
      <span className="h-px w-9 bg-[var(--calendar-line)]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

function RouteLink({
  href,
  label,
  description,
  icon: Icon,
}: {
  href: string;
  label: string;
  description: string;
  icon: typeof LockKeyhole;
}) {
  return (
    <ViewTransitionLink
      href={href}
      data-memory-target
      aria-label={label}
      className="group flex min-h-16 items-center justify-between gap-4 border-y border-[var(--border-quiet)] px-1 py-3 text-text-primary transition-colors duration-[var(--motion-standard)] hover:bg-[color-mix(in_srgb,var(--surface-frost)_38%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--surface-frost)_48%,transparent)] sm:min-h-24 sm:px-5"
    >
      <span className="flex min-w-0 items-center gap-4">
        <Icon className="h-4 w-4 shrink-0 stroke-[0.9] text-text-muted transition-colors duration-[var(--motion-standard)] group-hover:text-memory-accessible" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block truncate font-display text-[1.35rem] font-light tracking-[-0.025em] sm:text-2xl">{label}</span>
          <span className="mt-1 block text-[0.68rem] font-light tracking-[0.08em] text-text-muted">{description}</span>
        </span>
      </span>
      <ArrowUpRight className="h-5 w-5 shrink-0 stroke-[0.9] transition-transform duration-[var(--motion-standard)] group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
    </ViewTransitionLink>
  );
}

export function HomeExperience() {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const heroY = useTransform(scrollYProgress, [0, 0.16], [0, reducedMotion ? 0 : -32]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.13], [1, reducedMotion ? 1 : 0.34]);
  const archiveRotation = useTransform(scrollYProgress, [0.32, 0.75], [0, reducedMotion ? 0 : 24]);

  const revealProps = reducedMotion
    ? { initial: { opacity: 1 }, whileInView: { opacity: 1 }, transition: reducedTransition }
    : { initial: { opacity: 0, y: 20 }, whileInView: { opacity: 1, y: 0 }, transition: transitions.expressive };

  return (
    <PageTransition className="relative -mt-5 sm:-mt-8">
      <ElectricTrail className="z-0" />
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-navigation h-px origin-left bg-memory-electric/60"
        style={{ scaleX: reducedMotion ? 1 : scrollYProgress }}
      />

      <article aria-label="Onirc, archivo de sueños" className="relative z-ambient">
        <section aria-labelledby="landing-origin" className="relative flex min-h-[calc(100svh-5rem)] flex-col justify-center py-12 sm:py-20">
          <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative z-surface max-w-[78rem]">
            <p className="mb-6 text-[0.62rem] font-medium uppercase tracking-[0.38em] text-text-muted opacity-60 sm:mb-9">
              Archivo personal de sueños
            </p>
            <h1 id="landing-origin" className="max-w-5xl font-display text-balance text-[clamp(3.6rem,13vw,12rem)] font-light leading-[0.8] tracking-[-0.065em] text-text-primary">
              Tus sueños
              <span className="block pl-[8vw] text-text-primary/72">para siempre.</span>
            </h1>
            <p className="mt-7 max-w-md text-base font-light leading-7 tracking-[0.015em] text-text-secondary sm:mt-10 sm:text-lg sm:leading-8">
              Escribe y comparte los tuyos.
            </p>

            <div className="mt-7 grid max-w-2xl sm:mt-10 sm:grid-cols-2 sm:gap-5">
              <RouteLink href="/calendar" label="Entrar a mi calendario privado" description="Escribir y consultar" icon={LockKeyhole} />
              <RouteLink href="/explorar" label="Explorar el archivo público" description="Recorrer sueños publicados" icon={Eye} />
            </div>
          </motion.div>

          <div aria-hidden="true" className="pointer-events-none absolute right-[3%] top-[18%] h-[clamp(10rem,26vw,25rem)] w-[clamp(10rem,26vw,25rem)] rounded-full border border-[var(--calendar-line)] opacity-60" />
          <div aria-hidden="true" className="pointer-events-none absolute right-[10%] top-[27%] h-px w-[22vw] max-w-80 bg-memory-electric/55" />
        </section>

        <section id={acts.write} aria-labelledby="landing-write-title" className="relative grid min-h-[76svh] scroll-mt-24 items-center gap-12 border-t border-[var(--border-quiet)] py-24 lg:grid-cols-[0.85fr_1.15fr] lg:py-32">
          <motion.div {...revealProps} viewport={{ once: true, amount: 0.34 }}>
            <ActMarker number="01" label="Escritura" />
            <h2 id="landing-write-title" className="font-display text-balance text-[clamp(3.5rem,9vw,9.25rem)] font-light leading-[0.87] tracking-[-0.055em] text-text-primary">
              Escribir antes
              <span className="block text-text-primary/62">de publicar.</span>
            </h2>
            <p className="mt-9 max-w-md text-base font-light leading-8 text-text-secondary sm:text-lg">
              Elige las palabras primero. Decide después qué merece salir de tu archivo.
            </p>
          </motion.div>

          <motion.div
            aria-hidden="true"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.55 }}
            transition={reducedMotion ? reducedTransition : transitions.dream}
            className="relative mx-auto aspect-square w-[min(72vw,28rem)] rounded-full border border-[var(--calendar-line)]"
          >
            <div className="absolute inset-[17%] rounded-full border border-[var(--border-quiet)]" />
            <span className="absolute left-1/2 top-0 h-1/2 w-px origin-bottom -translate-x-1/2 bg-memory-electric/65" />
            <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-memory-electric/75 shadow-[0_0_22px_rgba(230,59,87,.28)]" />
            <span className="absolute bottom-[19%] left-[19%] text-[0.58rem] uppercase tracking-[0.3em] text-text-muted">privado primero</span>
          </motion.div>
        </section>

        <section id={acts.roam} aria-labelledby="landing-roam-title" className="relative flex min-h-[80svh] scroll-mt-24 items-center overflow-hidden border-t border-[var(--border-quiet)] py-24 lg:py-32">
          <motion.div {...revealProps} viewport={{ once: true, amount: 0.36 }} className="relative z-surface max-w-5xl">
            <ActMarker number="02" label="Recorrido" />
            <h2 id="landing-roam-title" className="font-display text-balance text-[clamp(3.5rem,9vw,9.25rem)] font-light leading-[0.87] tracking-[-0.055em] text-text-primary">
              Recorrer el
              <span className="block pl-[7vw] text-text-primary/62">calendario.</span>
            </h2>
            <p className="mt-9 max-w-lg text-base font-light leading-8 text-text-secondary sm:text-lg">
              El tiempo ordena tus memorias. Una perla basta para volver a encontrarlas.
            </p>
          </motion.div>

          <motion.div aria-hidden="true" style={{ rotate: archiveRotation }} className="pointer-events-none absolute -right-[24vw] top-1/2 aspect-square w-[min(86vw,54rem)] -translate-y-1/2 rounded-full border border-[var(--calendar-line)]">
            <div className="absolute inset-[15%] rounded-full border border-[var(--border-quiet)]" />
            <div className="absolute inset-[32%] rounded-full border border-[var(--border-quiet)]" />
            <span className="absolute left-[14%] top-[21%] h-2 w-2 rounded-full bg-memory-electric shadow-[0_0_20px_rgba(230,59,87,.28)]" />
            <span className="absolute bottom-[10%] left-[47%] h-1.5 w-1.5 rounded-full bg-text-secondary/45" />
            <span className="absolute right-[4%] top-[49%] h-2 w-2 rounded-full border border-memory-electric/50" />
          </motion.div>
        </section>

        <footer className="flex flex-col gap-5 border-t border-[var(--border-quiet)] py-12 text-[0.68rem] uppercase tracking-[0.25em] text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-3"><PenLine className="h-3.5 w-3.5 stroke-[1]" aria-hidden="true" /> Archivo personal y público</span>
          <span>Onirc / archivo de sueños</span>
        </footer>
      </article>
    </PageTransition>
  );
}
