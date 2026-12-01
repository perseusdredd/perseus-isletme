"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Sayfadaki .reveal öğelerini görünür olunca belirtir. */
export function RevealRoot() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return null;
}

/**
 * Masaüstünde bölüm sabitlenir, kartlar yana kayar. Telefonda ve
 * "azaltılmış hareket" açıkken kartlar normal alt alta akar.
 */
export function PinnedTrack({ children, head }: { children: ReactNode; head: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [pin, setPin] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    const apply = () => setPin(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!pin) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const w = wrap.current, t = track.current;
      if (!w || !t) return;
      const r = w.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      const max = Math.max(0, t.scrollWidth - t.clientWidth);
      t.style.transform = `translate3d(${-p * max}px,0,0)`;
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pin]);

  if (!pin) {
    return (
      <div className="px-5 py-20 sm:px-10">
        {head}
        <div className="mt-10 grid gap-4 sm:grid-cols-2">{children}</div>
      </div>
    );
  }
  return (
    <div ref={wrap} style={{ height: "260vh" }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="px-10">{head}</div>
        <div ref={track} className="mt-12 flex gap-5 px-10 will-change-transform [&>*]:w-[min(440px,34vw)] [&>*]:shrink-0">
          {children}
        </div>
      </div>
    </div>
  );
}
