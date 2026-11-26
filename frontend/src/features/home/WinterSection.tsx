import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { ArrowLeft, ArrowRight, Pause, Play, Snowflake } from "lucide-react";
import type { AnimationEvent, CSSProperties, FocusEvent, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { mediaSrcSet } from "@/components/media/ResponsiveImage";
import { Reveal } from "@/components/motion/Reveal";
import { LinkButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useInView } from "@/hooks/useInView";
import { useMotionSettings } from "@/hooks/useMotionSettings";
import { useI18n } from "@/i18n/context";
import type { Media, PageSection } from "@/types/api";
import { cn } from "@/utils/cn";
import { HOVER_ZOOM } from "@/utils/motion";

// How long a slide stays before the slideshow moves on. The active progress bar is a CSS animation of exactly this
// length and its end advances the slide, so pausing (hover, keyboard focus, the pause button, an off-screen section
// or a hidden tab) simply pauses that animation and the slideshow resumes where it stopped.
const SLIDE_MS = 7000;
const STAGE_SIZES = "(min-width: 1408px) 1328px, 100vw";
const CURTAIN_EASE = [0.76, 0, 0.24, 1] as const;
const OUT_EASE = [0.16, 1, 0.3, 1] as const;

// The incoming slide sweeps in like a curtain: its frame slides across while the photo inside moves the other way,
// so the picture is revealed almost in place. Only transforms and opacity animate, so the GPU does all the work.
const curtain: Variants = {
  enter: (direction: number) => ({ x: `${direction * 100}%`, zIndex: 2 }),
  center: { x: "0%", zIndex: 2, transition: { duration: 1.2, ease: CURTAIN_EASE } },
  exit: (direction: number) => ({ x: `${direction * -30}%`, zIndex: 1, transition: { duration: 1.2, ease: CURTAIN_EASE } }),
};
const curtainPhoto: Variants = {
  enter: (direction: number) => ({ x: `${direction * -70}%` }),
  center: { x: "0%", transition: { duration: 1.2, ease: CURTAIN_EASE } },
};
const curtainShade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 0 },
  exit: { opacity: 0.6, transition: { duration: 1.2, ease: CURTAIN_EASE } },
};
const crossfade: Variants = {
  enter: { opacity: 0, zIndex: 2 },
  center: { opacity: 1, zIndex: 2, transition: { duration: 0.6 } },
  exit: { opacity: 0, zIndex: 1, transition: { duration: 0.6 } },
};

const content: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.28 } },
  exit: { opacity: 0, y: -14, transition: { duration: 0.3, ease: [0.4, 0, 1, 1] } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: OUT_EASE } },
};
const titleWords: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const titleWord: Variants = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: 1, ease: OUT_EASE } },
};

const pad = (value: number) => String(value).padStart(2, "0");

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function usePageVisible() {
  return useSyncExternalStore(subscribeToVisibility, () => document.visibilityState === "visible", () => true);
}

// Warms the cache with the exact candidate the stage will pick, so the next curtain never reveals a blank frame.
function preload(media: Media | null | undefined) {
  if (!media) return;
  const image = new Image();
  image.decoding = "async";
  image.sizes = STAGE_SIZES;
  image.srcset = mediaSrcSet(media);
  image.src = media.medium_url;
  image.decode?.().catch(() => undefined);
}

export function WinterSection({ section }: { section: PageSection }) {
  const { reduceMotion } = useMotionSettings();
  // With reduced motion the slider keeps its fades but drops every movement (Framer Motion's own switch).
  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "never"}>
      <WinterSlider section={section} />
    </MotionConfig>
  );
}

function WinterSlider({ section }: { section: PageSection }) {
  const { t, path } = useI18n();
  const { reduceMotion } = useMotionSettings();
  const slides = useMemo(
    () => section.items.slice(0, section.items_limit || section.items.length),
    [section.items, section.items_limit],
  );
  const count = slides.length;
  const [requested, setRequested] = useState(0);
  const [direction, setDirection] = useState(1);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [seen, setSeen] = useState(false);
  const [sectionRef, inView] = useInView<HTMLElement>({ rootMargin: "-10% 0px" });
  const pageVisible = usePageVisible();
  const stageRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const slideStartedAt = useRef(0);

  const active = Math.min(requested, Math.max(count - 1, 0));
  // Reduced motion (the system setting or the admin switch) turns the autoplay off: slides change only on request.
  const autoplay = count > 1 && !reduceMotion;
  const playing = autoplay && !userPaused && !hovered && !keyboardFocus && inView && pageVisible;

  useEffect(() => {
    if (inView) setSeen(true);
  }, [inView]);

  useEffect(() => {
    slideStartedAt.current = performance.now();
  }, [active]);

  useEffect(() => {
    if (seen && count > 1) preload(slides[(active + 1) % count]?.image);
  }, [active, count, seen, slides]);

  // Keeps the active thumbnail in view on phones by scrolling the strip itself, never the page.
  useEffect(() => {
    const strip = stripRef.current;
    const card = strip?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!strip || !card || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({ left: Math.max(0, card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2), behavior: reduceMotion ? "auto" : "smooth" });
  }, [active, reduceMotion]);

  if (!count) return null;

  const slide = slides[active];
  const upcoming = slides[(active + 1) % count];
  const link = slide.link || section.secondary_link;
  const ctaLabel = section.secondary_label || t("common.learnMore");
  const progress: CSSProperties = { animationDuration: `${SLIDE_MS}ms`, animationPlayState: playing ? "running" : "paused" };

  const goTo = (target: number, towards: number) => {
    setDirection(towards);
    setRequested(target);
  };
  const next = () => goTo((active + 1) % count, 1);
  const previous = () => goTo((active - 1 + count) % count, -1);
  const select = (target: number) => {
    if (target !== active) goTo(target, target > active ? 1 : -1);
  };

  const onProgressEnd = (event: AnimationEvent) => {
    // Never advance within a second of a slide change: a stylesheet that shortens animations must not spin the slides.
    if (event.animationName === "winter-progress" && performance.now() - slideStartedAt.current > 1000) next();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const target = event.key === "ArrowRight" ? (active + 1) % count : (active - 1 + count) % count;
    goTo(target, event.key === "ArrowRight" ? 1 : -1);
    if ((event.target as HTMLElement).getAttribute("role") === "tab") {
      requestAnimationFrame(() => stripRef.current?.querySelector<HTMLElement>(`[data-index="${target}"]`)?.focus({ preventScroll: true }));
    }
  };

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).matches?.(":focus-visible")) setKeyboardFocus(true);
  };
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setKeyboardFocus(false);
  };

  // A gentle parallax that follows the mouse; touch screens get swipes instead.
  const onStagePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (event.pointerType !== "mouse" || reduceMotion || !stage) return;
    const rect = stage.getBoundingClientRect();
    stage.style.setProperty("--mx", (((event.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3));
    stage.style.setProperty("--my", (((event.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3));
  };
  const onStagePointerLeave = () => {
    stageRef.current?.style.setProperty("--mx", "0");
    stageRef.current?.style.setProperty("--my", "0");
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    swipe.current = event.pointerType === "mouse" ? null : { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start || count < 2) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.2) {
      if (dx < 0) next();
      else previous();
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="winter-title"
      className="dark-surface relative isolate overflow-hidden bg-night-950 py-20 text-milk-50 sm:py-28"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(70%_55%_at_10%_0%,rgba(38,169,155,0.2),transparent_70%),radial-gradient(55%_45%_at_95%_100%,rgba(212,176,122,0.14),transparent_70%)]"
      />
      <div aria-hidden className="hero-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.12]" />

      <div className="container-page">
        <div className="mb-8 flex flex-col gap-6 sm:mb-12 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <MaybeReveal animate={section.animate} className="max-w-3xl">
            {section.eyebrow ? (
              <p className="mb-5 inline-flex items-center gap-3 text-[0.72rem] font-semibold tracking-[0.28em] text-sand-300 uppercase">
                <Snowflake className="h-4 w-4 animate-[spin_14s_linear_infinite]" aria-hidden />
                {section.eyebrow}
              </p>
            ) : null}
            <h2
              id="winter-title"
              className="display-lg bg-gradient-to-r from-white via-glacier-200 to-sand-200 bg-clip-text pb-[0.08em] text-transparent"
            >
              {section.title}
            </h2>
            {section.subtitle ? <p className="mt-4 max-w-2xl text-base leading-relaxed text-milk-200/80 sm:mt-5 sm:text-lg">{section.subtitle}</p> : null}
          </MaybeReveal>
          {section.primary_label ? (
            <MaybeReveal animate={section.animate} delay={0.15} className="shrink-0">
              <LinkButton
                to={path(section.primary_link || "/tours")}
                variant="accent"
                size="lg"
                iconAfter={<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />}
              >
                {section.primary_label}
              </LinkButton>
            </MaybeReveal>
          ) : null}
        </div>

        <div
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          onBlur={onBlur}
          onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
          onPointerLeave={(event) => event.pointerType === "mouse" && setHovered(false)}
        >
          <div className="relative">
            {/* Ambient light: a blurred copy of the photo glows around the stage in its colours. */}
            <div aria-hidden className="pointer-events-none absolute -inset-x-10 -inset-y-12 -z-10 hidden sm:block">
              <AnimatePresence initial={false}>
                {slide.image ? (
                  <motion.img
                    key={slide.id}
                    src={slide.image.thumbnail_url}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover blur-3xl saturate-150"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: seen ? 0.45 : 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.6, ease: "easeInOut" }}
                  />
                ) : null}
              </AnimatePresence>
            </div>

            <div
              ref={stageRef}
              id="winter-stage"
              role="region"
              aria-roledescription={t("a11y.carousel")}
              aria-label={section.title}
              onPointerMove={onStagePointerMove}
              onPointerLeave={onStagePointerLeave}
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (swipe.current = null)}
              className="relative h-[min(78svh,640px)] min-h-[540px] touch-pan-y overflow-hidden rounded-[1.75rem] bg-night-900 shadow-[0_50px_120px_-40px_rgba(0,0,0,0.85)] ring-1 ring-white/10 select-none sm:h-[600px] sm:rounded-[2.25rem] lg:h-[clamp(580px,76vh,740px)]"
            >
              <div
                className="absolute inset-0 transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={reduceMotion ? undefined : { transform: "translate3d(calc(var(--mx, 0) * -1%), calc(var(--my, 0) * -1%), 0) scale(1.03)" }}
              >
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={slide.id}
                    custom={direction}
                    variants={reduceMotion ? crossfade : curtain}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="absolute inset-0 overflow-hidden"
                  >
                    <motion.div custom={direction} variants={reduceMotion ? undefined : curtainPhoto} className="absolute inset-0">
                      <div className={cn("absolute inset-0", !reduceMotion && "winter-kenburns")} style={{ animationPlayState: seen ? "running" : "paused" }}>
                        <SlideImage media={slide.image} lazy={!seen} />
                      </div>
                    </motion.div>
                    {reduceMotion ? null : <motion.div variants={curtainShade} className="absolute inset-0 bg-night-950" />}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(7,13,23,0.97)_0%,rgba(7,13,23,0.78)_34%,rgba(7,13,23,0.2)_64%,rgba(7,13,23,0.45)_100%)] lg:bg-[linear-gradient(90deg,rgba(7,13,23,0.9)_0%,rgba(7,13,23,0.62)_34%,rgba(7,13,23,0.12)_62%,rgba(7,13,23,0)_78%),linear-gradient(0deg,rgba(7,13,23,0.8)_0%,rgba(7,13,23,0)_46%),linear-gradient(180deg,rgba(7,13,23,0.45)_0%,rgba(7,13,23,0)_24%)]"
              />
              <SnowCanvas running={!reduceMotion && inView && pageVisible} />

              {count > 1 ? (
                <div className="absolute inset-x-4 top-4 z-10 flex gap-1.5 sm:inset-x-8 sm:top-6 lg:hidden" aria-hidden>
                  {slides.map((item, index) => (
                    <span key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                      {index <= active ? (
                        <span
                          key={index === active ? `run-${active}` : "done"}
                          className={cn("block h-full w-full rounded-full bg-white", index === active && autoplay && "winter-progress")}
                          style={index === active && autoplay ? progress : undefined}
                        />
                      ) : null}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="absolute inset-x-10 top-9 z-10 hidden items-start justify-between gap-6 lg:flex xl:inset-x-12 xl:top-11">
                <div className="flex items-end gap-2.5 font-display leading-none lining-nums tabular-nums" aria-hidden>
                  <span className="relative block overflow-hidden text-[3.5rem] font-semibold text-milk-50">
                    <span className="invisible">{pad(active + 1)}</span>
                    <AnimatePresence initial={false} custom={direction}>
                      <motion.span
                        key={active}
                        custom={direction}
                        initial={{ y: `${direction * 100}%` }}
                        animate={{ y: "0%" }}
                        exit={{ y: `${direction * -100}%` }}
                        transition={{ duration: 0.9, ease: CURTAIN_EASE }}
                        className="absolute inset-0"
                      >
                        {pad(active + 1)}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <span className="pb-1 text-xl text-milk-200/50">/ {pad(count)}</span>
                </div>
                {count > 1 ? (
                  <button
                    type="button"
                    onClick={next}
                    className="group flex max-w-[20rem] items-center gap-3 rounded-2xl border border-white/15 bg-night-950/45 p-2 pr-4 text-left transition duration-300 hover:border-white/35 hover:bg-night-950/65"
                  >
                    <span className="relative h-12 w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-night-800">
                      <AnimatePresence initial={false}>
                        {upcoming.image ? (
                          <motion.img
                            key={upcoming.id}
                            src={upcoming.image.thumbnail_url}
                            alt=""
                            className={cn("absolute inset-0 h-full w-full object-cover", HOVER_ZOOM, "group-hover:scale-110")}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.6 }}
                          />
                        ) : null}
                      </AnimatePresence>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.62rem] font-semibold tracking-[0.24em] text-sand-300 uppercase">{t("common.next")}</span>
                      <span className="mt-0.5 block truncate text-sm font-semibold text-milk-50">{upcoming.title}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-milk-50/70 transition group-hover:translate-x-0.5 group-hover:text-milk-50" aria-hidden />
                  </button>
                ) : null}
              </div>

              <div className="absolute inset-x-0 bottom-0 z-10 p-5 pb-6 sm:p-8 lg:p-10 xl:p-12">
                <div className="max-w-2xl" aria-live={playing ? "off" : "polite"}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={slide.id}
                      role="group"
                      aria-roledescription={t("a11y.slide")}
                      aria-label={t("a11y.slideOf", { index: active + 1, total: count })}
                      variants={content}
                      initial="hidden"
                      animate={seen ? "show" : "hidden"}
                      exit="exit"
                    >
                      {slide.label || slide.value ? (
                        <motion.div variants={rise} className="flex flex-wrap items-center gap-2">
                          {slide.label ? (
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-night-950/50 py-1.5 pr-3.5 pl-2.5 text-[0.66rem] font-semibold tracking-[0.2em] text-milk-50 uppercase sm:text-[0.7rem]">
                              <Icon name={slide.icon || "snowflake"} className="h-3.5 w-3.5 text-sand-300" aria-hidden />
                              {slide.label}
                            </span>
                          ) : null}
                          {slide.value ? (
                            <span className="rounded-full bg-sand-400 px-3 py-1.5 text-[0.72rem] font-bold tracking-wide text-night-950">{slide.value}</span>
                          ) : null}
                        </motion.div>
                      ) : null}
                      <motion.h3
                        variants={titleWords}
                        aria-label={slide.title}
                        className="mt-4 font-display text-[2.15rem] leading-[1.02] font-semibold text-white [text-shadow:0_2px_30px_rgb(0_0_0/0.35)] sm:text-5xl lg:text-[clamp(3rem,4.6vw,4.4rem)]"
                      >
                        {slide.title.split(" ").map((word, index, words) => (
                          <WordMask key={`${word}-${index}`} trailingSpace={index < words.length - 1}>
                            <motion.span variants={titleWord} className="inline-block">
                              {word}
                            </motion.span>
                          </WordMask>
                        ))}
                      </motion.h3>
                      {slide.text ? (
                        <motion.p variants={rise} className="mt-4 line-clamp-4 max-w-xl text-[0.95rem] leading-relaxed text-milk-100/85 sm:text-base lg:mt-5 lg:text-lg">
                          {slide.text}
                        </motion.p>
                      ) : null}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 sm:mt-8">
                  {link ? (
                    <LinkButton
                      to={path(link)}
                      variant="light"
                      size="md"
                      aria-label={`${ctaLabel}: ${slide.title}`}
                      className="max-sm:h-11 max-sm:px-5"
                      iconAfter={<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />}
                    >
                      {ctaLabel}
                    </LinkButton>
                  ) : (
                    <span />
                  )}
                  {count > 1 ? (
                    <div className="flex items-center gap-2 sm:gap-2.5">
                      <ControlButton label={t("a11y.previous")} onClick={previous}>
                        <ArrowLeft className="h-[1.1rem] w-[1.1rem]" aria-hidden />
                      </ControlButton>
                      {autoplay ? (
                        <ControlButton label={userPaused ? t("a11y.playSlides") : t("a11y.pauseSlides")} onClick={() => setUserPaused((paused) => !paused)}>
                          <svg viewBox="0 0 48 48" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" aria-hidden>
                            <circle cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
                            <circle
                              key={active}
                              cx="24"
                              cy="24"
                              r="22.5"
                              fill="none"
                              stroke="var(--color-sand-300)"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              pathLength={100}
                              strokeDasharray="100"
                              className="winter-ring"
                              style={progress}
                            />
                          </svg>
                          {userPaused ? <Play className="h-4 w-4 translate-x-px fill-current" aria-hidden /> : <Pause className="h-4 w-4 fill-current" aria-hidden />}
                        </ControlButton>
                      ) : null}
                      <ControlButton label={t("a11y.next")} onClick={next}>
                        <ArrowRight className="h-[1.1rem] w-[1.1rem]" aria-hidden />
                      </ControlButton>
                    </div>
                  ) : null}
                </div>
              </div>

              {autoplay ? (
                <span key={`driver-${active}`} aria-hidden className="winter-progress invisible absolute h-px w-px" style={progress} onAnimationEnd={onProgressEnd} />
              ) : null}
            </div>
          </div>

          {count > 1 ? (
            <div
              ref={stripRef}
              role="tablist"
              aria-label={section.title}
              className="scrollbar-none relative -mx-4 mt-5 flex scroll-px-4 items-start snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-1 pb-2 sm:-mx-6 sm:mt-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:grid-flow-col lg:auto-cols-fr lg:overflow-visible lg:px-0 lg:pb-0"
            >
              {slides.map((item, index) => {
                const selected = index === active;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    data-index={index}
                    aria-selected={selected}
                    aria-controls="winter-stage"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => select(index)}
                    onPointerEnter={() => preload(item.image)}
                    onFocus={() => preload(item.image)}
                    className="group relative w-[10.5rem] shrink-0 snap-start text-left sm:w-[12.5rem] lg:w-auto"
                  >
                    <span
                      className={cn(
                        "relative block aspect-[16/10] overflow-hidden rounded-2xl bg-night-800 ring-1 transition duration-500",
                        selected ? "ring-2 ring-sand-300" : "ring-white/10 group-hover:ring-white/30",
                      )}
                    >
                      {item.image ? (
                        <img
                          src={item.image.thumbnail_url}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                          className={cn("h-full w-full object-cover", HOVER_ZOOM, "group-hover:scale-[1.08]")}
                        />
                      ) : null}
                      <span
                        className={cn(
                          "absolute inset-0 bg-night-950 transition-opacity duration-500",
                          selected ? "opacity-0" : "opacity-45 group-hover:opacity-20",
                        )}
                      />
                      <span className="absolute top-2 left-2.5 font-display text-sm font-semibold text-white lining-nums [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]">
                        {pad(index + 1)}
                      </span>
                    </span>
                    <span className="mt-3 block h-0.5 overflow-hidden rounded-full bg-white/12">
                      {selected ? (
                        <span
                          key={`run-${active}`}
                          className={cn("block h-full w-full rounded-full bg-sand-300", autoplay && "winter-progress")}
                          style={autoplay ? progress : undefined}
                        />
                      ) : null}
                    </span>
                    {item.label ? (
                      <span className="mt-3 block truncate text-[0.62rem] font-semibold tracking-[0.2em] text-sand-300/90 uppercase">{item.label}</span>
                    ) : null}
                    <span
                      className={cn(
                        "mt-1 line-clamp-2 font-display text-[1.05rem] leading-tight font-semibold transition-colors duration-300",
                        selected ? "text-white" : "text-milk-200/70 group-hover:text-milk-50",
                      )}
                    >
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function MaybeReveal({ animate, delay, className, children }: { animate: boolean; delay?: number; className?: string; children: ReactNode }) {
  return animate ? (
    <Reveal delay={delay} className={className}>
      {children}
    </Reveal>
  ) : (
    <div className={className}>{children}</div>
  );
}

// Each word rises out of its own mask; the real space between masks keeps normal line wrapping.
function WordMask({ trailingSpace, children }: { trailingSpace: boolean; children: ReactNode }) {
  return (
    <>
      <span aria-hidden className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
        {children}
      </span>
      {trailingSpace ? " " : null}
    </>
  );
}

function ControlButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="relative grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-night-950/40 text-white transition duration-300 hover:border-white hover:bg-white hover:text-night-950 active:scale-95 sm:h-12 sm:w-12"
    >
      {children}
    </button>
  );
}

function SlideImage({ media, lazy }: { media: Media | null; lazy: boolean }) {
  if (!media) return <div className="absolute inset-0 bg-gradient-to-br from-night-700 via-night-600 to-glacier-700" />;
  return (
    <img
      src={media.medium_url}
      srcSet={mediaSrcSet(media)}
      sizes={STAGE_SIZES}
      alt={media.alt}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
      draggable={false}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

interface Flake {
  x: number;
  y: number;
  size: number;
  fall: number;
  drift: number;
  sway: number;
  phase: number;
  alpha: number;
}

// Falling snow on a canvas at CSS-pixel resolution (soft flakes don't need retina detail): a few dozen sprite draws
// per frame, stopped while the section is off-screen, the tab is hidden or the visitor prefers reduced motion.
function SnowCanvas({ running }: { running: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!running || !canvas || !context) return;

    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const spriteContext = sprite.getContext("2d");
    if (!spriteContext) return;
    const glow = spriteContext.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.4, "rgba(255,255,255,0.8)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    spriteContext.fillStyle = glow;
    spriteContext.fillRect(0, 0, 32, 32);

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    const spawn = (anywhere: boolean): Flake => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -12,
        size: 2 + depth * depth * 9,
        fall: 16 + depth * 46,
        drift: (Math.random() - 0.5) * 14,
        sway: 6 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + depth * 0.6,
      };
    };
    const resize = () => {
      width = canvas.width = Math.max(1, Math.round(canvas.clientWidth));
      height = canvas.height = Math.max(1, Math.round(canvas.clientHeight));
      const total = Math.max(28, Math.min(110, Math.round((width * height) / 8000)));
      flakes = Array.from({ length: total }, () => spawn(true));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const step = Math.min(0.05, (now - last) / 1000);
      last = now;
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.fall * step;
        flake.x += flake.drift * step;
        flake.phase += step * 0.8;
        if (flake.y > height + 12) Object.assign(flake, spawn(false));
        if (flake.x < -20) flake.x += width + 40;
        else if (flake.x > width + 20) flake.x -= width + 40;
        context.globalAlpha = flake.alpha;
        context.drawImage(sprite, flake.x + Math.sin(flake.phase) * flake.sway - flake.size / 2, flake.y - flake.size / 2, flake.size, flake.size);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [running]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
