/* イラスト診断（編集不要）。設問・料金の変更は assets/data.js で行ってください */
(function () {
  const root = document.getElementById("quiz-root");
  if (!root) return;

  const yen = (n) => Math.abs(n).toLocaleString("ja-JP") + "円";
  const signedYen = (n) => (n < 0 ? "−" : "＋") + yen(n);
  const DISCLAIMER = "概算はあくまで参考価格です。仕様・内容によって変動する場合がございますのでご了承ください。";

  const answers = {};
  const free = { must: "", ng: "", chara: "", event: "", kodawari: [] };
  let stepIndex = 0;

  function activeSteps() {
    return QUIZ.steps.filter(s => {
      if (s.skipIf && answers[s.skipIf.step] === s.skipIf.value) return false;
      if (s.showIf && answers[s.showIf.step] !== s.showIf.value) return false;
      return true;
    });
  }
  const TOTAL_EXTRA = 2; // 自由記入 + 結果

  /* ---------------- 概算計算 ---------------- */
  function findOption(stepId, value) {
    const st = QUIZ.steps.find(s => s.id === stepId);
    return st ? st.options.find(o => o.value === value) : null;
  }
  function priceOf(key) {
    return SITE.pricing.options.find(o => o.id === key) || null;
  }
  function planOf(id) {
    return SITE.pricing.plans.find(p => p.id === id) || null;
  }
  function rowOf(plan, rowId) {
    if (!plan) return null;
    return plan.rows.find(r => r.id === rowId) || null;
  }
  /* 現在の絵柄に対応する「描く範囲」ステップと選択行を返す */
  function currentRange() {
    const styleOpt = findOption("style", answers.style);
    const plan = planOf(styleOpt && styleOpt.priceBase);
    if (!plan) return { plan: null, row: null, stepId: null };
    const step = QUIZ.steps.find(s => s.plan === plan.id);
    const stepId = step ? step.id : null;
    const val = stepId ? answers[stepId] : null;
    const opt = val && step ? step.options.find(o => o.value === val) : null;
    const row = opt ? rowOf(plan, opt.rowId) : plan.rows.find(r => r.default) || plan.rows[0];
    /* 範囲の質問が存在しないプラン（ミニキャラ＝全身のみ）は確定扱い */
    return { plan, row, stepId, picked: !!opt || !step };
  }
  function calcEstimate() {
    let total = 0, approx = false, needsQuote = false, rush = false, quoteOnly = false;
    const lines = [];

    const styleOpt = findOption("style", answers.style);
    if (styleOpt && styleOpt.priceBase === null) {
      // 「その他」= 金額を出さず要相談
      return { quoteOnly: true, total: 0, approx: false, needsQuote: true, rush: false, lines: [["絵柄・その他", "ご相談後にお見積り"]] };
    }
    const { plan, row, picked } = currentRange();
    if (plan && row) {
      total += row.price;
      lines.push([`${plan.label}・${row.label}${picked ? "" : "（仮）"}`, yen(row.price)]);
    }

    QUIZ.steps.forEach(s => {
      const val = answers[s.id];
      if (val == null) return;
      const vals = Array.isArray(val) ? val : [val];
      vals.forEach(v => {
        const opt = s.options.find(o => o.value === v);
        if (!opt) return;
        if (opt.rush) rush = true;
        if (!opt.priceKey) return;
        const p = priceOf(opt.priceKey);
        if (!p) return;
        if (p.price == null) { needsQuote = true; lines.push([p.label, "お見積り"]); }
        else { total += p.price; approx = approx || !!p.approx; lines.push([p.label, signedYen(p.price) + (p.approx ? "〜" : "")]); }
      });
    });

    if (rush && total > 0) {
      const add = Math.round(total * SITE.pricing.rush.rate);
      total += add;
      lines.push(["特急対応（＋3割）", "＋" + yen(add)]);
    }
    return { total, approx, needsQuote, rush, lines, quoteOnly };
  }

  function estimateLabel(est) {
    if (est.quoteOnly) return "ご相談後にお見積り";
    if (!answers.style) return "絵柄を選ぶと表示されます";
    let s = yen(est.total);
    if (est.approx) s += "〜";
    if (est.needsQuote) s += " ＋お見積り分";
    return s;
  }

  /* ---------------- 描画 ---------------- */
  function render(scrollToTop) {
    const steps = activeSteps();
    const totalSteps = steps.length + TOTAL_EXTRA;
    if (stepIndex > steps.length + 1) stepIndex = steps.length + 1;

    if (stepIndex < steps.length) renderQuestion(steps[stepIndex], steps, totalSteps);
    else if (stepIndex === steps.length) renderFreeForm(steps, totalSteps);
    else renderResult();
    /* カードの先頭が画面の外に隠れているときだけ、そっと戻す
       （選択のたびに画面が動くのを防ぐ） */
    if (scrollToTop && root.scrollIntoView) {
      const rect = root.getBoundingClientRect();
      if (rect.top < -20) root.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function progressHTML(cur, total) {
    return `<div class="progress" aria-hidden="true">
      <div class="bar"><i style="width:${Math.round((cur / total) * 100)}%"></i></div>
      <span class="cnt">${cur} / ${total}</span></div>`;
  }

  function estimateBarHTML(step) {
    if (step && step.hideEstimate) return "";
    if (!answers.style) return "";
    const est = calcEstimate();
    return `<div class="estimate-bar">
      <span>ここまでの参考価格<small>${DISCLAIMER}</small></span>
      <b>${estimateLabel(est)}</b></div>`;
  }

  function renderQuestion(step, steps, totalSteps) {
    const isMulti = step.type === "multi";
    const cur = answers[step.id];
    root.innerHTML = `
      ${progressHTML(stepIndex + 1, totalSteps)}
      <div class="q-card">
        <h2>${step.title}</h2>
        <p class="sub">${step.sub || ""}${isMulti ? "（複数選択できます）" : ""}</p>
        <div class="opts">
          ${step.options.map(o => {
            const sel = isMulti ? (cur || []).includes(o.value) : cur === o.value;
            const p = o.priceKey ? priceOf(o.priceKey) : null;
            let priceHint = p ? (p.price == null ? "お見積り" : signedYen(p.price) + (p.approx ? "〜" : "")) : "";
            if (o.rowId && step.plan) {
              const r = rowOf(planOf(step.plan), o.rowId);
              if (r) priceHint = yen(r.price);
            }
            return `<button type="button" class="opt ${sel ? "selected" : ""}" data-val="${o.value}">
              <b>${o.label}</b>
              ${o.hint ? `<small>${o.hint}</small>` : ""}
              ${priceHint ? `<span class="price-hint">${priceHint}</span>` : ""}
            </button>`;
          }).join("")}
        </div>
        <div class="q-nav">
          <button class="btn btn-s" id="btn-back" ${stepIndex === 0 ? "disabled" : ""}>戻る</button>
          <button class="btn btn-s btn-fill" id="btn-next" ${(!isMulti && cur == null) ? "disabled" : ""}>次へ</button>
        </div>
      </div>
      ${estimateBarHTML(step)}`;

    root.querySelectorAll(".opt").forEach(btn => {
      btn.addEventListener("click", () => {
        const v = btn.dataset.val;
        if (isMulti) {
          const arr = answers[step.id] || [];
          answers[step.id] = arr.includes(v) ? arr.filter(x => x !== v) : arr.concat(v);
          render();
        } else {
          answers[step.id] = v;
          btn.classList.add("selected");
          const myIndex = stepIndex;
          setTimeout(() => { if (stepIndex === myIndex) { stepIndex++; render(true); } }, 180);
        }
      });
    });
    root.querySelector("#btn-back").addEventListener("click", () => { stepIndex--; render(true); });
    root.querySelector("#btn-next").addEventListener("click", () => { stepIndex++; render(true); });
  }

  function renderFreeForm(steps, totalSteps) {
    root.innerHTML = `
      ${progressHTML(steps.length + 1, totalSteps)}
      <div class="q-card free-form">
        <h2>さいごに、ご希望を教えてください</h2>
        <p class="sub">すべて空欄でも大丈夫です。書けるところだけご記入ください</p>

        <label>特にこだわりたいところ</label>
        <div class="chips" id="kodawari-chips">
          ${QUIZ.kodawari.map(k => `<button type="button" class="chip ${free.kodawari.includes(k) ? "selected" : ""}" data-k="${k}">${k}</button>`).join("")}
        </div>

        <label>入れたい要素（モチーフ・メンバーカラー・小物など）</label>
        <textarea id="ff-must" rows="2" placeholder="例：メンバーカラーの水色、リボン、生誕祭ロゴ">${free.must}</textarea>

        <label>キャラクター・描いてほしい方について（雰囲気やお名前など）</label>
        <textarea id="ff-chara" rows="2" placeholder="例：明るくて笑顔がかわいい方です。ふわふわした雰囲気が似合います">${free.chara}</textarea>

        <label>苦手・避けてほしい表現</label>
        <textarea id="ff-ng" rows="2" placeholder="例：露出の多い衣装は避けたい、寒色メインは避けたい">${free.ng}</textarea>

        <label>イベント名・テーマ・ご使用日（あれば）</label>
        <input type="text" id="ff-event" placeholder="例：生誕祭2026／8月20日のイベントで使用" value="${free.event}">

        <div class="q-nav">
          <button class="btn btn-s" id="btn-back">戻る</button>
          <button class="btn btn-s btn-fill" id="btn-result">診断結果を見る</button>
        </div>
      </div>
      ${estimateBarHTML()}`;

    const save = () => {
      free.must = root.querySelector("#ff-must").value;
      free.chara = root.querySelector("#ff-chara").value;
      free.ng = root.querySelector("#ff-ng").value;
      free.event = root.querySelector("#ff-event").value;
    };
    root.querySelector("#kodawari-chips").addEventListener("click", e => {
      const c = e.target.closest(".chip"); if (!c) return;
      const k = c.dataset.k;
      free.kodawari = free.kodawari.includes(k) ? free.kodawari.filter(x => x !== k) : free.kodawari.concat(k);
      c.classList.toggle("selected");
    });
    root.querySelector("#btn-back").addEventListener("click", () => { save(); stepIndex--; render(true); });
    root.querySelector("#btn-result").addEventListener("click", () => { save(); stepIndex++; render(true); });
  }

  /* ---------------- 結果 ---------------- */
  function labelOf(stepId) {
    const st = QUIZ.steps.find(s => s.id === stepId);
    const val = answers[stepId];
    if (!st || val == null) return "";
    const vals = Array.isArray(val) ? val : [val];
    return vals.map(v => { const o = st.options.find(o => o.value === v); return o ? o.label : v; }).join("・");
  }

  function prepList() {
    const list = [];
    const u = answers.usage;
    if (u === "seitan" || u === "goods")
      list.push("描いてほしい方がわかる写真や資料（衣装がわかるものだと助かります）", "メンバーカラー・テーマがわかるもの（あれば）");
    if (u === "video") list.push("楽曲やチャンネルのURL、キャラクターの設定資料");
    if (u === "icon") list.push("描いてほしいキャラクターの資料");
    if (u === "commercial") list.push("企画の概要・ご使用媒体がわかる資料");
    if ((answers.extras || []).includes("nyuko")) list.push("印刷所名・入稿テンプレート（あれば）");
    if (answers.deadline === "event" || answers.deadline === "rush") list.push("ご使用日がわかる情報");
    list.push("雰囲気の参考になる画像（好きなイラストなど、あれば）");
    return list;
  }

  function buildOrderText(est) {
    const L = [];
    L.push("【イラスト依頼内容】");
    L.push(`■ 用途：${labelOf("usage")}`);
    L.push(`■ 絵柄・等身：${labelOf("style")}`);
    const rangeLabel = answers.range ? labelOf("range") : (answers.range_chibi ? labelOf("range_chibi") : "");
    if (rangeLabel) L.push(`■ 描く範囲：${rangeLabel}`);
    L.push(`■ 人数：${labelOf("persons")}`);
    L.push(`■ 背景：${labelOf("background")}`);
    if ((answers.extras || []).length) L.push(`■ 追加オプション：${labelOf("extras")}`);
    if ((answers.mood || []).length) L.push(`■ 雰囲気：${labelOf("mood")}`);
    L.push(`■ 納期希望：${labelOf("deadline")}`);
    L.push(`■ 予算目安：${labelOf("budget")}`);
    if (free.kodawari.length) L.push(`■ こだわりポイント：${free.kodawari.join("・")}`);
    if (free.must) L.push(`■ 入れたい要素：${free.must}`);
    if (free.chara) L.push(`■ キャラクターについて：${free.chara}`);
    if (free.ng) L.push(`■ 避けてほしい表現：${free.ng}`);
    if (free.event) L.push(`■ イベント・ご使用日：${free.event}`);
    L.push(`■ サイト上の参考価格：${estimateLabel(est)}（正式なお見積りを希望します）`);
    return L.join("\n");
  }

  function renderResult() {
    const est = calcEstimate();
    const type = QUIZ.resultTypes[answers.usage] || QUIZ.resultTypes.personal;
    const orderText = buildOrderText(est);
    const shareText = encodeURIComponent(`イラスト診断の結果は「${type.name}」でした`);
    const shareUrl = encodeURIComponent(location.href.split("#")[0]);
    const lineShareUrl = `https://social-plugins.line.me/lineit/share?url=${shareUrl}&text=${shareText}`;

    root.innerHTML = `
      <div class="ticket">
        <div class="ticket-head">
          <span class="en">Your Order Sheet</span>
          <h2>${type.name}</h2>
          <p>${type.text}</p>
        </div>
        <div class="ticket-perf"></div>
        <div class="ticket-body">

          <h3>ご依頼内容のまとめ</h3>
          <ul class="spec-list">
            <li><span>用途</span><span>${labelOf("usage")}</span></li>
            <li><span>絵柄・等身</span><span>${labelOf("style")}</span></li>
            ${answers.range || answers.range_chibi ? `<li><span>描く範囲</span><span>${answers.range ? labelOf("range") : labelOf("range_chibi")}</span></li>` : ""}
            <li><span>人数</span><span>${labelOf("persons")}</span></li>
            <li><span>背景</span><span>${labelOf("background")}</span></li>
            ${(answers.extras || []).length ? `<li><span>追加オプション</span><span>${labelOf("extras")}</span></li>` : ""}
            ${(answers.mood || []).length ? `<li><span>雰囲気</span><span>${labelOf("mood")}</span></li>` : ""}
            <li><span>納期希望</span><span>${labelOf("deadline")}</span></li>
          </ul>

          <h3>参考価格</h3>
          <ul class="spec-list">
            ${est.lines.map(([l, p]) => `<li><span>${l}</span><span>${p}</span></li>`).join("")}
          </ul>
          <div class="total-row">
            <small>参考価格の合計</small>
            <b>${estimateLabel(est)}</b>
          </div>
          <p class="disclaimer">※ ${DISCLAIMER}最終金額は内容を確認のうえ、正式なお見積りにてご案内いたします。</p>

          <h3>ご依頼時にご用意いただけると助かるもの</h3>
          <ul class="prep-list">${prepList().map(p => `<li>${p}</li>`).join("")}</ul>

          <h3>この内容のままご相談いただけます</h3>
          <p style="font-size:0.78rem;color:var(--ink-soft);margin-bottom:10px">
            下のテキストがそのままご相談メッセージになります。「メールで送る」を押すと、この内容が入力された状態でメールを作成できます。追記・編集も自由です。</p>
          <textarea class="order-text" id="order-text" rows="12">${orderText}</textarea>
          <div class="copied-toast" id="copied-toast"></div>

          <div class="ticket-actions">
            <a class="btn btn-accent" id="btn-mail" href="#">この内容でメールを作成する</a>
            <p class="reply">${SITE.replyTime}</p>
            ${SITE.status && SITE.status.show ? `<p class="result-status">現在の受付状況：${SITE.status.state}／${SITE.status.note}（${SITE.status.updated} 更新）<br>状況によってはお受けできる場合もございますので、お気軽にご相談ください。</p>` : ""}
            <div class="row">
              <button class="btn" id="btn-copy">依頼テキストをコピー</button>
              <button class="btn" id="btn-redo">はじめからやり直す</button>
            </div>
            <div class="row">
              <a class="btn" href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" target="_blank" rel="noopener">Xでシェアする</a>
              <a class="btn" href="${lineShareUrl}" target="_blank" rel="noopener">LINEでシェアする</a>
            </div>
          </div>
        </div>
      </div>`;

    const ta = root.querySelector("#order-text");
    root.querySelector("#btn-copy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(ta.value); }
      catch { ta.select(); document.execCommand("copy"); }
      root.querySelector("#copied-toast").textContent = "コピーしました。メールに貼り付けてお送りください。";
    });
    root.querySelector("#btn-mail").addEventListener("click", (e) => {
      e.preventDefault();
      location.href = `mailto:${SITE.email}?subject=${encodeURIComponent("イラスト制作のご相談（イラスト診断より）")}&body=${encodeURIComponent(ta.value)}`;
    });
    root.querySelector("#btn-redo").addEventListener("click", () => {
      Object.keys(answers).forEach(k => delete answers[k]);
      free.kodawari = []; free.must = free.ng = free.chara = free.event = "";
      stepIndex = 0; render(true);
    });

    /* Formspree設定済みなら、サイトから直接送信するフォームを追加 */
    if (SITE.formEndpoint) {
      const form = document.createElement("form");
      form.className = "q-card free-form";
      form.style.marginTop = "16px";
      form.innerHTML = `
        <h2 style="font-size:0.95rem">このままサイトから送信する</h2>
        <p class="sub">上のご依頼内容がそのまま届きます</p>
        <label>お名前（ニックネームでも大丈夫です）</label>
        <input type="text" name="name" required>
        <label>ご連絡先（メールアドレス または XのID）</label>
        <input type="text" name="contact" required>
        <input type="hidden" name="order" value="">
        <div class="q-nav"><span></span><button class="btn btn-s btn-fill" type="submit">送信する</button></div>`;
      form.querySelector('[name="order"]').value = ta.value;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const data = new FormData(form);
        data.set("order", ta.value);
        const res = await fetch(SITE.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        form.innerHTML = res.ok
          ? `<h2 style="font-size:0.95rem">送信しました</h2><p class="sub">ご相談ありがとうございます。内容を確認のうえご連絡いたします（${SITE.replyTime}）。</p>`
          : `<h2 style="font-size:0.95rem">送信できませんでした</h2><p class="sub">お手数ですが、「依頼テキストをコピー」からメールでお送りください。</p>`;
      });
      root.appendChild(form);
    }
  }

  render();
})();
