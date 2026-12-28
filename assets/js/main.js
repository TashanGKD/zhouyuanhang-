(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  }

  function safeInit(name, init) {
    try {
      init();
    } catch (error) {
      if (window.console && typeof window.console.warn === "function") {
        window.console.warn("[homepage] " + name + " failed to initialise.", error);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */
  function initReveal() {
    var elements = $$("[data-reveal]");
    if (!elements.length) return;

    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      elements.forEach(function (element) {
        element.classList.add("is-in");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries, instance) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          instance.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );

    elements.forEach(function (element) {
      observer.observe(element);
    });

    if (typeof reduceMotion.addEventListener === "function") {
      reduceMotion.addEventListener("change", function (event) {
        if (!event.matches) return;
        elements.forEach(function (element) {
          element.classList.add("is-in");
        });
        observer.disconnect();
      });
    }
  }

  /* ------------------------------------------------------------------------
     Theme
     ------------------------------------------------------------------------ */
  function initTheme() {
    var themeButtons = $$(".js-theme-toggle");
    var themeMeta = $('meta[name="theme-color"]');
    var storageKey = "yh-theme";
    var systemQuery = window.matchMedia("(prefers-color-scheme: dark)");

    function storedTheme() {
      try {
        var value = window.localStorage.getItem(storageKey);
        return value === "light" || value === "dark" ? value : null;
      } catch (error) {
        return null;
      }
    }

    function paintTheme(theme, persist) {
      var isDark = theme === "dark";
      root.setAttribute("data-theme", theme);
      if (persist) {
        try {
          window.localStorage.setItem(storageKey, theme);
        } catch (error) {}
      }
      if (themeMeta) themeMeta.setAttribute("content", isDark ? "#0b1210" : "#f1ece1");
      themeButtons.forEach(function (button) {
        button.setAttribute("aria-pressed", String(isDark));
        button.setAttribute("aria-label", isDark ? "切换为浅色模式" : "切换为深色模式");
        button.setAttribute("title", isDark ? "切换为浅色模式" : "切换为深色模式");
      });
      window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
    }

    paintTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light", false);

    themeButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        paintTheme(next, true);
      });
    });

    if (typeof systemQuery.addEventListener === "function") {
      systemQuery.addEventListener("change", function (event) {
        if (storedTheme()) return;
        paintTheme(event.matches ? "dark" : "light", false);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Header state, scroll progress, scroll-spy
     ------------------------------------------------------------------------ */
  function initScrollUI() {
    var header = $("#site-header");
    var progress = $("#scroll-progress");
    var sections = $$("[data-section]");
    var navLinks = $$("[data-nav]");
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      if (header) header.classList.toggle("is-scrolled", y > 8);

      if (progress) {
        var scrollable = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = scrollable > 0 ? Math.min(1, Math.max(0, y / scrollable)) : 0;
        progress.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      }

      var probe = y + window.innerHeight * 0.34;
      var current = "";
      sections.forEach(function (section) {
        var top = section.getBoundingClientRect().top + y;
        if (top <= probe) current = section.getAttribute("data-section") || "";
      });
      if (current === "top") current = "";

      navLinks.forEach(function (link) {
        var active = link.getAttribute("data-nav") === current;
        link.classList.toggle("is-active", active);
        if (active) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  }

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  function initMenu() {
    var button = $(".js-menu-toggle");
    var header = $("#site-header");
    var panel = $("#mobile-nav");
    var main = $("#main");
    if (!button || !panel || !header) return;

    var desktopQuery = window.matchMedia("(min-width: 1001px)");

    function setMenu(open, returnFocus) {
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
      panel.classList.toggle("is-open", open);
      header.classList.toggle("menu-open", open);
      document.body.classList.toggle("menu-open", open);
      if (main) main.inert = open;
      if (!open && returnFocus) button.focus();
    }

    button.addEventListener("click", function () {
      setMenu(button.getAttribute("aria-expanded") !== "true");
    });

    $$("a", panel).forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (button.getAttribute("aria-expanded") !== "true") return;
      setMenu(false, true);
    });

    document.addEventListener("click", function (event) {
      if (button.getAttribute("aria-expanded") !== "true") return;
      if (header.contains(event.target)) return;
      setMenu(false);
    });

    if (typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", function (event) {
        if (event.matches) setMenu(false);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Copy email to clipboard
     ------------------------------------------------------------------------ */
  function initCopyEmail() {
    var buttons = $$(".js-copy-email");
    var live = $("#live-region");
    if (!buttons.length) return;

    function fallbackCopy(text) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.focus();
      area.select();
      var succeeded = false;
      try {
        succeeded = document.execCommand("copy");
      } catch (error) {
        succeeded = false;
      }
      document.body.removeChild(area);
      if (!succeeded) throw new Error("copy command was rejected");
    }

    function writeClipboard(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).catch(function () {
          fallbackCopy(text);
        });
      }
      return Promise.resolve().then(function () {
        fallbackCopy(text);
      });
    }

    buttons.forEach(function (button) {
      var label = $(".btn-label", button);
      var originalLabel = label ? label.textContent : "";
      var timer = 0;

      function reset() {
        window.clearTimeout(timer);
        button.classList.remove("is-copied");
        if (label) label.textContent = originalLabel;
      }

      button.addEventListener("click", function () {
        var email = button.getAttribute("data-email") || "";
        if (!email) return;
        window.clearTimeout(timer);

        writeClipboard(email).then(
          function () {
            button.classList.add("is-copied");
            if (label) label.textContent = "已复制";
            if (live) live.textContent = "邮箱已复制到剪贴板：" + email;
            timer = window.setTimeout(reset, 2200);
          },
          function () {
            button.classList.remove("is-copied");
            if (label) label.textContent = "复制失败，请手动复制";
            if (live) live.textContent = "复制失败，请手动复制邮箱：" + email;
            timer = window.setTimeout(reset, 3200);
          }
        );
      });

      button.addEventListener("blur", function () {
        if (!button.classList.contains("is-copied")) reset();
      });
    });
  }

  /* ------------------------------------------------------------------------
     Current year
     ------------------------------------------------------------------------ */
  function initYear() {
    var year = String(new Date().getFullYear());
    $$("[data-year]").forEach(function (element) {
      element.textContent = year;
    });
  }

  /* ------------------------------------------------------------------------
     Hero canvas — a conceptual spin-chain / entanglement graph
     ------------------------------------------------------------------------ */
  function initCanvas() {
    var canvas = $("#spin-canvas");
    var stage = $("#plate-stage");
    if (!canvas || !stage) return;

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var N = 12;
    var TAU = Math.PI * 2;
    var width = 0;
    var height = 0;
    var dpr = 1;
    var time = 1.4;
    var running = false;
    var onScreen = true;
    var frameId = 0;
    var lastFrame = 0;
    var touchResetTimer = 0;
    var longRangePairs = [[0, 5], [2, 8], [3, 9], [1, 7]];
    var pointer = {
      nx: 0,
      ny: 0,
      tx: 0,
      ty: 0,
      px: 0,
      py: 0,
      inside: false
    };
    var palette = readPalette();

    function readPalette() {
      var styles = window.getComputedStyle(root);
      function value(name, fallback) {
        var result = styles.getPropertyValue(name);
        return result && result.trim() ? result.trim() : fallback;
      }
      return {
        ink: value("--ink", "#16201b"),
        muted: value("--muted", "#5d6b62"),
        accent: value("--accent", "#cf4b2a"),
        accentStrong: value("--accent-strong", "#aa371b"),
        teal: value("--teal", "#1e5b52"),
        lineStrong: value("--line-strong", "rgba(22, 32, 27, 0.28)"),
        surface: value("--surface", "#faf7ef")
      };
    }

    function setPointer(event) {
      var rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.px = event.clientX - rect.left;
      pointer.py = event.clientY - rect.top;
      pointer.tx = (pointer.px / rect.width - 0.5) * 2;
      pointer.ty = (pointer.py / rect.height - 0.5) * 2;
      pointer.inside = true;
      if (reduceMotion.matches) draw();
    }

    function releasePointer() {
      pointer.inside = false;
      pointer.tx = 0;
      pointer.ty = 0;
      if (reduceMotion.matches) draw();
    }

    stage.addEventListener("pointermove", setPointer, { passive: true });
    stage.addEventListener("pointerdown", function (event) {
      window.clearTimeout(touchResetTimer);
      setPointer(event);
    });
    stage.addEventListener("pointerleave", function (event) {
      if (event.pointerType === "mouse") releasePointer();
    });
    stage.addEventListener("pointercancel", releasePointer);
    window.addEventListener("pointerup", function (event) {
      if (event.pointerType === "mouse") return;
      window.clearTimeout(touchResetTimer);
      touchResetTimer = window.setTimeout(releasePointer, 1400);
    });

    function draw() {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);

      var still = reduceMotion.matches;
      var driftX = Math.sin(time * 0.27) * 0.2;
      var driftY = Math.cos(time * 0.23) * 0.16;
      var targetX = pointer.inside ? pointer.tx : driftX;
      var targetY = pointer.inside ? pointer.ty : driftY;

      if (still) {
        pointer.nx = targetX;
        pointer.ny = targetY;
      } else {
        pointer.nx += (targetX - pointer.nx) * 0.05;
        pointer.ny += (targetY - pointer.ny) * 0.05;
      }

      var cx = width * 0.5 + pointer.nx * width * 0.028;
      var cy = height * 0.5 + pointer.ny * height * 0.026;
      var minSide = Math.min(width, height);
      var R = minSide * 0.31;
      var rotation = -Math.PI / 2 + time * 0.03 + pointer.nx * 0.08;
      var nodes = [];
      var weights = [];
      var i;

      for (i = 0; i < N; i += 1) {
        var angle = rotation + (i / N) * TAU;
        var radius = R * (1 + Math.sin(i * 1.7 + 0.4) * 0.014);
        nodes.push({
          x: cx + Math.cos(angle) * radius,
          y: cy + Math.sin(angle) * radius,
          angle: angle
        });
        weights.push(0.5 + 0.5 * Math.sin(time * 0.85 + i * 1.31 + 0.4));
      }

      var strongest = 0;
      for (i = 1; i < N; i += 1) {
        if (weights[i] > weights[strongest]) strongest = i;
      }

      var hovered = -1;
      if (pointer.inside) {
        var closest = Infinity;
        for (i = 0; i < N; i += 1) {
          var distance = Math.hypot(nodes[i].x - pointer.px, nodes[i].y - pointer.py);
          if (distance < closest) {
            closest = distance;
            hovered = i;
          }
        }
        if (closest > Math.max(64, minSide * 0.22)) hovered = -1;
      }

      /* outer instrument ring + ticks */
      ctx.save();
      ctx.strokeStyle = palette.lineStrong;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.65;
      ctx.setLineDash([2, 7]);
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.3, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      for (i = 0; i < 72; i += 1) {
        var tickAngle = rotation * 0.2 + (i / 72) * TAU;
        var major = i % 6 === 0;
        var inner = R * 1.3;
        var outer = R * (major ? 1.375 : 1.335);
        ctx.globalAlpha = major ? 0.55 : 0.3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(tickAngle) * inner, cy + Math.sin(tickAngle) * inner);
        ctx.lineTo(cx + Math.cos(tickAngle) * outer, cy + Math.sin(tickAngle) * outer);
        ctx.stroke();
      }
      ctx.restore();

      /* sweeping probe marker on the outer ring */
      ctx.save();
      ctx.strokeStyle = palette.accent;
      ctx.fillStyle = palette.accent;
      ctx.lineWidth = Math.max(1.4, R * 0.014);
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.72;
      var sweepStart = time * 0.21 - 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.3, sweepStart, sweepStart + 0.55);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(sweepStart + 0.55) * R * 1.3,
        cy + Math.sin(sweepStart + 0.55) * R * 1.3,
        Math.max(2.2, R * 0.017),
        0,
        TAU
      );
      ctx.fill();
      ctx.restore();

      /* inner guide rings */
      ctx.save();
      ctx.strokeStyle = palette.lineStrong;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.58, 0, TAU);
      ctx.stroke();
      ctx.restore();

      /* long-range links */
      ctx.save();
      ctx.strokeStyle = palette.teal;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.22;
      ctx.setLineDash([1.5, 6]);
      longRangePairs.forEach(function (pair) {
        ctx.beginPath();
        ctx.moveTo(nodes[pair[0]].x, nodes[pair[0]].y);
        ctx.lineTo(nodes[pair[1]].x, nodes[pair[1]].y);
        ctx.stroke();
      });
      ctx.restore();

      /* pointer-to-probe connector */
      if (hovered >= 0) {
        ctx.save();
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.32;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(pointer.px, pointer.py);
        ctx.lineTo(nodes[hovered].x, nodes[hovered].y);
        ctx.stroke();
        ctx.restore();
      }

      /* nearest-neighbour entanglement bonds, bulging outward */
      for (i = 0; i < N; i += 1) {
        var next = (i + 1) % N;
        var midAngle = rotation + ((i + 0.5) / N) * TAU;
        var controlX = cx + Math.cos(midAngle) * R * 1.175;
        var controlY = cy + Math.sin(midAngle) * R * 1.175;
        var weight = weights[i];
        var isHot = i === hovered || next === hovered || i === strongest;

        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = isHot ? palette.accent : palette.teal;
        ctx.globalAlpha = isHot ? 0.84 : 0.22 + weight * 0.34;
        ctx.lineWidth = isHot
          ? Math.max(1.6, 1.3 + weight * 1.5)
          : Math.max(0.8, 0.75 + weight * 1.05);
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.quadraticCurveTo(controlX, controlY, nodes[next].x, nodes[next].y);
        ctx.stroke();
        ctx.restore();
      }

      /* central state label */
      ctx.save();
      ctx.fillStyle = palette.surface;
      ctx.globalAlpha = 0.96;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.335, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = palette.lineStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.335, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = palette.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "italic " + Math.round(R * 0.4) + 'px "Instrument Serif", Georgia, serif';
      ctx.fillText("ψ", cx, cy - R * 0.035);
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = palette.muted;
      ctx.font = "500 " + Math.max(8, Math.round(R * 0.08)) + 'px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText("S = 1/2", cx, cy + R * 0.205);
      ctx.restore();

      /* nodes */
      for (i = 0; i < N; i += 1) {
        var node = nodes[i];
        var spinWave = Math.sin(time * 0.7 + i * 1.7 + Math.sin(i * 2.1) * 1.3);
        var spinUp = spinWave >= 0;
        var nodeRadius = Math.max(3.8, R * 0.032) * (0.92 + 0.12 * Math.abs(spinWave));
        var isHovered = i === hovered;

        if (isHovered) {
          ctx.save();
          ctx.strokeStyle = palette.accent;
          ctx.fillStyle = palette.accent;
          ctx.globalAlpha = 0.14;
          ctx.beginPath();
          ctx.arc(node.x, node.y, nodeRadius * 3.4, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(node.x, node.y, nodeRadius * 2.3, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        if (spinUp) {
          ctx.fillStyle = isHovered ? palette.accent : palette.ink;
          ctx.globalAlpha = 0.95;
          ctx.beginPath();
          ctx.arc(node.x, node.y, nodeRadius, 0, TAU);
          ctx.fill();
        } else {
          ctx.fillStyle = palette.surface;
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(node.x, node.y, nodeRadius, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = isHovered ? palette.accent : palette.ink;
          ctx.globalAlpha = 0.95;
          ctx.lineWidth = Math.max(1.2, R * 0.011);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function resize() {
      var rect = stage.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (width < 10 || height < 10) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function frame(now) {
      if (!running) return;
      if (!lastFrame) lastFrame = now;
      var delta = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;
      if (!reduceMotion.matches) time += delta;
      draw();
      if (!reduceMotion.matches) {
        frameId = window.requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    function start() {
      if (running) return;
      if (reduceMotion.matches) {
        draw();
        return;
      }
      running = true;
      lastFrame = 0;
      frameId = window.requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      window.cancelAnimationFrame(frameId);
    }

    if (typeof ResizeObserver === "function") {
      new ResizeObserver(resize).observe(stage);
    } else {
      window.addEventListener("resize", resize);
    }

    if ("IntersectionObserver" in window && !reduceMotion.matches) {
      var visibility = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            onScreen = entry.isIntersecting;
            if (onScreen) {
              start();
            } else {
              stop();
            }
          });
        },
        { threshold: 0.05 }
      );
      visibility.observe(stage);
    } else {
      start();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stop();
      } else if (onScreen) {
        start();
      }
    });

    window.addEventListener("themechange", function () {
      palette = readPalette();
      draw();
    });

    if (typeof reduceMotion.addEventListener === "function") {
      reduceMotion.addEventListener("change", function (event) {
        stop();
        if (event.matches) {
          draw();
        } else if (onScreen) {
          start();
        }
      });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        draw();
      });
    }

    resize();
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  safeInit("reveal", initReveal);
  safeInit("theme", initTheme);
  safeInit("scroll UI", initScrollUI);
  safeInit("menu", initMenu);
  safeInit("copy email", initCopyEmail);
  safeInit("year", initYear);
  safeInit("canvas", initCanvas);
}());
