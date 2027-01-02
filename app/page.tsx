"use client";
import ThemeToggle from "@/components/ThemeToggle";
import LandingCreativeCarousel from "@/components/LandingCreativeCarousel";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { readPreferredLocale, savePreferredLocale } from "@/lib/ugcReportLocale";

type Lang = "fr" | "en" | "ar" | "es" | "zh";

type Dict = Record<
  Lang,
  {
    navFeatures: string;
    flow1Title: string;
    flow1Desc: string;
    flow2Title: string;
    flow2Desc: string;
    flow3Title: string;
    flow3Desc: string;
    gateTitle: string;
    gateIntro: string;
    gateEmail: string;
    gateCancel: string;
    gateBusy: string;
    gateSubmit: string;
    gateInvalid: string;
    gateFailure: string;
    gateUnknown: string;
    navPricing: string;
    navFAQ: string;
    navFeedback: string;
    navTerms: string;
    badge: string;
    heroTitle: string;
    heroSubtitle: string;
    ctaDashboard: string;
    ctaOffers: string;
    ctaTerms: string;
    featuresTitle: string;
    featuresSubtitle: string;
    f1Title: string;
    f1Desc: string;
    f2Title: string;
    f2Desc: string;
    f3Title: string;
    f3Desc: string;
    f4Title: string;
    f4Desc: string;
    f5Title: string;
    f5Desc: string;
    f6Title: string;
    f6Desc: string;
    pricingTitle: string;
    pricingSubtitle: string;
    planBetaTitle: string;
    planBetaPrice: string;
    planBetaNote: string;
    planBetaB1: string;
    planBetaB2: string;
    planBetaB3: string;
    planCreatorTitle: string;
    planCreatorPrice: string;
    planCreatorNote: string;
    planCreatorB1: string;
    planCreatorB2: string;
    planCreatorB3: string;
    planAgencyTitle: string;
    planAgencyPrice: string;
    planAgencyNote: string;
    planAgencyB1: string;
    planAgencyB2: string;
    planAgencyB3: string;
    pricingFootnote: string;
    whoTitle: string;
    whoSubtitle: string;
    whoA: string;
    whoB: string;
    whoC: string;
    whoD: string;
    premiumTitle: string;
    premiumSubtitle: string;
    premiumA: string;
    premiumB: string;
    premiumC: string;
    faqTitle: string;
    faqQ1: string;
    faqA1: string;
    faqQ2: string;
    faqA2: string;
    faqQ3: string;
    faqA3: string;
    feedbackTitle: string;
    feedbackSubtitle: string;
    feedbackCTA: string;
    footer: string;
  }
>;

const dict: Dict = {
  fr: {
    navFeatures: "Fonctionnalités",
    navPricing: "Accès bêta",
    navFAQ: "FAQ",
    navFeedback: "Feedback",
    navTerms: "CGU",

    badge: "Bêta privée — 7 jours gratuits • Intelligence publicitaire multicanale",
    heroTitle: "Analysez vos publicités. Vérifiez les preuves. Décidez quoi tester.",
    heroSubtitle: "UGC Growth aide les agences, media buyers et créateurs UGC à analyser leurs créations publicitaires, à examiner les preuves disponibles et à croiser leurs observations avec leurs données de performance importées.",

    ctaDashboard: "Tester gratuitement",
    ctaOffers: "Découvrir les fonctionnalités",
    ctaTerms: "Conditions",

    featuresTitle: "De la création publicitaire à la décision",
    featuresSubtitle: "Meta, TikTok, Instagram, YouTube et fichiers MP4 : un espace d’analyse commun. L’accès aux médias dépend de la source ; certaines importations peuvent être partielles ou bloquées pendant la bêta.",

    f1Title: "Analyse multimodale",
    f1Desc: "Explorez le hook, la structure, les procédés créatifs, les CTA, les paroles et les captures disponibles. Lecteur synchronisable et graphique gradué de variation de pixels lorsque la source le permet.",
    f2Title: "Scripts et briefs créatifs",
    f2Desc: "Générez des scripts, hooks, CTA, shotlists et briefs pour vos prochains tests.",
    f3Title: "Preuves et contrôle qualité",
    f3Desc: "Retrouvez les extraits sources, les observations et les limites de l’analyse. Les preuves ne garantissent pas l’exactitude de chaque interprétation.",
    f4Title: "Données publicitaires et tests A/B",
    f4Desc: "Associez un CSV de campagne à la bonne création, consultez les indicateurs disponibles et importez des séries horodatées réelles. Préparez des variantes A/B avec des KPI à mesurer, sans prédiction de résultats.",
    f5Title: "Accès bêta privé",
    f5Desc:
      "7 jours gratuits pour tester le produit, donner ton retour et accéder au workflow en avant-première.",
    f6Title: "Multi-langue",
    f6Desc:
      "FR / EN / AR / ES / 中文 — pratique pour les équipes, créateurs et clients internationaux.",

    pricingTitle: "Accès bêta",
    pricingSubtitle: "Testez gratuitement pendant 7 jours, dans les limites de la bêta. Les offres payantes ne sont pas encore disponibles.",

    planBetaTitle: "Bêta privée",
    planBetaPrice: "0€ / 7 jours",
    planBetaNote: "Accès gratuit avec limites d’utilisation",
    planBetaB1: "Accès dashboard",
    planBetaB2: "Analyse créative, import DATA et génération de scripts (usage limité)",
    planBetaB3: "Feedback prioritaire",

    planCreatorTitle: "Creator",
    planCreatorPrice: "Bientôt disponible",
    planCreatorNote: "Pour créateurs qui veulent produire régulièrement",
    planCreatorB1: "Scripts Creator",
    planCreatorB2: "Templates de hooks",
    planCreatorB3: "Workflow simple",

    planAgencyTitle: "Agency",
    planAgencyPrice: "Bientôt disponible",
    planAgencyNote: "Pour agences, freelances et gestion multi-clients",
    planAgencyB1: "Scripts et briefs Agency",
    planAgencyB2: "Tests créatifs A/B",
    planAgencyB3: "Workflow avancé",

    pricingFootnote:
      "Les offres évolueront selon les retours bêta et les usages réels.",

    whoTitle: "Pour qui ?",
    whoSubtitle: "UGC Growth est pensé pour :",
    whoA: "Agences UGC et social media",
    whoB: "Créateurs UGC et créateurs TikTok",
    whoC: "Marques e-commerce",
    whoD: "Freelances marketing et media buyers",

    premiumTitle: "Une analyse que vous pouvez examiner",
    premiumSubtitle: "Nous distinguons les faits observés, les données importées, les interprétations et les informations indisponibles. Aucun score viral ni performance prédite.",
    premiumA: "Preuves horodatées",
    premiumB: "Rythme visuel : variations de pixels, pas attention",
    premiumC: "Recommandations à tester",

    faqTitle: "FAQ",
    faqQ1: "La bêta est gratuite ?",
    faqA1:
      "Oui : 7 jours de test avec limites d’usage pour garder une expérience stable.",
    faqQ2: "Est-ce que je dois comprendre la technique ?",
    faqA2: "Non. Importez une création, examinez les observations et préparez vos prochains tests.",
    faqQ3: "Les données publicitaires sont-elles récupérées automatiquement ?",
    faqA3: "Non. Importez un CSV de la régie et confirmez la publicité correspondante. Les mesures vidéo ne sont pas des statistiques de performance.",

    feedbackTitle: "Feedback bêta",
    feedbackSubtitle:
      "Aide-nous à améliorer UGC Growth : ton retour compte énormément.",
    feedbackCTA: "Donner mon feedback",

    footer: "© UGC GROWTH — Bêta privée",
    flow1Title: "Importer → Analyser",
    flow1Desc: "Analysez vos créations vidéo selon les données accessibles sur chaque source.",
    flow2Title: "Observer → Vérifier",
    flow2Desc: "Examinez les preuves, les horodatages et les limites de chaque diagnostic.",
    flow3Title: "Comparer → Tester",
    flow3Desc: "Importez vos données et préparez des variantes créatives avec des KPI à mesurer.",
    gateTitle: "Accès bêta",
    gateIntro: "Renseignez votre e-mail pour poursuivre vers votre espace UGC Growth. La bêta est gratuite pendant 7 jours, avec des limites d’utilisation.",
    gateEmail: "vous@exemple.com",
    gateCancel: "Annuler",
    gateBusy: "En cours…",
    gateSubmit: "Continuer",
    gateInvalid: "Saisissez une adresse e-mail valide.",
    gateFailure: "Impossible de poursuivre. Réessayez.",
    gateUnknown: "Une erreur est survenue. Réessayez.",
  },

  en: {
    navFeatures: "Features",
    navPricing: "Beta access",
    navFAQ: "FAQ",
    navFeedback: "Feedback",
    navTerms: "Terms",

    badge: "Private beta — 7 days free • Multichannel ad intelligence",
    heroTitle: "Analyze your ads. Check the evidence. Decide what to test.",
    heroSubtitle: "UGC Growth helps agencies, media buyers and UGC creators analyze ad creatives, examine available evidence and connect their observations with imported performance data.",

    ctaDashboard: "Start free",
    ctaOffers: "Explore features",
    ctaTerms: "Terms",

    featuresTitle: "From ad creative to decision",
    featuresSubtitle: "Meta, TikTok, Instagram, YouTube and MP4 files in one analysis workspace. Media access depends on the source; some imports may be partial or blocked during beta.",

    f1Title: "Multimodal analysis",
    f1Desc: "Explore the hook, structure, creative techniques, CTAs, speech and available frames. Synchronized playback and a graduated pixel-change chart when the source permits.",
    f2Title: "Creative scripts and briefs",
    f2Desc: "Generate scripts, hooks, CTAs, shot lists and briefs for your next tests.",
    f3Title: "Evidence and quality review",
    f3Desc: "Inspect source excerpts, observations and analysis limitations. Evidence does not guarantee every interpretation is correct.",
    f4Title: "Ad data and A/B tests",
    f4Desc: "Match a campaign CSV to the correct creative, review available metrics and import real time-indexed series. Prepare A/B variants with KPIs to measure, without predicting results.",
    f5Title: "Private beta access",
    f5Desc:
      "7 free days to test the product, share feedback and access the workflow early.",
    f6Title: "Multi-language",
    f6Desc: "FR / EN / AR / ES / 中文 — built for international teams.",

    pricingTitle: "Beta access",
    pricingSubtitle: "Try free for 7 days within beta usage limits. Paid plans are not yet available.",

    planBetaTitle: "Private beta",
    planBetaPrice: "€0 / 7 days",
    planBetaNote: "Free access with usage limits",
    planBetaB1: "Dashboard access",
    planBetaB2: "Creative analysis, data import and script generation (limited usage)",
    planBetaB3: "Priority feedback",

    planCreatorTitle: "Creator",
    planCreatorPrice: "Coming soon",
    planCreatorNote: "For creators who publish regularly",
    planCreatorB1: "Creator scripts",
    planCreatorB2: "Hook templates",
    planCreatorB3: "Simple workflow",

    planAgencyTitle: "Agency",
    planAgencyPrice: "Coming soon",
    planAgencyNote: "For agencies, freelancers and multi-client work",
    planAgencyB1: "Agency scripts and briefs",
    planAgencyB2: "Creative A/B tests",
    planAgencyB3: "Advanced workflow",

    pricingFootnote:
      "Plans will evolve based on beta feedback and real usage.",

    whoTitle: "Who is it for?",
    whoSubtitle: "UGC Growth is built for:",
    whoA: "UGC and social media agencies",
    whoB: "UGC creators and TikTok creators",
    whoC: "E-commerce brands",
    whoD: "Marketing freelancers and media buyers",

    premiumTitle: "Analysis you can examine",
    premiumSubtitle: "We distinguish observations, imported data, interpretations and unavailable information. No viral score or predicted performance.",
    premiumA: "Time-coded evidence",
    premiumB: "Visual rhythm: pixel changes, not attention",
    premiumC: "Recommendations to test",

    faqTitle: "FAQ",
    faqQ1: "Is the beta free?",
    faqA1:
      "Yes: 7 days with usage limits to keep the experience stable.",
    faqQ2: "Do I need to understand the technical side?",
    faqA2: "No. Import a creative, review observations and prepare your next tests.",
    faqQ3: "Is advertising data collected automatically?",
    faqA3: "No. Import a CSV from your ad platform and confirm the matching ad. Video measurements are not performance statistics.",

    feedbackTitle: "Beta feedback",
    feedbackSubtitle:
      "Help us improve UGC Growth: your feedback matters.",
    feedbackCTA: "Give feedback",

    footer: "© UGC GROWTH — Private beta",
    flow1Title: "Import → Analyze",
    flow1Desc: "Analyze video creatives using the data available from each source.",
    flow2Title: "Observe → Verify",
    flow2Desc: "Review evidence, timestamps and diagnostic limitations.",
    flow3Title: "Compare → Test",
    flow3Desc: "Import your data and prepare creative variants with KPIs to measure.",
    gateTitle: "Beta access",
    gateIntro: "Enter your email to continue to your UGC Growth workspace. The beta is free for 7 days, subject to usage limits.",
    gateEmail: "you@example.com",
    gateCancel: "Cancel",
    gateBusy: "Working…",
    gateSubmit: "Continue",
    gateInvalid: "Enter a valid email address.",
    gateFailure: "Unable to continue. Please try again.",
    gateUnknown: "Something went wrong. Please try again.",
  },

  ar: {
    navFeatures: "الميزات",
    navPricing: "دخول البيتا",
    navFAQ: "الأسئلة",
    navFeedback: "ملاحظات",
    navTerms: "الشروط",

    badge: "بيتا خاصة — 7 أيام مجانًا • ذكاء إعلاني متعدد القنوات",
    heroTitle: "حلّل إعلاناتك. راجع الأدلة. قرّر ما ستختبره.",
    heroSubtitle: "يساعد UGC Growth الوكالات ومشتري الإعلانات ومنشئي محتوى UGC على تحليل الإعلانات وفحص الأدلة المتاحة وربط الملاحظات ببيانات الأداء المستوردة.",

    ctaDashboard: "ابدأ مجانًا",
    ctaOffers: "استكشف الميزات",
    ctaTerms: "الشروط",

    featuresTitle: "من المحتوى الإعلاني إلى القرار",
    featuresSubtitle: "Meta وTikTok وInstagram وYouTube وملفات MP4 في مساحة تحليل واحدة. يعتمد الوصول إلى الوسائط على المصدر؛ قد يكون بعض الاستيراد جزئياً أو متعذراً خلال النسخة التجريبية.",

    f1Title: "تحليل متعدد الوسائط",
    f1Desc: "استكشف الافتتاحية والبنية والأساليب الإبداعية والدعوات إلى الإجراء والكلام واللقطات المتاحة. مشغل متزامن ورسم بياني مدرّج لتغير البكسلات عندما يسمح المصدر بذلك.",
    f2Title: "نصوص وموجزات إبداعية",
    f2Desc: "أنشئ نصوصاً وافتتاحيات ودعوات إلى الإجراء وقوائم لقطات وموجزات لاختباراتك القادمة.",
    f3Title: "الأدلة ومراجعة الجودة",
    f3Desc: "راجع مقتطفات المصادر والملاحظات وحدود التحليل. لا تضمن الأدلة صحة كل تفسير.",
    f4Title: "البيانات الإعلانية واختبارات A/B",
    f4Desc: "اربط ملف CSV للحملة بالمحتوى الصحيح، وراجع المؤشرات المتاحة واستورد القياسات الزمنية الفعلية. أعد نسخ A/B مع مؤشرات لقياسها دون توقع النتائج.",
    f5Title: "دخول بيتا خاص",
    f5Desc: "7 أيام مجانية لتجربة المنتج وإرسال الملاحظات.",
    f6Title: "متعدد اللغات",
    f6Desc: "FR / EN / AR / ES / 中文 — مناسب للفرق الدولية.",

    pricingTitle: "دخول البيتا",
    pricingSubtitle: "جرّب مجاناً لمدة 7 أيام ضمن حدود البيتا. الخطط المدفوعة غير متاحة بعد.",

    planBetaTitle: "بيتا خاصة",
    planBetaPrice: "0€ / 7 أيام",
    planBetaNote: "وصول مجاني ضمن حدود الاستخدام",
    planBetaB1: "دخول dashboard",
    planBetaB2: "تحليل المحتوى واستيراد البيانات وإنشاء النصوص (استخدام محدود)",
    planBetaB3: "ملاحظات أولوية",

    planCreatorTitle: "Creator",
    planCreatorPrice: "قريبًا",
    planCreatorNote: "للمبدعين الذين ينشرون بانتظام",
    planCreatorB1: "سكربتات Creator",
    planCreatorB2: "قوالب hooks",
    planCreatorB3: "Workflow بسيط",

    planAgencyTitle: "Agency",
    planAgencyPrice: "قريبًا",
    planAgencyNote: "للوكالات والفريلانسرز والعملاء المتعددين",
    planAgencyB1: "نصوص وموجزات للوكالات",
    planAgencyB2: "اختبارات A/B الإبداعية",
    planAgencyB3: "Workflow متقدم",

    pricingFootnote: "العروض ستتطور حسب ملاحظات البيتا والاستخدام الفعلي.",

    whoTitle: "لمن؟",
    whoSubtitle: "UGC Growth مناسب لـ:",
    whoA: "وكالات UGC والسوشيال ميديا",
    whoB: "صنّاع المحتوى وTikTok creators",
    whoC: "علامات التجارة الإلكترونية",
    whoD: "فريلانسرز التسويق وmedia buyers",

    premiumTitle: "تحليل يمكنك مراجعته",
    premiumSubtitle: "نفصل الملاحظات والبيانات المستوردة والتفسيرات والمعلومات غير المتاحة. لا درجات للانتشار ولا توقعات للأداء.",
    premiumA: "أدلة مرتبطة بالتوقيت",
    premiumB: "الإيقاع البصري: تغير البكسلات وليس الانتباه",
    premiumC: "توصيات للاختبار",

    faqTitle: "الأسئلة الشائعة",
    faqQ1: "هل البيتا مجانية؟",
    faqA1: "نعم: 7 أيام مع حدود استخدام للحفاظ على الاستقرار.",
    faqQ2: "هل أحتاج لفهم التقنية؟",
    faqA2: "لا. استورد إعلاناً وراجع الملاحظات وأعد اختباراتك القادمة.",
    faqQ3: "هل تُجمع البيانات الإعلانية تلقائياً؟",
    faqA3: "لا. استورد ملف CSV من منصة الإعلانات وأكّد الإعلان المطابق. قياسات الفيديو ليست إحصاءات الأداء.",

    feedbackTitle: "ملاحظات البيتا",
    feedbackSubtitle: "ساعدنا على تحسين UGC Growth.",
    feedbackCTA: "إرسال feedback",

    footer: "© UGC GROWTH — بيتا خاصة",
    flow1Title: "استيراد ثم تحليل",
    flow1Desc: "حلّل الفيديو وفق البيانات المتاحة لكل مصدر.",
    flow2Title: "ملاحظة ثم تحقق",
    flow2Desc: "راجع الأدلة والتوقيت وحدود التشخيص.",
    flow3Title: "مقارنة ثم اختبار",
    flow3Desc: "استورد بياناتك وأعد نسخاً بديلة مع مؤشرات لقياسها.",
    gateTitle: "الوصول إلى النسخة التجريبية",
    gateIntro: "أدخل بريدك الإلكتروني للانتقال إلى مساحة UGC Growth. النسخة التجريبية مجانية لمدة 7 أيام ضمن حدود الاستخدام.",
    gateEmail: "you@example.com",
    gateCancel: "إلغاء",
    gateBusy: "جارٍ المتابعة…",
    gateSubmit: "متابعة",
    gateInvalid: "أدخل عنوان بريد إلكتروني صالحاً.",
    gateFailure: "تعذرت المتابعة. حاول مرة أخرى.",
    gateUnknown: "حدث خطأ. حاول مرة أخرى.",
  },

  es: {
    navFeatures: "Funciones",
    navPricing: "Acceso beta",
    navFAQ: "FAQ",
    navFeedback: "Feedback",
    navTerms: "Términos",

    badge: "Beta privada — 7 días gratis • Inteligencia publicitaria multicanal",
    heroTitle: "Analiza tus anuncios. Verifica las pruebas. Decide qué probar.",
    heroSubtitle: "UGC Growth ayuda a agencias, media buyers y creadores UGC a analizar anuncios, examinar las pruebas disponibles y relacionar sus observaciones con datos de rendimiento importados.",

    ctaDashboard: "Probar gratis",
    ctaOffers: "Descubrir funciones",
    ctaTerms: "Términos",

    featuresTitle: "De la creatividad publicitaria a la decisión",
    featuresSubtitle: "Meta, TikTok, Instagram, YouTube y archivos MP4 en un espacio de análisis. El acceso a los medios depende de la fuente; algunas importaciones pueden ser parciales o estar bloqueadas durante la beta.",

    f1Title: "Análisis multimodal",
    f1Desc: "Explora la apertura, estructura, recursos creativos, CTA, diálogo y fotogramas disponibles. Reproducción sincronizable y gráfico graduado de cambios de píxeles cuando la fuente lo permite.",
    f2Title: "Guiones y briefs creativos",
    f2Desc: "Genera guiones, hooks, CTA, listas de planos y briefs para tus próximas pruebas.",
    f3Title: "Pruebas y control de calidad",
    f3Desc: "Consulta extractos, observaciones y límites del análisis. Las pruebas no garantizan que toda interpretación sea correcta.",
    f4Title: "Datos publicitarios y pruebas A/B",
    f4Desc: "Vincula un CSV de campaña con la creatividad correcta, consulta los indicadores disponibles e importa series temporales reales. Prepara variantes A/B con KPI que medir, sin predecir resultados.",
    f5Title: "Acceso beta privado",
    f5Desc:
      "7 días gratis para probar el producto, compartir feedback y acceder antes.",
    f6Title: "Multi-idioma",
    f6Desc:
      "FR / EN / AR / ES / 中文 — útil para equipos internacionales.",

    pricingTitle: "Acceso beta",
    pricingSubtitle: "Prueba gratis durante 7 días con límites de uso beta. Los planes de pago aún no están disponibles.",

    planBetaTitle: "Beta privada",
    planBetaPrice: "0€ / 7 días",
    planBetaNote: "Acceso gratuito con límites de uso",
    planBetaB1: "Acceso dashboard",
    planBetaB2: "Análisis creativo, importación de datos y generación de guiones (uso limitado)",
    planBetaB3: "Feedback prioritario",

    planCreatorTitle: "Creator",
    planCreatorPrice: "Próximamente",
    planCreatorNote: "Para creadores que publican regularmente",
    planCreatorB1: "Scripts Creator",
    planCreatorB2: "Templates de hooks",
    planCreatorB3: "Workflow simple",

    planAgencyTitle: "Agency",
    planAgencyPrice: "Próximamente",
    planAgencyNote: "Para agencias, freelancers y multi-clientes",
    planAgencyB1: "Guiones y briefs Agency",
    planAgencyB2: "Pruebas creativas A/B",
    planAgencyB3: "Workflow avanzado",

    pricingFootnote:
      "Las ofertas evolucionarán según el feedback beta y el uso real.",

    whoTitle: "¿Para quién?",
    whoSubtitle: "UGC Growth está pensado para:",
    whoA: "Agencias UGC y social media",
    whoB: "Creadores UGC y TikTok creators",
    whoC: "Marcas e-commerce",
    whoD: "Freelancers marketing y media buyers",

    premiumTitle: "Un análisis que puedes examinar",
    premiumSubtitle: "Distinguimos observaciones, datos importados, interpretaciones e información no disponible. Sin puntuación viral ni predicción de rendimiento.",
    premiumA: "Pruebas con marcas de tiempo",
    premiumB: "Ritmo visual: variación de píxeles, no atención",
    premiumC: "Recomendaciones para probar",

    faqTitle: "FAQ",
    faqQ1: "¿La beta es gratis?",
    faqA1: "Sí: 7 días con límites de uso para mantener estabilidad.",
    faqQ2: "¿Necesito entender la parte técnica?",
    faqA2: "No. Importa una creatividad, revisa las observaciones y prepara tus próximas pruebas.",
    faqQ3: "¿Los datos publicitarios se recopilan automáticamente?",
    faqA3: "No. Importa un CSV de la plataforma publicitaria y confirma el anuncio correspondiente. Las mediciones de vídeo no son estadísticas de rendimiento.",

    feedbackTitle: "Feedback beta",
    feedbackSubtitle: "Ayúdanos a mejorar UGC Growth.",
    feedbackCTA: "Dar feedback",

    footer: "© UGC GROWTH — Beta privada",
    flow1Title: "Importar → Analizar",
    flow1Desc: "Analiza vídeos según los datos accesibles de cada fuente.",
    flow2Title: "Observar → Verificar",
    flow2Desc: "Revisa las pruebas, marcas temporales y límites del diagnóstico.",
    flow3Title: "Comparar → Probar",
    flow3Desc: "Importa tus datos y prepara variantes con KPI que medir.",
    gateTitle: "Acceso beta",
    gateIntro: "Introduce tu correo para continuar a tu espacio de UGC Growth. La beta es gratuita durante 7 días, con límites de uso.",
    gateEmail: "tu@ejemplo.com",
    gateCancel: "Cancelar",
    gateBusy: "Procesando…",
    gateSubmit: "Continuar",
    gateInvalid: "Introduce un correo electrónico válido.",
    gateFailure: "No se pudo continuar. Inténtalo de nuevo.",
    gateUnknown: "Ha ocurrido un error. Inténtalo de nuevo.",
  },

  zh: {
    navFeatures: "功能",
    navPricing: "测试访问",
    navFAQ: "常见问题",
    navFeedback: "反馈",
    navTerms: "条款",

    badge: "私有测试版 — 免费 7 天 • 多渠道广告智能分析",
    heroTitle: "分析广告，核查证据，决定测试方向。",
    heroSubtitle: "UGC Growth 帮助代理机构、媒体投放人员和 UGC 创作者分析广告素材、检查可用证据，并结合导入的实际表现数据。",

    ctaDashboard: "免费开始",
    ctaOffers: "查看功能",
    ctaTerms: "条款",

    featuresTitle: "从广告素材到创意决策",
    featuresSubtitle: "Meta、TikTok、Instagram、YouTube 和 MP4 文件共用一个分析空间。媒体访问取决于来源；测试期间部分导入可能不完整或受阻。",

    f1Title: "多模态分析",
    f1Desc: "探索开场、结构、创意手法、行动号召、语音及可用画面。来源允许时提供同步播放及带刻度的像素变化图。",
    f2Title: "创意脚本与简报",
    f2Desc: "为后续测试生成脚本、开场、行动号召、镜头清单和创意简报。",
    f3Title: "证据与质量复核",
    f3Desc: "检查来源片段、观察结果及分析局限。证据不能保证每项解释都正确。",
    f4Title: "广告数据与 A/B 测试",
    f4Desc: "将广告活动 CSV 与正确的素材关联，查看可用指标并导入真实时间序列。准备 A/B 版本和待测 KPI，不预测结果。",
    f5Title: "私人测试访问",
    f5Desc: "免费 7 天测试产品并提交反馈。",
    f6Title: "多语言",
    f6Desc: "FR / EN / AR / ES / 中文 — 适合国际团队。",

    pricingTitle: "测试版访问",
    pricingSubtitle: "免费试用 7 天，受测试版使用限制。付费方案尚未开放。",

    planBetaTitle: "私人测试版",
    planBetaPrice: "€0 / 7 天",
    planBetaNote: "免费访问，受使用限制",
    planBetaB1: "Dashboard access",
    planBetaB2: "创意分析、数据导入与脚本生成（使用受限）",
    planBetaB3: "优先反馈",

    planCreatorTitle: "Creator",
    planCreatorPrice: "即将推出",
    planCreatorNote: "适合稳定发布的创作者",
    planCreatorB1: "Creator scripts",
    planCreatorB2: "Hook templates",
    planCreatorB3: "Simple workflow",

    planAgencyTitle: "Agency",
    planAgencyPrice: "即将推出",
    planAgencyNote: "适合机构、自由职业者和多客户管理",
    planAgencyB1: "Agency 脚本与简报",
    planAgencyB2: "Creative A/B tests",
    planAgencyB3: "Advanced workflow",

    pricingFootnote: "方案会根据测试反馈和真实使用情况调整。",

    whoTitle: "适合谁？",
    whoSubtitle: "UGC Growth 适合：",
    whoA: "UGC 和社媒机构",
    whoB: "UGC creators 和 TikTok creators",
    whoC: "电商品牌",
    whoD: "营销自由职业者和 media buyers",

    premiumTitle: "可核查的分析",
    premiumSubtitle: "区分观察事实、导入数据、解释和不可用信息。不提供病毒传播评分或预测表现。",
    premiumA: "带时间戳的证据",
    premiumB: "视觉节奏：像素变化而非注意力",
    premiumC: "待测试的建议",

    faqTitle: "常见问题",
    faqQ1: "测试版免费吗？",
    faqA1: "是的：免费 7 天，并带有使用限制以保证稳定。",
    faqQ2: "需要懂技术吗？",
    faqA2: "不需要。导入素材、查看观察结果并准备下一轮测试。",
    faqQ3: "广告数据会自动获取吗？",
    faqA3: "不会。请导入广告平台的 CSV 文件并确认对应广告。视频技术测量不代表广告表现。",

    feedbackTitle: "测试反馈",
    feedbackSubtitle: "帮助我们改进 UGC Growth。",
    feedbackCTA: "提交反馈",

    footer: "© UGC GROWTH — 私人测试版",
    flow1Title: "导入 → 分析",
    flow1Desc: "根据各来源可用的数据分析视频素材。",
    flow2Title: "观察 → 核查",
    flow2Desc: "查看证据、时间戳与诊断局限。",
    flow3Title: "对比 → 测试",
    flow3Desc: "导入数据并准备包含待测 KPI 的创意版本。",
    gateTitle: "测试版访问",
    gateIntro: "输入电子邮件以进入 UGC Growth 工作区。测试版免费试用 7 天，受使用限制。",
    gateEmail: "you@example.com",
    gateCancel: "取消",
    gateBusy: "处理中…",
    gateSubmit: "继续",
    gateInvalid: "请输入有效的电子邮件地址。",
    gateFailure: "无法继续，请重试。",
    gateUnknown: "发生错误，请重试。",
  },
};

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function Card({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="ugc-landing-card rounded-2xl border border-white/10 bg-white/5 p-6">
      <div className="ugc-card-title text-lg font-semibold">{title}</div>
      <div className="mt-3 text-white/70">{desc}</div>
    </div>
  );
}

function PlanCard({
  title,
  price,
  note,
  bullets,
  highlight,
}: {
  title: string;
  price: string;
  note: string;
  bullets: string[];
  highlight?: boolean;
}) {
  return (
    <div
      className={cx(
        "rounded-3xl border border-white/10 bg-white/5 p-7",
        highlight && "border-purple-500/30 bg-purple-500/10"
      )}
    >
      <div className="flex items-baseline justify-between gap-4">
        <div className="text-lg font-semibold">{title}</div>
        <div className="font-semibold text-purple-300">{price}</div>
      </div>
      <div className="mt-2 text-sm text-white/60">{note}</div>
      <ul className="mt-5 list-disc space-y-2 pl-5 text-white/80">
        {bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </div>
  );
}

function LangButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border px-3 py-1 text-xs transition",
        active
          ? "border-purple-500/40 bg-purple-500/20 text-white"
          : "border-white/10 bg-white/5 text-white/70 hover:border-white/20 hover:text-white"
      )}
    >
      {label}
    </button>
  );
}

export default function Landing() {
  const [lang, setLang] = useState<Lang>("fr");
  useEffect(()=>{const l=readPreferredLocale();setLang(l.startsWith("en-")?"en":l as Lang);},[]);
  function selectLanguage(l:Lang){const old=readPreferredLocale();savePreferredLocale(l==="en"?(old.startsWith("en-")?old:"en-US"):l);setLang(l);}
  const [showEmailGate, setShowEmailGate] = useState(false);
  const [betaEmail, setBetaEmail] = useState("");
  const [betaLoading, setBetaLoading] = useState(false);
  const [betaError, setBetaError] = useState("");
  const gate = useRef<HTMLDialogElement>(null);
  const gateTrigger = useRef<HTMLButtonElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const dialog = gate.current;
    if (!dialog) return;
    if (showEmailGate && !dialog.open) { dialog.showModal(); emailField.current?.focus(); }
    else if (!showEmailGate && dialog.open) dialog.close();
  }, [showEmailGate]);
  function closeGate() { if (betaLoading) return; gate.current?.close(); setShowEmailGate(false); setBetaError(""); setBetaEmail(""); gateTrigger.current?.focus(); }
  const emailLabel = {fr:"Adresse e-mail",en:"Email address",ar:"البريد الإلكتروني",es:"Correo electrónico",zh:"电子邮箱"}[lang];

  // UGC_LANDING_MULTILINGUAL_V190_FINAL
  const t = useMemo(() => dict[lang], [lang]);
  const isRTL = lang === "ar";

  const langLabel: Record<Lang, string> = {
    fr: "FR",
    en: "EN",
    ar: "AR",
    es: "ES",
    zh: "中文",
  };

  async function submitBetaAccess() {
    setBetaError("");

    if (!betaEmail.trim() || !betaEmail.includes("@")) {
      setBetaError(t.gateInvalid);
      return;
    }

    try {
      setBetaLoading(true);

      const r = await fetch("/api/welcome", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: betaEmail.trim() }),
        signal: AbortSignal.timeout(20000),
      });

      const data = await r.json();

      if (!r.ok || !data?.ok) {
        throw new Error(t.gateFailure);
      }

      window.location.href = "/dashboard";
    } catch (e: any) {
      setBetaError(t.gateUnknown);
    } finally {
      setBetaLoading(false);
    }
  }

  return (
    <main
      className="ugc-landing min-h-screen bg-black text-white"
      dir={isRTL ? "rtl" : "ltr"}
      lang={lang}
    >
      <header className="ugc-landing-header mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-sm font-bold text-white" aria-hidden="true">UG</div>
          <div className="leading-tight">
            <div className="font-bold tracking-tight">UGC Growth</div>
            <div className="text-xs text-white/60">{t.planBetaTitle}</div>
          </div>
        </div>

        <nav aria-label={t.navFeatures} className="hidden items-center gap-4 text-sm md:flex">
          <a href="#features" className="inline-flex min-h-11 items-center text-white/70 hover:text-white">
            {t.navFeatures}
          </a>
          <a href="#pricing" className="inline-flex min-h-11 items-center text-white/70 hover:text-white">
            {t.navPricing}
          </a>
          <a href="#faq" className="inline-flex min-h-11 items-center text-white/70 hover:text-white">
            {t.navFAQ}
          </a>
          <Link href="/feedback" className="inline-flex min-h-11 items-center text-white/70 hover:text-white">
            {t.navFeedback}
          </Link>
          <Link href="/terms" className="inline-flex min-h-11 items-center text-white/70 hover:text-white">
            {t.navTerms}
          </Link>
        </nav>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(langLabel) as Lang[]).map((l) => (
            <LangButton
              key={l}
              active={l === lang}
              label={langLabel[l]}
              onClick={() => selectLanguage(l)}
            />
          ))}
          <ThemeToggle language={lang} />
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-6 md:py-12">
        <div className="ugc-landing-hero rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-10 md:p-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-4 py-2 text-xs text-white/80">
            <span className="h-2 w-2 rounded-full bg-purple-500" />
            {t.badge}
          </div>

          <h1 className="mt-6 max-w-4xl text-4xl font-bold leading-[1.08] tracking-[-0.045em] md:text-[58px]">
            {t.heroTitle}
          </h1>

          <p className="mt-5 max-w-3xl text-base leading-7 text-white/70 md:text-lg md:leading-8">
            {t.heroSubtitle}
          </p>

          <div className="mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <button
              ref={gateTrigger}
              type="button"
              aria-haspopup="dialog"
              onClick={() => setShowEmailGate(true)}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700"
            >
              {t.ctaDashboard}
            </button>

            <a
              href="#features"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-center font-semibold text-white/90 hover:border-white/25"
            >
              {t.ctaOffers}
            </a>

          </div>

          <LandingCreativeCarousel lang={lang} />

          <div className="ugc-landing-workflow mt-10 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <div className="font-semibold">{t.flow1Title}</div>
              <div className="mt-2 text-sm text-white/70">
                {t.flow1Desc}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <div className="font-semibold">{t.flow2Title}</div>
              <div className="mt-2 text-sm text-white/70">
                {t.flow2Desc}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <div className="font-semibold">{t.flow3Title}</div>
              <div className="mt-2 text-sm text-white/70">
                {t.flow3Desc}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-bold md:text-4xl">{t.featuresTitle}</h2>
        <p className="mt-3 text-white/70">{t.featuresSubtitle}</p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Card title={t.f1Title} desc={t.f1Desc} />
          <Card title={t.f2Title} desc={t.f2Desc} />
          <Card title={t.f3Title} desc={t.f3Desc} />
          <Card title={t.f4Title} desc={t.f4Desc} />
          <Card title={t.f5Title} desc={t.f5Desc} />
          <Card title={t.f6Title} desc={t.f6Desc} />
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-bold md:text-4xl">{t.pricingTitle}</h2>
        <p className="mt-3 text-white/70">{t.pricingSubtitle}</p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <PlanCard
            title={t.planBetaTitle}
            price={t.planBetaPrice}
            note={t.planBetaNote}
            bullets={[t.planBetaB1, t.planBetaB2, t.planBetaB3]}
            highlight
          />
          <PlanCard
            title={t.planCreatorTitle}
            price={t.planCreatorPrice}
            note={t.planCreatorNote}
            bullets={[t.planCreatorB1, t.planCreatorB2, t.planCreatorB3]}
          />
          <PlanCard
            title={t.planAgencyTitle}
            price={t.planAgencyPrice}
            note={t.planAgencyNote}
            bullets={[t.planAgencyB1, t.planAgencyB2, t.planAgencyB3]}
          />
        </div>

        <div className="mt-6 text-sm text-white/60">{t.pricingFootnote}</div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-10">
          <h2 className="text-3xl font-bold">{t.whoTitle}</h2>
          <p className="mt-3 text-white/70">{t.whoSubtitle}</p>
          <ul className="mt-6 grid list-disc gap-3 pl-5 text-white/80 md:grid-cols-2">
            <li>{t.whoA}</li>
            <li>{t.whoB}</li>
            <li>{t.whoC}</li>
            <li>{t.whoD}</li>
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="rounded-3xl border border-purple-500/20 bg-purple-500/10 p-10">
          <h2 className="text-3xl font-bold">{t.premiumTitle}</h2>
          <p className="mt-3 text-white/70">{t.premiumSubtitle}</p>
          <ul className="mt-6 grid list-disc gap-3 pl-5 text-white/90 md:grid-cols-3">
            <li>{t.premiumA}</li>
            <li>{t.premiumB}</li>
            <li>{t.premiumC}</li>
          </ul>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-bold md:text-4xl">{t.faqTitle}</h2>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Card title={t.faqQ1} desc={t.faqA1} />
          <Card title={t.faqQ2} desc={t.faqA2} />
          <Card title={t.faqQ3} desc={t.faqA3} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-white/5 p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-2xl font-bold">{t.feedbackTitle}</h3>
            <p className="mt-2 text-white/70">{t.feedbackSubtitle}</p>
          </div>
          <Link
            href="/feedback"
            className="inline-flex justify-center rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700"
          >
            {t.feedbackCTA}
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-10 text-sm text-white/60 md:flex-row md:items-center md:justify-between">
          <div>{t.footer}</div>
          <div className="flex gap-4">
            <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-white">
              {t.navTerms}
            </Link>
            <Link href="/feedback" className="hover:text-white">
              {t.navFeedback}
            </Link>
          </div>
        </div>
      </footer>

      <dialog ref={gate} aria-labelledby="gate-title" aria-describedby="gate-intro" onCancel={event => {event.preventDefault(); closeGate();}} onClose={() => setShowEmailGate(false)}
        className="ugc-dialog fixed inset-0 m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-[#111118] p-6 text-white shadow-2xl">
        <h2 id="gate-title" className="text-2xl font-bold">{t.gateTitle}</h2>
        <p id="gate-intro" className="mt-2 text-sm leading-6 text-white/70">{t.gateIntro}</p>
        <form className="mt-5 space-y-4" aria-busy={betaLoading} onSubmit={event => {event.preventDefault(); void submitBetaAccess();}}>
          <label htmlFor="beta-email" className="block text-sm font-semibold text-white/80">{emailLabel}</label>
          <input ref={emailField} id="beta-email" type="email" autoComplete="email" required placeholder={t.gateEmail} dir="ltr" value={betaEmail} disabled={betaLoading}
            aria-invalid={Boolean(betaError)} aria-describedby={betaError ? "gate-error" : undefined}
            onChange={event => {setBetaEmail(event.target.value); setBetaError("");}}
            className="min-h-12 w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 outline-none focus:border-white/40"/>
          {betaError && <p id="gate-error" role="alert" className="text-sm text-red-400">{betaError}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={betaLoading} onClick={closeGate} className="min-h-12 flex-1 rounded-xl border border-white/15 px-4 py-3 text-white/80 hover:border-white/30 disabled:opacity-60">{t.gateCancel}</button>
            <button type="submit" disabled={betaLoading} className="min-h-12 flex-1 rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white hover:bg-violet-500 disabled:opacity-60">{betaLoading ? t.gateBusy : t.gateSubmit}</button>
          </div>
          <Link href="/terms" className="inline-flex min-h-10 items-center text-xs text-white/65 underline">{t.ctaTerms}</Link>
        </form>
      </dialog>
    </main>
  );
}
