/*
 * Moteur d'IR Simulator : affiche les nœuds, applique les effets des choix
 * et génère le rapport final.
 */
(() => {
  "use strict";

  const app = document.getElementById("app");
  let scenario = null;
  let state = null;

  // ---------- Petits utilitaires ----------
  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined && text !== null) e.textContent = text; // textContent : pas d'injection HTML
    return e;
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  // Convertit "02:47" + minutes écoulées en "J+0 03:12"
  function formatClock(elapsed) {
    const [h, m] = scenario.startTime.split(":").map(Number);
    const total = h * 60 + m + elapsed;
    const day = Math.floor(total / 1440);
    const hh = String(Math.floor((total % 1440) / 60)).padStart(2, "0");
    const mm = String(total % 60).padStart(2, "0");
    return (day > 0 ? `J+${day} ` : "") + `${hh}:${mm}`;
  }

  function formatDuration(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h > 0 ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
  }

  // ---------- Écran d'accueil ----------
  function renderIntro() {
    app.innerHTML = "";
    const wrap = el("section", "intro");
    wrap.append(
      el("h1", null, "IR Simulator"),
      el("p", "lead", "Vous êtes l'analyste de garde. Une cyberattaque est en cours. Chacune de vos décisions a un impact sur l'entreprise.")
    );

    SCENARIOS.forEach((sc) => {
      const card = el("article", "card");
      const meta = el("div", "meta");
      meta.append(
        el("span", "tag", sc.company),
        el("span", "tag", `Niveau : ${sc.difficulty}`),
        el("span", "tag", `Durée : ${sc.duration}`)
      );
      const btn = el("button", "btn", "Prendre l'alerte ▶");
      btn.addEventListener("click", () => startScenario(sc));
      card.append(el("h2", null, sc.title), meta, el("p", null, sc.pitch), btn);
      wrap.append(card);
    });

    const rules = el("article", "card");
    const ul = el("ul", "rules");
    [
      "L'horloge avance à chaque action : plus vous êtes lent, plus le ransomware progresse.",
      "Les preuves collectées comptent pour l'enquête : évitez de les détruire.",
      "À la fin, vous recevez une note sur 20 et un rapport détaillé de vos décisions."
    ].forEach((r) => ul.append(el("li", null, r)));
    rules.append(el("h2", null, "Règles"), ul);
    wrap.append(rules);

    app.append(wrap);
  }

  // ---------- Démarrage d'un scénario ----------
  function startScenario(sc) {
    scenario = sc;
    state = {
      nodeId: sc.start,
      elapsed: 0,
      score: 0,
      encrypted: sc.startEncrypted,
      evidence: 0,
      history: []
    };
    renderGame();
  }

  // ---------- Écran de jeu ----------
  function renderGame() {
    const node = scenario.nodes[state.nodeId];
    if (node.end) return renderReport(node);

    app.innerHTML = "";
    const game = el("div", "game");
    game.append(renderSidebar(node.phase), renderStage(node));
    app.append(game);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderSidebar(currentPhase) {
    const side = el("aside", "sidebar");

    const clock = el("div", "stat");
    clock.append(el("div", "stat-label", "Heure"), el("div", "stat-value clock", formatClock(state.elapsed)));

    const enc = el("div", "stat");
    const bar = el("div", "bar");
    const fill = el("div", "bar-fill");
    fill.style.width = `${state.encrypted}%`;
    bar.append(fill);
    enc.append(el("div", "stat-label", "Parc chiffré"), el("div", "stat-value", `${state.encrypted} %`), bar);

    const ev = el("div", "stat");
    ev.append(el("div", "stat-label", "Preuves collectées"), el("div", "stat-value", String(state.evidence)));

    const sc = el("div", "stat");
    sc.append(el("div", "stat-label", "Score"), el("div", "stat-value", String(state.score)));

    const phases = el("div", "stat");
    const list = el("ul", "phases");
    const currentIndex = PHASES.indexOf(currentPhase);
    PHASES.forEach((p, i) => {
      const li = el("li", null, p);
      if (i < currentIndex) li.classList.add("done");
      if (i === currentIndex) li.classList.add("current");
      list.append(li);
    });
    phases.append(el("div", "stat-label", "Phase (NIST)"), list);

    side.append(clock, enc, ev, sc, phases);
    return side;
  }

  function renderStage(node) {
    const stage = el("section", "stage");
    stage.append(el("span", "phase-badge", node.phase), el("h2", null, node.title));
    node.text.forEach((t) => stage.append(el("p", null, t)));

    (node.artifacts || []).forEach((a) => {
      const box = el("div", "artifact");
      box.append(el("div", "artifact-label", `▸ ${a.label}`), el("pre", null, a.content));
      stage.append(box);
    });

    stage.append(el("div", "question", node.question));
    const choices = el("div", "choices");
    node.choices.forEach((c, i) => {
      const btn = el("button", "choice");
      btn.append(el("span", "key", `[${String.fromCharCode(65 + i)}]`), document.createTextNode(c.label));
      btn.addEventListener("click", () => choose(node, c, stage, choices));
      choices.append(btn);
    });
    stage.append(choices);
    return stage;
  }

  // ---------- Application d'un choix ----------
  function choose(node, choice, stage, choicesBox) {
    const fx = Object.assign({ time: 0, score: 0, encrypted: 0, evidence: 0 }, choice.effects);

    state.history.push({
      clock: formatClock(state.elapsed),
      phase: node.phase,
      situation: node.title,
      decision: choice.label,
      verdict: choice.verdict,
      feedback: choice.feedback,
      effects: fx
    });

    state.elapsed += fx.time;
    state.score += fx.score;
    state.encrypted = clamp(state.encrypted + fx.encrypted, 0, 100);
    state.evidence = Math.max(0, state.evidence + fx.evidence);

    // On remplace les choix par le retour pédagogique
    choicesBox.remove();
    stage.append(renderFeedback(choice, fx));

    // Mise à jour de la barre latérale avec le nouvel état
    const oldSide = app.querySelector(".sidebar");
    oldSide.replaceWith(renderSidebar(node.phase));
  }

  function renderFeedback(choice, fx) {
    const titles = { good: "✔ Bonne décision", mixed: "⚠ Décision discutable", bad: "✖ Mauvaise décision" };
    const box = el("div", `feedback ${choice.verdict}`);
    box.append(el("h3", null, titles[choice.verdict]), el("p", null, choice.feedback));

    const deltas = el("div", "deltas");
    const addDelta = (text, positive) => deltas.append(el("span", `delta ${positive ? "pos" : "neg"}`, text));
    if (fx.score) addDelta(`score ${fx.score > 0 ? "+" : ""}${fx.score}`, fx.score > 0);
    if (fx.time) addDelta(`+${formatDuration(fx.time)}`, fx.time <= 15);
    if (fx.encrypted) addDelta(`chiffré +${fx.encrypted} %`, false);
    if (fx.evidence) addDelta(`preuves ${fx.evidence > 0 ? "+" : ""}${fx.evidence}`, fx.evidence > 0);
    box.append(deltas);

    const next = el("button", "btn", "Continuer ▶");
    next.addEventListener("click", () => {
      state.nodeId = choice.next;
      renderGame();
    });
    box.append(next);
    return box;
  }

  // ---------- Rapport final ----------
  function computeGrade() {
    const base = (Math.max(0, state.score) / scenario.maxScore) * 20;
    const penalty = state.encrypted / 10; // 10 % du parc chiffré = -1 point
    const bonus = Math.min(2, state.evidence * 0.3);
    return clamp(Math.round((base - penalty + bonus) * 2) / 2, 0, 20);
  }

  function mention(note) {
    if (note >= 16) return { text: "Excellent — réponse digne d'un CSIRT", cls: "good" };
    if (note >= 12) return { text: "Bien — quelques erreurs à corriger", cls: "good" };
    if (note >= 8) return { text: "Passable — l'entreprise a souffert", cls: "mixed" };
    return { text: "Insuffisant — à rejouer !", cls: "bad" };
  }

  function renderReport(endNode) {
    const note = computeGrade();
    const m = mention(note);
    app.innerHTML = "";
    const stage = el("section", "stage");

    const head = el("div", "report-head");
    const grade = el("div", `grade ${m.cls}`, `${note}/20`);
    const headText = el("div");
    headText.append(
      el("span", "phase-badge", "Rapport d'incident"),
      el("h2", null, `${scenario.title} — ${endNode.title}`),
      el("p", null, m.text)
    );
    head.append(grade, headText);
    stage.append(head);

    const stats = el("div", "stats-row");
    [
      ["Durée de l'incident", formatDuration(state.elapsed)],
      ["Parc chiffré", `${state.encrypted} %`],
      ["Preuves collectées", String(state.evidence)],
      ["Score", `${state.score} / ${scenario.maxScore}`]
    ].forEach(([label, value]) => {
      const c = el("div", "card");
      c.append(el("div", "stat-label", label), el("div", "stat-value", value));
      stats.append(c);
    });
    stage.append(stats);

    // Chronologie des décisions
    stage.append(el("h3", null, "Chronologie de vos décisions"));
    const table = el("table");
    const thead = el("tr");
    ["Heure", "Phase", "Décision", "Verdict", "Analyse"].forEach((h) => thead.append(el("th", null, h)));
    table.append(thead);
    const labels = { good: "BON", mixed: "MOYEN", bad: "ERREUR" };
    state.history.forEach((h) => {
      const tr = el("tr");
      tr.append(
        el("td", "mono", h.clock),
        el("td", null, h.phase),
        el("td", null, h.decision),
        el("td", `verdict ${h.verdict}`, labels[h.verdict]),
        el("td", null, h.feedback)
      );
      table.append(tr);
    });
    stage.append(table);

    // Leçons à retenir
    stage.append(el("h3", null, "Leçons à retenir"));
    const ul = el("ul");
    endNode.lessons.forEach((l) => ul.append(el("li", null, l)));
    stage.append(ul);

    // Actions
    const actions = el("div", "actions");
    const replay = el("button", "btn", "↻ Rejouer");
    replay.addEventListener("click", () => startScenario(scenario));
    const exportBtn = el("button", "btn ghost", "Exporter en JSON");
    exportBtn.addEventListener("click", () => exportJSON(note));
    const printBtn = el("button", "btn ghost", "Imprimer / PDF");
    printBtn.addEventListener("click", () => window.print());
    const home = el("button", "btn ghost", "Accueil");
    home.addEventListener("click", renderIntro);
    actions.append(replay, exportBtn, printBtn, home);
    stage.append(actions);

    app.append(stage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function exportJSON(note) {
    const report = {
      scenario: scenario.title,
      generated: new Date().toISOString(),
      note_sur_20: note,
      duree_minutes: state.elapsed,
      parc_chiffre_pourcent: state.encrypted,
      preuves: state.evidence,
      score: state.score,
      decisions: state.history
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = el("a");
    a.href = url;
    a.download = `rapport-${scenario.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Raccourcis clavier : A, B, C, D pour choisir, Entrée pour continuer
  document.addEventListener("keydown", (e) => {
    const key = e.key.toUpperCase();
    if (key === "ENTER") {
      const next = app.querySelector(".feedback .btn");
      if (next) next.click();
      return;
    }
    const index = key.charCodeAt(0) - 65;
    if (key.length === 1 && index >= 0 && index < 4) {
      const buttons = app.querySelectorAll(".choice");
      if (buttons[index]) buttons[index].click();
    }
  });

  renderIntro();
})();
