"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Lang = "fr" | "en" | "ar" | "es" | "zh";
type Copy = { heading: string; prev: string; next: string; pause: string; play: string; items: [string, string][] };

const copy: Record<Lang, Copy> = {
  fr: {
    heading: "Pour tous les métiers de la création", prev: "Visuel précédent", next: "Visuel suivant", pause: "Pause", play: "Lecture",
    items: [
      ["Créateurs UGC", "Face caméra, démonstrations produit et hooks."],
      ["Community managers", "Reels, Shorts et contenus organiques."],
      ["Agences publicitaires", "Angles créatifs, persuasion, scripts et briefs."],
      ["Media buyers", "Analyse des publicités et variantes A/B à tester."],
      ["Analyse multicanale", "Meta, TikTok, Instagram et YouTube, selon l’accès au média."],
      ["Creative Intelligence", "Scènes, paroles, CTA et preuves horodatées."],
    ],
  },
  en: {
    heading: "Built for creative teams", prev: "Previous visual", next: "Next visual", pause: "Pause", play: "Play",
    items: [
      ["UGC creators", "Talking-head videos, product demos and hooks."],
      ["Community managers", "Reels, Shorts and organic content."],
      ["Ad agencies", "Creative angles, persuasion, scripts and briefs."],
      ["Media buyers", "Ad creative analysis and A/B variants to test."],
      ["Multichannel analysis", "Meta, TikTok, Instagram and YouTube, subject to media access."],
      ["Creative Intelligence", "Scenes, speech, CTAs and timestamped evidence."],
    ],
  },
  ar: {
    heading: "مصمم لمختلف فرق الإبداع", prev: "الصورة السابقة", next: "الصورة التالية", pause: "إيقاف مؤقت", play: "تشغيل",
    items: [
      ["صنّاع محتوى UGC", "فيديوهات أمام الكاميرا، عروض المنتجات والمقدمات الجاذبة."],
      ["مديرو المجتمعات", "ريلز وشورتس والمحتوى العضوي."],
      ["وكالات الإعلان", "زوايا إبداعية وإقناع ونصوص وموجزات."],
      ["مشترو الإعلانات", "تحليل الإعلانات ونسخ A/B للاختبار."],
      ["تحليل متعدد القنوات", "Meta وTikTok وInstagram وYouTube، حسب إمكانية الوصول إلى المحتوى."],
      ["الذكاء الإبداعي", "مشاهد وكلام ودعوات إلى الإجراء وأدلة مرتبطة بالتوقيت."],
    ],
  },
  es: {
    heading: "Para todos los profesionales creativos", prev: "Imagen anterior", next: "Imagen siguiente", pause: "Pausa", play: "Reproducir",
    items: [
      ["Creadores UGC", "Vídeos a cámara, demostraciones de producto y ganchos."],
      ["Community managers", "Reels, Shorts y contenido orgánico."],
      ["Agencias publicitarias", "Ángulos creativos, persuasión, guiones y briefs."],
      ["Media buyers", "Análisis de anuncios y variantes A/B para probar."],
      ["Análisis multicanal", "Meta, TikTok, Instagram y YouTube, según el acceso al contenido."],
      ["Inteligencia creativa", "Escenas, voz, CTA y evidencias con marcas de tiempo."],
    ],
  },
  zh: {
    heading: "为各类创意团队打造", prev: "上一张", next: "下一张", pause: "暂停", play: "播放",
    items: [
      ["UGC 创作者", "口播视频、产品演示和吸引观众的开头。"],
      ["社群运营", "Reels、Shorts 和自然流量内容。"],
      ["广告代理商", "创意角度、说服方式、脚本和创意简报。"],
      ["广告投放人员", "广告创意分析及待测试的 A/B 方案。"],
      ["多渠道分析", "Meta、TikTok、Instagram 和 YouTube，取决于媒体可访问性。"],
      ["创意智能", "场景、语音、行动号召和带时间戳的证据。"],
    ],
  },
};

const positions = ["0% 0%", "50% 0%", "100% 0%", "0% 100%", "50% 100%", "100% 100%"];

export default function LandingCreativeCarousel({ lang }: { lang: Lang }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const t = copy[lang];

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setReduced(query.matches); if (query.matches) setPlaying(false); };
    sync();
    query.addEventListener("change", sync);
    const el = scroller.current;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.25 });
    if (el) observer.observe(el);
    return () => { query.removeEventListener("change", sync); observer.disconnect(); };
  }, []);

  const move = useCallback((direction: 1 | -1) => {
    const el = scroller.current;
    if (!el || !el.firstElementChild) return;
    const step = el.firstElementChild.getBoundingClientRect().width + (parseFloat(getComputedStyle(el).columnGap) || 0);
    const max = el.scrollWidth - el.clientWidth;
    if (max < 2) return;
    const atEnd = el.scrollLeft >= max - 3;
    const atStart = el.scrollLeft <= 3;
    const wrapped = direction === 1 ? atEnd : atStart;
    const left = wrapped ? (direction === 1 ? 0 : max) : Math.min(max, Math.max(0, el.scrollLeft + step * direction));
    el.scrollTo({ left, behavior: reduced || wrapped ? "auto" : "smooth" });
  }, [reduced]);

  useEffect(() => {
    if (!playing || hovered || focused || !visible) return;
    const timer = window.setInterval(() => { if (!document.hidden) move(1); }, 5500);
    return () => window.clearInterval(timer);
  }, [playing, hovered, focused, visible, move]);

  function manual(dir: 1 | -1) { setPlaying(false); move(dir); }

  return (
    <section className="ugc-creative-carousel" aria-label={t.heading}>
      <div className="ugc-creative-carousel-header">
        <h2>{t.heading}</h2>
        <div className="ugc-creative-carousel-controls" dir="ltr">
          <button type="button" aria-label={t.prev} title={t.prev} onClick={() => manual(-1)}>←</button>
          <button type="button" className="ugc-carousel-play" aria-label={playing ? t.pause : t.play} onClick={() => setPlaying(p => !p)}>
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span><span>{playing ? t.pause : t.play}</span>
          </button>
          <button type="button" aria-label={t.next} title={t.next} onClick={() => manual(1)}>→</button>
        </div>
      </div>
      <div
        ref={scroller}
        className="ugc-creative-track"
        dir="ltr"
        tabIndex={0}
        aria-label={t.heading}
        onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
        onPointerLeave={() => setHovered(false)}
        onPointerDown={event => { if (event.pointerType === "touch") setPlaying(false); }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        {t.items.map(([title, description], i) => (
          <article className="ugc-creative-slide" dir={lang === "ar" ? "rtl" : "ltr"} key={i}>
            <div className="ugc-creative-art" style={{ backgroundPosition: positions[i] }} aria-hidden="true"/>
            <div className="ugc-creative-copy">
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
