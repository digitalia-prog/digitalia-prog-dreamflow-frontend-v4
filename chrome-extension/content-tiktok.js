(() => {
  "use strict";

  const VERSION = "tiktok-v190-check-card-1";
  const APP_URL = "https://www.ugcgrowth.io";
  const BUTTON_CLASS = "ugc-growth-analyze-button";
  const WRAPPER_CLASS = "ugc-growth-button-wrapper";
  const CARD_MARKER = "data-ugc-growth-tiktok-ready";

  function cleanText(value) {
    return String(value || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }

  function encodePayload(data) {
    const json = JSON.stringify(data);
    return window.btoa(
      encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      )
    );
  }

  function isUsableMediaUrl(value) {
    if (!value) return false;

    try {
      const url = new URL(value, window.location.href);
      if (!["http:", "https:"].includes(url.protocol)) return false;

      const host = url.hostname.toLowerCase();
      const path = url.pathname.toLowerCase();

      if (
        path.includes("avatar") ||
        path.includes("icon") ||
        path.includes("logo") ||
        path.endsWith(".svg")
      ) {
        return false;
      }

      return Boolean(host);
    } catch {
      return false;
    }
  }

  function firstSrcsetUrl(value) {
    const items = String(value || "")
      .split(",")
      .map((part) => part.trim().split(/\s+/)[0])
      .filter(Boolean);

    return items.find(isUsableMediaUrl) || "";
  }

  function cssBackgroundUrl(element) {
    try {
      const background = window.getComputedStyle(element).backgroundImage || "";
      const match = background.match(/url\((['"]?)(.*?)\1\)/i);
      const url = match?.[2] || "";
      return isUsableMediaUrl(url) ? url : "";
    } catch {
      return "";
    }
  }

  // Un lien de publication individuel est une preuve de type, pas une miniature CDN.
  function postType(raw) {
    if (!raw) return "";
    try {
      const u = new URL(raw, window.location.href);
      if (u.hostname !== "tiktok.com" && !u.hostname.endsWith(".tiktok.com")) return "";
      const m = u.pathname.match(/^\/@[^/]+\/(video|photo)\/\d+\/?$/);
      return m?.[1] || "";
    } catch { return ""; }
  }

  function individualPost(container) {
    const links = Array.from(container.querySelectorAll("a[href]"))
      .map(a => a.href).filter(postType);
    const unique = [...new Set(links.map(raw => { const u = new URL(raw); return u.origin + u.pathname.replace(/\/$/, ""); }))];
    if (unique.length === 1) return unique[0];
    if (unique.length > 1) return "";
    return postType(window.location.href) ? window.location.href : "";
  }

  function imageLike(raw) {
    try { return /\.(?:avif|png|jpe?g|gif|webp)(?:$|[?#])|photomode-zoomcover/i.test(new URL(raw, window.location.href).href); }
    catch { return false; }
  }

  function findCreativeMedia(container) {
    const candidates = [];

    function add(url, type, score) {
      if (!isUsableMediaUrl(url)) return;
      candidates.push({ url, type, score });
    }

    for (const video of container.querySelectorAll("video")) {
      const rect = video.getBoundingClientRect();
      const area = Math.max(1, rect.width * rect.height);

      const videoUrls = [
        video.currentSrc,
        video.src,
        video.getAttribute("src"),
        video.querySelector("source")?.src,
        video.querySelector("source")?.getAttribute("src"),
      ];

      for (const url of videoUrls) {
        if (!imageLike(url)) add(url, "video", area + 1000000);
      }

      add(video.poster || video.getAttribute("poster"), "image", area + 700000);
    }

    for (const image of container.querySelectorAll("img")) {
      const rect = image.getBoundingClientRect();
      const width = image.naturalWidth || rect.width || image.width || 0;
      const height = image.naturalHeight || rect.height || image.height || 0;
      const area = width * height;

      if (width < 100 || height < 100) continue;

      const urls = [
        image.currentSrc,
        image.src,
        image.getAttribute("src"),
        image.getAttribute("data-src"),
        image.getAttribute("data-original"),
        firstSrcsetUrl(image.getAttribute("srcset")),
        firstSrcsetUrl(image.getAttribute("data-srcset")),
      ];

      for (const url of urls) {
        add(url, "image", area);
      }
    }

    const descendants = Array.from(container.querySelectorAll("*")).slice(0, 400);
    for (const element of descendants) {
      if (!(element instanceof HTMLElement)) continue;

      const rect = element.getBoundingClientRect();
      if (rect.width < 120 || rect.height < 120) continue;

      const url = cssBackgroundUrl(element);
      if (url) add(url, "image", rect.width * rect.height + 300000);
    }

    candidates.sort((a, b) => b.score - a.score);
    // A video poster is not a static ad. Keep source type even without a URL.
    const video = candidates.find(c => c.type === "video");
    const poster = Array.from(container.querySelectorAll("video"))
      .map(v => v.poster || v.getAttribute("poster") || "")
      .find(isUsableMediaUrl) || "";
    const post = individualPost(container);
    const kind = postType(post);
    const image = candidates.find(c => c.type === "image");
    if (kind === "photo" && container.querySelector("video")) return {url: "", type: "unknown", poster: image?.url || poster, sourceUrl: post};
    if (video) return { url: video.url, type: "video", poster, sourceUrl: post };
    if (container.querySelector("video") || kind === "video") return { url: "", type: "video", poster: poster || image?.url || "", sourceUrl: post };
    if (kind === "photo" && image) return { url: image.url, type: "image", sourceUrl: post };
    // Une carte sans fichier vidéo ni preuve de publication photo reste indéterminée.
    return { url: "", type: "unknown", poster: image?.url || "", sourceUrl: post };
  }

  function findCreativeUrl(container) {
    return findCreativeMedia(container).url;
  }

  function extractText(container) {
    const clone = container.cloneNode(true);
    if (!(clone instanceof HTMLElement)) return "";
    clone.querySelectorAll(`.${BUTTON_CLASS}, .${WRAPPER_CLASS}, script, style, svg`)
      .forEach((el) => el.remove());
    return cleanText(clone.innerText).slice(0, 8000);
  }

  function findAdvertiserName(container) {
    const selectors = ['[class*="author"]','[class*="advertiser"]','[class*="account"]','[class*="username"]'];
    for (const selector of selectors) {
      const text = cleanText(container.querySelector(selector)?.textContent);
      if (text && text.length >= 2 && text.length <= 120) return text;
    }
    return "";
  }

  function findCallToAction(container) {
    const ctas = [
      "shop now","learn more","sign up","download","buy now","order now","book now",
      "acheter","en savoir plus","s'inscrire","télécharger","commander","réserver"
    ];
    for (const el of container.querySelectorAll('button, a, [role="button"]')) {
      const text = cleanText(el.textContent);
      const lower = text.toLowerCase();
      if (text && text.length <= 60 && ctas.some((cta) => lower === cta || lower.includes(cta))) {
        return text;
      }
    }
    return "";
  }

  function extractAdData(container) {
    const creative = findCreativeMedia(container);

    return {
      sourcePlatform: "tiktok",
      platform: "tiktok",
      source: "extension",
      sourceUrl: creative.sourceUrl || window.location.href,
      advertiserName: findAdvertiserName(container),
      adText: extractText(container),
      callToAction: findCallToAction(container),
      landingPage: "",
      creativeUrl: creative.url,
      posterUrl: creative.poster || "",
      creativeType: creative.type,
      capturedAt: new Date().toISOString()
    };
  }

  function openInUgcGrowth(adData) {
    const params = new URLSearchParams({
      source: "extension",
      platform: "tiktok",
      payload: encodePayload(adData)
    });
    window.open(`${APP_URL}/dashboard/import-ad?${params.toString()}`, "_blank");
  }

  function createButton(container) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = BUTTON_CLASS;
    button.textContent = "✦ Analyser avec UGC Growth";
    const original = button.textContent;
    let pending = false;
    function inspectCard() {
      const videos = Array.from(container.querySelectorAll("video"));
      if (videos.length > 1) return "Plusieurs vidéos · ouvrez See analytics";
      const grid = /see analytics|view analytics|voir les analyses/i.test(container.innerText);
      const data = extractAdData(container);
      const v = videos[0];
      if (v) {
        const rect = v.getBoundingClientRect();
        if (!rect.width || !rect.height || v.error || v.readyState < 2)
          return "Lancez la vidéo sur cette carte";
        if (v.currentSrc) {
          if (!/^https?:/i.test(v.currentSrc) || !isUsableMediaUrl(v.currentSrc) || imageLike(v.currentSrc)) {
            if (postType(data.sourceUrl) !== "video") return "Source non transférable · voir les détails";
            data.creativeUrl = "";
          } else data.creativeUrl = v.currentSrc;
          data.creativeType = "video";
        }
      }
      if (data.creativeType === "unknown" || (!data.creativeUrl && postType(data.sourceUrl) !== "video"))
        return "Lancez la vidéo ou ouvrez See analytics";
      if (grid && /CTR/i.test(data.adText) && /budget/i.test(data.adText)) data.adText = "";
      return data;
    }
    button.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (pending) return;
      pending = true;
      const startPage = location.href;
      const startText = extractText(container);
      try {
        for (let i = 0; i <= 24; i++) {
          if (!button.isConnected || !container.contains(button) || location.href !== startPage) return;
          const result = inspectCard();
          if (typeof result !== "string") {
            if (i && extractText(container) !== startText) {
              button.textContent = "Carte modifiée · cliquez pour vérifier";
              return;
            }
            if (i && navigator.userActivation?.isActive !== true) {
              button.textContent = "Vidéo prête · cliquez pour analyser";
              return;
            }
            button.textContent = original;
            openInUgcGrowth(result);
            return;
          }
          if (button.textContent !== result) button.textContent = result;
          if (i < 24) await new Promise(resolve => setTimeout(resolve, 250));
        }
      } catch {
        button.textContent = "Rechargez TikTok puis réessayez";
      } finally { pending = false; }
    });

    return button;
  }

  function candidateCards() {
    const found = [];
    const seen = new Set();

    function addCard(card) {
      if (!(card instanceof HTMLElement)) return;
      if (seen.has(card)) return;
      if (card.closest(`.${WRAPPER_CLASS}`)) return;

      const rect = card.getBoundingClientRect();
      if (rect.width < 180 || rect.height < 220) return;
      if (!card.querySelector("video, img")) return;

      seen.add(card);
      found.push(card);
    }

    const actions = Array.from(
      document.querySelectorAll('button, a, [role="button"]')
    );

    for (const action of actions) {
      const label = cleanText(action.textContent).toLowerCase();
      const analytics =
        label.includes("see analytics") ||
        label.includes("view analytics") ||
        label.includes("voir les analyses") ||
        label.includes("voir l'analyse") ||
        label.includes("analytics");

      if (!analytics) continue;

      let current = action.parentElement;
      let depth = 0;
      let best = null;

      while (
        current instanceof HTMLElement &&
        current !== document.body &&
        depth < 10
      ) {
        const rect = current.getBoundingClientRect();
        const hasMedia = Boolean(current.querySelector("video, img"));
        const text = cleanText(current.innerText);

        if (
          hasMedia &&
          rect.width >= 180 &&
          rect.height >= 220 &&
          text.length >= 5
        ) {
          best = current;
          if (rect.width <= 650 && rect.height <= 1100) break;
        }

        current = current.parentElement;
        depth += 1;
      }

      if (best) addCard(best);
    }

    if (found.length === 0) {
      for (const media of document.querySelectorAll("video, img")) {
        let current = media.parentElement;
        let depth = 0;
        let best = null;

        while (
          current instanceof HTMLElement &&
          current !== document.body &&
          depth < 9
        ) {
          const rect = current.getBoundingClientRect();
          const text = cleanText(current.innerText);

          if (
            rect.width >= 180 &&
            rect.width <= 650 &&
            rect.height >= 220 &&
            rect.height <= 1100 &&
            text.length >= 5
          ) {
            best = current;
          }

          current = current.parentElement;
          depth += 1;
        }

        if (best) addCard(best);
      }
    }

    document.documentElement.setAttribute(
      "data-ugc-growth-tiktok-loaded",
      "true"
    );

    console.log(
      `[UGC Growth ${VERSION}] Détection TikTok: ${found.length} carte(s) candidate(s).`
    );

    return found.slice(0, 100);
  }

  function inject() {
    let added = 0;
    for (const card of candidateCards()) {
      if (card.hasAttribute(CARD_MARKER) || card.querySelector(`.${BUTTON_CLASS}`)) continue;

      const wrapper = document.createElement("div");
      wrapper.className = WRAPPER_CLASS;
      wrapper.appendChild(createButton(card));
      card.setAttribute(CARD_MARKER, "true");
      card.insertBefore(wrapper, card.firstChild);
      added += 1;
    }

    if (added) {
      console.log(`[UGC Growth ${VERSION}] ${added} bouton(s) TikTok ajouté(s).`);
    }
  }

  let timer = null;
  function schedule() {
    if (timer !== null) return;
    timer = window.setTimeout(() => {
      timer = null;
      window.requestAnimationFrame(inject);
    }, 250);
  }

  console.log(`[UGC Growth ${VERSION}] Script chargé.`);
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("load", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  schedule();
})();
