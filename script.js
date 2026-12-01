// Elements used by animations, the shared header, and the inquiry form.
const animatedElements = document.querySelectorAll(".fade-up");
const siteHeader = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const mobileMenuLinks = document.querySelectorAll(".mobile-menu a");
const currentNavLinks = document.querySelectorAll(".site-nav__link, .mobile-menu__link, .footer-links a");
const propertyContactForm = document.querySelector("[data-property-contact]");

document.documentElement.classList.add("js-enabled");

// Give the policy text word boundaries in browsers without Japanese phrase wrapping.
const preparePolicyWrapping = () => {
  const policy = document.querySelector(".policy-content");
  if (!policy || CSS.supports("word-break", "auto-phrase") || typeof Intl.Segmenter !== "function") {
    return;
  }

  const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
  const particles = /^(?:[はがをにへでともやのし]|から|まで|より|など|について|により|する|すると|して|した|され|ます|です|ない|いただく|いただき|ください|作り)$/u;
  const joinsNext = /^(?:[おご]|および|または|ならびに)$/u;
  const sameWriting = /[\p{Script=Han}々\d][\p{Script=Han}々\d]|[\p{Script=Katakana}ー][\p{Script=Katakana}ー]|[\p{Script=Hiragana}][\p{Script=Hiragana}]/u;
  const numberBoundary = /\d[.,:-]|[.,:-]\d/u;
  const startsPhrase = /^(?:[おご]|もの$)/u;
  const canWrapBetween = (previous, next) => {
    const boundary = previous.match(/.$/u)?.[0] + next.match(/^./u)?.[0];
    return !/\s$/.test(previous) && !/^\s/.test(next) &&
      !/[\p{Ps}\p{Pi}]$/u.test(previous) &&
      !/^[\p{Pe}\p{Pf}、。・：；！？…％]/u.test(next) &&
      !joinsNext.test(previous) &&
      !numberBoundary.test(boundary) &&
      (!sameWriting.test(boundary) || startsPhrase.test(next)) &&
      !(particles.test(next) && /[\p{Letter}\p{Number}\p{Pe}\p{Pf}]$/u.test(previous));
  };

  const blocks = [...policy.querySelectorAll("h2, p")];
  const introduction = policy.closest("main")?.querySelector(".subpage-hero__lead");
  if (introduction) {
    blocks.push(introduction);
  }
  const wrapBlock = (block) => {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.data.trim()) {
        nodes.push(node);
      }
    }

    for (const node of nodes) {
      const words = Array.from(segmenter.segment(node.data));
      const fragment = document.createDocumentFragment();
      let start = 0;
      for (let i = 1; i < words.length; i += 1) {
        const word = words[i];
        if (canWrapBetween(words[i - 1].segment, word.segment)) {
          fragment.append(node.data.slice(start, word.index));
          const breakPoint = document.createElement("wbr");
          breakPoint.className = "policy-wrap-point";
          fragment.append(breakPoint);
          start = word.index;
        }
      }
      if (start > 0) {
        fragment.append(node.data.slice(start));
        node.replaceWith(fragment);
      }
    }
    block.classList.add("policy-word-wrap");
  };

  const phone = window.matchMedia("(max-width: 767.98px)");
  let wrapped = false;
  const updateWrapping = () => {
    if (phone.matches === wrapped) {
      return;
    }

    wrapped = phone.matches;
    if (wrapped) {
      blocks.forEach(wrapBlock);
      return;
    }

    blocks.forEach((block) => {
      block.querySelectorAll(".policy-wrap-point").forEach((point) => point.remove());
      block.normalize();
      block.classList.remove("policy-word-wrap");
    });
  };

  phone.addEventListener("change", updateWrapping);
  if (phone.matches) {
    updateWrapping();
  }
};

preparePolicyWrapping();

// Fade-up helper used by IntersectionObserver and fallback checks.
const showElement = (element) => {
  element.classList.add("is-visible");
};

const revealVisibleElements = () => {
  animatedElements.forEach((element) => {
    const rect = element.getBoundingClientRect();
    const isVisible =
      rect.top < window.innerHeight * 0.92 && rect.bottom > window.innerHeight * 0.08;

    if (isVisible) {
      showElement(element);
    }
  });
};

const updateHeaderState = () => {
  if (!siteHeader) {
    return;
  }

  siteHeader.classList.toggle("is-scrolled", window.scrollY > 24);
};

// Keep the active navigation underline aligned with the current page or section.
const getPageName = (pathname) => pathname.split("/").pop() || "index.html";

const isCurrentNavigationLink = (link) => {
  const href = link.getAttribute("href");

  if (!href) {
    return false;
  }

  const linkUrl = new URL(href, window.location.href);
  const currentPage = getPageName(window.location.pathname);
  const linkPage = getPageName(linkUrl.pathname);

  if (linkPage !== currentPage) {
    return false;
  }

  if (currentPage === "company.html") {
    return window.location.hash === "#access" ? linkUrl.hash === "#access" : linkUrl.hash !== "#access";
  }

  if (currentPage === "index.html") {
    const currentHash = window.location.hash || "#top";
    return linkUrl.hash === currentHash || (currentHash === "#top" && linkUrl.hash === "");
  }

  return linkUrl.hash === "";
};

const updateCurrentNavigation = () => {
  currentNavLinks.forEach((link) => {
    if (isCurrentNavigationLink(link)) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
};

// Mobile menu state: visual class plus accessibility attributes.
const setMobileMenuState = (isOpen) => {
  if (!siteHeader || !menuToggle) {
    return;
  }

  siteHeader.classList.toggle("is-menu-open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "メニューを閉じる" : "メニューを開く");

  if (mobileMenu) {
    mobileMenu.setAttribute("aria-hidden", String(!isOpen));
  }

  mobileMenuLinks.forEach((link) => {
    if (window.innerWidth <= 768 && !isOpen) {
      link.setAttribute("tabindex", "-1");
    } else {
      link.removeAttribute("tabindex");
    }
  });
};

const closeMobileMenu = () => {
  setMobileMenuState(false);
};

const toggleMobileMenu = () => {
  if (!siteHeader || !menuToggle) {
    return;
  }

  setMobileMenuState(!siteHeader.classList.contains("is-menu-open"));
};

propertyContactForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  const status = form.querySelector("[data-form-status]");
  const unavailable = "送信できませんでした。時間をおいてもう一度お試しください。";
  const unavailableStatus = unavailable.replace("。時間を", "。\n時間を");

  if (submitButton.disabled) {
    return;
  }

  const body = new URLSearchParams(new FormData(form));
  submitButton.disabled = true;
  status.textContent = "送信中です…";

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body,
    });
    const result = await response.json();
    if (typeof result?.message !== "string") {
      status.textContent = unavailableStatus;
      return;
    }

    if (response.ok) {
      form.reset();
    }
    status.textContent = result.message === unavailable ? unavailableStatus : result.message;
  } catch {
    status.textContent = unavailableStatus;
  } finally {
    submitButton.disabled = false;
  }
});

if ("IntersectionObserver" in window) {
  // Reveal sections once as they enter the viewport.
  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        showElement(entry.target);
        currentObserver.unobserve(entry.target);
      });
    },
    {
      root: null,
      rootMargin: "0px 0px -12% 0px",
      threshold: 0.14,
    }
  );

  animatedElements.forEach((element) => observer.observe(element));
  window.addEventListener("load", () => {
    requestAnimationFrame(revealVisibleElements);
  });
  window.addEventListener("hashchange", () => {
    requestAnimationFrame(revealVisibleElements);
  });
  setTimeout(revealVisibleElements, 250);
} else {
  animatedElements.forEach(showElement);
}

// Header state and global event handlers.
const hero = document.querySelector(".hero");
const slides = hero?.querySelectorAll(".hero__slide");
const controls = hero?.querySelector(".hero__controls");

if (slides?.length === 2 && controls) {
  // スマートフォン用FVの切り替え幅は、CSSと画像の先読み設定に合わせる。
  const mobile = window.matchMedia("(max-width: 767.98px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dots = controls.querySelectorAll("[data-slide-index]");
  const playback = controls.querySelector(".hero__playback");
  let currentSlide = 0;
  let paused = reducedMotion.matches;
  let inView = true;
  let imagesReady = false;
  let loading = false;
  let focusPaused = false;
  let timer;

  const showSlide = (index) => {
    currentSlide = index;
    slides.forEach((slide, i) => slide.classList.toggle("is-active", i === index));
    dots.forEach((dot, i) => dot.setAttribute("aria-pressed", String(i === index)));
  };

  const updateTimer = () => {
    window.clearTimeout(timer);
    const label = paused ? "自動切り替えを再生" : "自動切り替えを一時停止";
    playback.setAttribute("aria-label", label);
    playback.title = label;
    playback.firstElementChild.textContent = paused ? "▶" : "Ⅱ";
    if (mobile.matches && imagesReady && !paused && inView && !document.hidden &&
        !focusPaused) {
      const advance = () => {
        showSlide(1 - currentSlide);
        timer = window.setTimeout(advance, 2500 + (reducedMotion.matches ? 0 : 800));
      };
      timer = window.setTimeout(advance, 2500);
    }
  };

  // Decode both pictures before enabling transitions so a slow connection never shows a blank slide.
  const prepareImages = async () => {
    if (!mobile.matches || loading || imagesReady) return;
    loading = true;
    try {
      await Promise.all(["itoshima", "fukuoka"].map(async (name) => {
        const picture = new Image();
        picture.src = new URL(`./assets/FV_sp_${name}.jpg`, document.baseURI).href;
        await picture.decode();
      }));
      imagesReady = true;
      controls.hidden = false;
    } catch {
      // The first CSS background remains usable without slideshow controls.
    } finally {
      loading = false;
      updateTimer();
    }
  };

  dots.forEach((dot, index) => dot.addEventListener("click", () => {
    showSlide(index);
    paused = true;
    updateTimer();
  }));
  playback.addEventListener("click", () => {
    paused = !paused;
    focusPaused = false;
    updateTimer();
  });
  controls.addEventListener("focusin", () => {
    focusPaused = true;
    updateTimer();
  });
  controls.addEventListener("focusout", () => window.setTimeout(() => {
    focusPaused = controls.contains(document.activeElement);
    updateTimer();
  }, 0));
  document.addEventListener("visibilitychange", updateTimer);
  mobile.addEventListener("change", () => {
    prepareImages();
    updateTimer();
  });
  reducedMotion.addEventListener("change", () => {
    paused = reducedMotion.matches;
    updateTimer();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateTimer();
    }).observe(hero);
  }
  prepareImages();
}

updateHeaderState();
updateCurrentNavigation();
setMobileMenuState(false);
window.addEventListener("scroll", updateHeaderState, { passive: true });
window.addEventListener("hashchange", updateCurrentNavigation);

if (menuToggle) {
  menuToggle.addEventListener("click", toggleMobileMenu);
}

mobileMenuLinks.forEach((link) => {
  link.addEventListener("click", closeMobileMenu);
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMobileMenu();
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 768) {
    closeMobileMenu();
  } else if (!siteHeader?.classList.contains("is-menu-open")) {
    setMobileMenuState(false);
  }
});
