/* =========================================================
   TRÍADE L.A.B. — Link Page Scripts
   - Animated tech / triangular network background
   - Cursor-following glow
   - Theme toggle (persisted via localStorage)
   - Fade-in reveal on load / scroll
   - Ripple feedback on link cards
   ========================================================= */

(() => {
  "use strict";

  /* -----------------------------------------------------
     Footer year
  ----------------------------------------------------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* -----------------------------------------------------
     Theme toggle
  ----------------------------------------------------- */
  const THEME_KEY = "triade-theme";
  const root = document.body;
  const toggleBtn = document.getElementById("themeToggle");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#eef2fb" : "#04050a");
  }

  function getPreferredTheme() {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "dark" || stored === "light") return stored;
    return "dark"; // dark is the default identity of Tríade L.A.B.
  }

  applyTheme(getPreferredTheme());

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = current === "light" ? "dark" : "light";
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {
        /* localStorage unavailable — ignore silently */
      }
    });
  }

  /* -----------------------------------------------------
     Reveal on load / scroll
  ----------------------------------------------------- */
  const animatedEls = document.querySelectorAll("[data-animate], .link-card");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    animatedEls.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i * 70, 420)}ms`;
      observer.observe(el);
    });
  } else {
    animatedEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* -----------------------------------------------------
     Cursor-following glow (desktop / pointer devices)
  ----------------------------------------------------- */
  const glow = document.getElementById("cursorGlow");
  const supportsHover = window.matchMedia("(hover: hover)").matches;

  if (glow && supportsHover) {
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let raf = null;

    window.addEventListener("mousemove", (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      glow.style.opacity = "1";
      if (!raf) raf = requestAnimationFrame(animateGlow);
    });

    window.addEventListener("mouseleave", () => {
      glow.style.opacity = "0";
    });

    function animateGlow() {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      glow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;

      if (Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5) {
        raf = requestAnimationFrame(animateGlow);
      } else {
        raf = null;
      }
    }
  }

  /* -----------------------------------------------------
     Link card sheen — follow pointer for radial highlight
  ----------------------------------------------------- */
  document.querySelectorAll(".link-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty("--mx", `${x}%`);
      card.style.setProperty("--my", `${y}%`);
    });
  });

  /* -----------------------------------------------------
     Ripple feedback on tap / click
  ----------------------------------------------------- */
  document.querySelectorAll(".link-card").forEach((card) => {
    card.addEventListener("pointerdown", (e) => {
      const rect = card.getBoundingClientRect();
      const ripple = document.createElement("span");
      const size = Math.max(rect.width, rect.height) * 1.4;

      ripple.className = "ripple";
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${(e.clientX ?? rect.left + rect.width / 2) - rect.left - size / 2}px`;
      ripple.style.top = `${(e.clientY ?? rect.top + rect.height / 2) - rect.top - size / 2}px`;

      card.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    });
  });

  /* -----------------------------------------------------
     Background: triangulated particle network
     Nodes drift slowly; nearby nodes connect, occasionally
     forming faint triangles — echoing the brand mark.
  ----------------------------------------------------- */
  const canvas = document.getElementById("bg-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width, height, dpr;
  let particles = [];
  let animationId = null;

  function getThemeColor() {
    const theme = root.getAttribute("data-theme");
    return theme === "light"
      ? { line: "47, 100, 220", dot: "60, 110, 230" }
      : { line: "90, 160, 255", dot: "120, 195, 255" };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  function initParticles() {
    const area = width * height;
    const count = Math.min(70, Math.max(28, Math.round(area / 24000)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      r: Math.random() * 1.4 + 0.6,
    }));
  }

  function step() {
    const { line, dot } = getThemeColor();
    ctx.clearRect(0, 0, width, height);

    const linkDist = Math.min(160, Math.max(90, width / 9));

    // update positions
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;
    }

    // draw connections
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < linkDist) {
          const alpha = (1 - dist / linkDist) * 0.16;
          ctx.strokeStyle = `rgba(${line}, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // draw nodes
    for (const p of particles) {
      ctx.beginPath();
      ctx.fillStyle = `rgba(${dot}, 0.55)`;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    animationId = requestAnimationFrame(step);
  }

  resize();
  window.addEventListener("resize", resize);

  if (!prefersReducedMotion) {
    step();
  } else {
    // render a single static frame
    step();
    cancelAnimationFrame(animationId);
  }

  // Pause animation when tab is hidden (performance)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (animationId) cancelAnimationFrame(animationId);
      animationId = null;
    } else if (!prefersReducedMotion && !animationId) {
      step();
    }
  });
})();
