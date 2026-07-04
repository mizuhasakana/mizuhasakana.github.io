/* ページの表示処理（編集不要）。内容の変更は assets/data.js で行ってください */
(function () {
  const $ = (sel) => document.querySelector(sel);
  const yen = (n) => Math.abs(n).toLocaleString("ja-JP") + "円";
  const signedYen = (n) => (n < 0 ? "−" : "＋") + yen(n);

  /* ヘッダー・フッター */
  const path = location.pathname.split("/").pop() || "index.html";
  const navLinks = [
    ["index.html", "トップ"],
    ["works.html", "作品"],
    ["price.html", "料金・ご依頼について"],
    ["order.html", "イラスト診断"],
  ];
  const headerEl = $("#site-header");
  if (headerEl) {
    headerEl.innerHTML = `
      <div class="header-in">
        <div class="brand">
          <a href="index.html">
            <span class="en-name">${SITE.nameRoman}</span>
            <span class="jp-name">${SITE.name}｜ILLUSTRATION & DESIGN</span>
          </a>
        </div>
        <button class="menu-toggle" type="button" aria-label="メニューを開く" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
        <nav class="nav" id="site-nav">
          ${navLinks.map(([href, label]) =>
            `<a href="${href}" class="${href === path ? "active" : ""} ${href === "order.html" ? "nav-order" : ""}">${label}</a>`).join("")}
        </nav>
      </div>`;

    const menuBtn = headerEl.querySelector(".menu-toggle");
    const nav = headerEl.querySelector("#site-nav");
    menuBtn.addEventListener("click", () => {
      const open = headerEl.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    });
    nav.querySelectorAll("a").forEach(a => {
      a.addEventListener("click", () => {
        headerEl.classList.remove("menu-open");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.setAttribute("aria-label", "メニューを開く");
      });
    });
  }

  const footerEl = $("#site-footer");
  if (footerEl) {
    footerEl.innerHTML = `
      <div class="sea" aria-hidden="true">
        <span class="bub b1"></span><span class="bub b2"></span><span class="bub b3"></span><span class="bub b4"></span>
      </div>
      <div class="wrap">
        <small class="copy">&copy; ${SITE.nameRoman} ${new Date().getFullYear()}</small>
        <small class="note">掲載イラストの無断転載・無断使用はご遠慮ください</small>
      </div>`;
  }

  /* ギャラリー */
  function galleryItem(w) {
    return `<figure class="g-item" data-cat="${w.category}">
      <div class="frame"><img src="${w.img}" alt="${w.title}" loading="lazy"></div>
      <figcaption class="cap"><b>${w.title}</b>${w.note ? `<span>${w.note}</span>` : ""}</figcaption>
    </figure>`;
  }

  /* スクロールで画像がふわっと表示（軽量・ライブラリ不使用） */
  function revealOnScroll(container) {
    const items = container.querySelectorAll(".g-item");
    if (!("IntersectionObserver" in window)) {
      items.forEach(el => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en, i) => {
        if (en.isIntersecting) {
          en.target.style.transitionDelay = (i % 3) * 0.08 + "s";
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(el => io.observe(el));
  }
  const featEl = $("#featured-gallery");
  if (featEl) {
    featEl.innerHTML = SITE.works.filter(w => w.featured).map(galleryItem).join("");
    revealOnScroll(featEl);
  }

  const fullEl = $("#full-gallery");
  if (fullEl) {
    fullEl.innerHTML = SITE.works.map(galleryItem).join("");
    revealOnScroll(fullEl);
    const bar = $("#filter-bar");
    bar.innerHTML = SITE.workCategories.map((c, i) =>
      `<button data-cat="${c.id}" class="${i === 0 ? "active" : ""}">${c.label}</button>`).join("");
    bar.addEventListener("click", (e) => {
      const btn = e.target.closest("button"); if (!btn) return;
      bar.querySelectorAll("button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const cat = btn.dataset.cat;
      fullEl.querySelectorAll(".g-item").forEach(el => {
        el.style.display = (cat === "all" || el.dataset.cat === cat) ? "" : "none";
      });
    });
  }

  /* 料金（プランごとに描く範囲別の料金表を表示） */
  const baseEl = $("#price-bases");
  if (baseEl) {
    baseEl.innerHTML = SITE.pricing.plans.map(p =>
      `<div class="price-card"><h3>${p.label}</h3>
        <ul class="rows">
          ${p.rows.map(r => `<li><span>${r.label}</span><b>${yen(r.price)}</b></li>`).join("")}
        </ul>
        <p>${p.desc}</p></div>`).join("");
  }
  const optEl = $("#price-options");
  if (optEl) {
    optEl.innerHTML = `
      <tr><th>オプション</th><th style="text-align:right">追加料金</th></tr>
      ${SITE.pricing.options.map(o => `
        <tr><td>${o.label}${o.desc ? `<span class="memo">${o.desc}</span>` : ""}</td>
        <td class="p">${o.price == null ? "お見積り" : signedYen(o.price) + (o.approx ? "〜" : "")}</td></tr>`).join("")}
      <tr><td>${SITE.pricing.rush.label}</td><td class="p">${SITE.pricing.rush.desc}</td></tr>`;
  }
  const incEl = $("#price-included");
  if (incEl) incEl.innerHTML = SITE.pricing.included.map(t => `<span>${t}　込み</span>`).join("");
  const noteEl = $("#price-notes");
  if (noteEl) noteEl.innerHTML = SITE.pricing.notes.map(t => `<li>${t}</li>`).join("");

  /* ご依頼の流れ */
  const flowEl = $("#flow");
  if (flowEl) flowEl.innerHTML = SITE.flow.map(f => `<li><b>${f.title}</b><p>${f.text}</p></li>`).join("");

  /* FAQ */
  const faqEl = $("#faq");
  if (faqEl) {
    faqEl.innerHTML = SITE.faqs.map(f =>
      `<details><summary>${f.q}</summary><div class="a">${f.a}</div></details>`).join("");
  }

  /* プロフィール */
  const profEl = $("#profile");
  if (profEl) {
    profEl.innerHTML = `
      <img src="${SITE.profile.photo}" alt="${SITE.name}">
      <div>
        <div class="names"><b>${SITE.name}</b><span>${SITE.nameRoman}</span></div>
        <p class="p-title">${SITE.profile.title}</p>
        <p class="p-body">${SITE.profile.lines.join("<br>")}</p>
        <p class="p-tools">${SITE.profile.tools}</p>
        <div class="sns">
          <a class="sns-x" href="${SITE.xUrl}" target="_blank" rel="noopener" aria-label="Xを見る">
            <span class="x-icon" aria-hidden="true"></span>
          </a>
        </div>
      </div>`;
  }

  /* 共通の差し込み */
  document.querySelectorAll("[data-site]").forEach(el => {
    const key = el.dataset.site;
    if (SITE[key]) el.textContent = SITE[key];
  });
  document.querySelectorAll("[data-mail]").forEach(el => { el.href = "mailto:" + SITE.email; });
  document.querySelectorAll("[data-x]").forEach(el => { el.href = SITE.xUrl; });

  /* 掲載イラストの拡大表示 */
  function initLightbox() {
    const images = document.querySelectorAll(".g-item img");
    if (!images.length) return;

    const modal = document.createElement("div");
    modal.className = "lightbox";
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
      <button class="lightbox-close" type="button" aria-label="拡大表示を閉じる">×</button>
      <div class="lightbox-inner" role="dialog" aria-modal="true">
        <img src="" alt="">
        <p class="lightbox-caption"></p>
      </div>`;
    document.body.appendChild(modal);

    const modalImg = modal.querySelector("img");
    const caption = modal.querySelector(".lightbox-caption");
    const closeBtn = modal.querySelector(".lightbox-close");
    let lastFocused = null;

    function openLightbox(img) {
      lastFocused = document.activeElement;
      modalImg.src = img.currentSrc || img.src;
      modalImg.alt = img.alt || "";
      const fig = img.closest("figure");
      const cap = fig ? fig.querySelector(".cap") : null;
      caption.textContent = cap ? cap.innerText.replace(/\s+/g, " ").trim() : (img.alt || "");
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("lightbox-open");
      closeBtn.focus();
    }

    function closeLightbox() {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lightbox-open");
      modalImg.removeAttribute("src");
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    images.forEach(img => {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", `${img.alt || "イラスト"}を拡大表示`);
      img.addEventListener("click", () => openLightbox(img));
      img.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(img);
        }
      });
    });

    closeBtn.addEventListener("click", closeLightbox);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeLightbox();
    });
  }
  initLightbox();

  /* 受付状況（data.jsのstatusを書き換えるだけで更新できます） */
  const st = SITE.status;
  document.querySelectorAll("[data-status]").forEach(el => {
    if (!st || !st.show) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<i></i><b>${st.state}</b><span>${st.note}</span><small>${st.updated} 更新</small>`;
  });

  /* クリック/タップした場所に小さなハート */
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.addEventListener("click", (e) => {
      if (e.target.closest("input, textarea, select, .lightbox")) return;
      const h = document.createElement("span");
      h.className = "click-heart";
      h.textContent = "♥";
      h.style.left = e.clientX + "px";
      h.style.top = e.clientY + "px";
      h.style.setProperty("--r", (Math.random() * 50 - 25).toFixed(0) + "deg");
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 800);
    }, { passive: true });
  }

  /* 水槽風：ランダムな数の魚が、左右どちらからも曲線を描いて泳ぐ
     （魚の顔は必ず進行方向を向きます） */
  function aquarium(container, cfg) {
    const spawn = () => {
      const count = cfg.min + Math.floor(Math.random() * (cfg.max - cfg.min + 1));
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          const dir = Math.random() < 0.5 ? "to-l" : "to-r";  // 右→左 or 左→右
          const turn = Math.random() < 0.18;                   // たまに途中で引き返す魚
          const fish = document.createElement("span");
          fish.className = "swim-fish " + dir + (turn ? " turn" : "");
          const size = cfg.size[0] + Math.random() * (cfg.size[1] - cfg.size[0]);
          const dur = cfg.dur[0] + Math.random() * (cfg.dur[1] - cfg.dur[0]);
          fish.style.top = (cfg.top[0] + Math.random() * (cfg.top[1] - cfg.top[0])) + "%";
          fish.style.setProperty("--d", dur.toFixed(1) + "s");
          fish.style.setProperty("--w", (2.4 + Math.random() * 2.2).toFixed(1) + "s");
          fish.style.setProperty("--amp", (7 + Math.random() * 9).toFixed(0) + "px"); // 波の大きさもランダム
          if (turn) fish.style.setProperty("--tx", (30 + Math.random() * 35).toFixed(0) + "vw"); // 引き返す位置
          const body = document.createElement("i");
          body.style.width = size.toFixed(0) + "px";
          body.style.height = (size * 0.62).toFixed(0) + "px";
          body.style.backgroundColor = cfg.colors[Math.floor(Math.random() * cfg.colors.length)];
          if (dir === "to-r") body.style.setProperty("--flip", "-1"); // 右へ泳ぐときは顔も右へ
          fish.appendChild(body);
          container.appendChild(fish);
          if (turn) {
            // 折り返す瞬間に顔の向きもくるっと反転
            setTimeout(() => {
              body.style.setProperty("--flip", dir === "to-r" ? "1" : "-1");
            }, dur * 1000);
            setTimeout(() => fish.remove(), dur * 2000 + 600);
          } else {
            setTimeout(() => fish.remove(), dur * 1000 + 600);
          }
        }, i * (500 + Math.random() * 1400));
      }
      setTimeout(spawn, cfg.interval[0] + Math.random() * (cfg.interval[1] - cfg.interval[0]));
    };
    setTimeout(spawn, cfg.delay || 900);
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const heroDeco = document.querySelector(".hero-deco");
    if (heroDeco) aquarium(heroDeco, {
      min: 1, max: 3, size: [16, 64], dur: [9, 17], top: [10, 72],
      colors: ["rgba(255,255,255,0.92)", "rgba(239,143,174,0.5)", "rgba(139,144,184,0.3)"],
      interval: [4500, 10500], delay: 900,
    });
    const sea = document.querySelector(".footer .sea");
    if (sea) aquarium(sea, {
      min: 1, max: 2, size: [20, 58], dur: [13, 22], top: [12, 68],
      colors: ["rgba(255,255,255,0.92)", "rgba(239,143,174,0.5)"],
      interval: [6000, 12000], delay: 1200,
    });
  }

  /* 白背景のセクションを、スクロールに合わせて魚が泳ぐ
     （進む向きに合わせて顔の向きも自動で反転） */
  if (window.requestAnimationFrame && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const secs = document.querySelectorAll(".section");
    if (secs.length) {
      /* ページごとの匹数（合計） */
      const perPage = { "index.html": 5, "works.html": 3, "order.html": 3, "price.html": 5 };
      const total = perPage[path] || 3;
      const fishes = [];
      for (let k = 0; k < total; k++) {
        const sec = secs[k % secs.length];
        const f = document.createElement("span");
        f.className = "scroll-fish" + (k % 2 ? " pink" : "");
        f.style.top = (10 + (k * 23 + 7) % 72) + "%";
        sec.appendChild(f);
        fishes.push({
          el: f,
          speed: (k % 2 ? -1 : 1) * (0.14 + (k % 3) * 0.07), // ゆっくり・向きも交互
          off: (k * 260 + 120) % 900,
          px: null, flip: 1,
        });
      }
      let lastY = -1;
      (function tick() {
        const y = window.scrollY;
        if (y !== lastY) {
          lastY = y;
          const span = window.innerWidth + 180;
          fishes.forEach(o => {
            const x = ((y * o.speed + o.off) % span + span) % span - 90;
            if (o.px != null) {
              const dx = x - o.px;
              if (dx > 0.3) o.flip = -1;      // 右へ進む → 顔は右
              else if (dx < -0.3) o.flip = 1; // 左へ進む → 顔は左
            }
            o.px = x;
            /* ゆるやかな曲線＋進行方向への傾き */
            const phase = x / 110;
            const ty = Math.sin(phase) * 12;
            const rot = Math.cos(phase) * -7;  // scaleXの後に掛けるので左右どちらでも自然に傾く
            o.el.style.transform = "translate(" + x.toFixed(1) + "px, " + ty.toFixed(1) + "px) scaleX(" + o.flip + ") rotate(" + rot.toFixed(1) + "deg)";
          });
        }
        requestAnimationFrame(tick);
      })();
    }
  }

  /* 見出しやカードもスクロールでふわっと表示 */
  (function revealAll() {
    const sel = ".sec-head, .price-card, .opt-table, .included, .flow li, .faq details, .order-lead, .contact-box, .profile, .diagnosis-banner, .page-head .lead";
    const els = document.querySelectorAll(sel);
    if (!els.length) return;
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach(e => e.classList.add("rv", "in"));
      return;
    }
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -6% 0px" });
    els.forEach((e, i) => {
      e.classList.add("rv");
      e.style.transitionDelay = (i % 3) * 0.07 + "s";
      io.observe(e);
    });
  })();

  /* ふわっと遅れてついてくるハート */
  if (matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const heart = document.createElement("div");
    heart.className = "heart-cursor";
    heart.setAttribute("aria-hidden", "true");
    document.body.appendChild(heart);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let heartX = mouseX;
    let heartY = mouseY;

    window.addEventListener("pointermove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      heart.classList.add("is-visible");
    }, { passive: true });

    function moveHeart() {
      heartX += (mouseX - heartX) * 0.16;
      heartY += (mouseY - heartY) * 0.16;
      heart.style.transform = `translate3d(${heartX}px, ${heartY}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(moveHeart);
    }
    moveHeart();
  }
})();
