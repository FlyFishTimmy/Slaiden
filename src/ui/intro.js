// The first time you're both in the room: a little cinematic tour of the valley
// (what this place is and what you do here), then a short checklist that
// teaches the controls by doing them: walk, find each other, say hi, open the
// bag, go fishing. Each of you sees it once per room (remembered in this
// browser); you can replay it from Settings.

const $ = (id) => document.getElementById(id);
const seenKey = (code) => `slaiden.intro.${code}`;
export const WELCOME_GIFT = 50;

// Camera stops in the valley (native px) and what they're about.
const SHOTS = [
  { x: 156, y: 96, zoom: 4, text: (me, you) => `Far apart, but never really apart: ${me} and ${you} found a little valley that only the two of you can visit.` },
  { x: 104, y: 160, zoom: 7, text: () => 'Catch fish off the dock. Keep one of every kind in the tank to open the river, and then the sea.' },
  { x: 240, y: 100, zoom: 6.5, text: () => 'In the Pet House, eggs hatch into new friends. Build them habitats and more kinds of animals come along.' },
  { x: 52, y: 118, zoom: 5.5, text: () => 'The cottage, the garden and the whole valley start out bare. Grow things, decorate, and make it yours.' },
  { x: 148, y: 44, zoom: 6, text: () => 'Up the stairs is the town: clothes, seeds, an animal shelter, daily puzzles, and villagers who need a hand.' },
  { x: 156, y: 96, zoom: 4, text: () => 'Everything you do here, you do together, and it all stays, even when one of you is away. Ready?' },
];

const STEPS = [
  { title: 'Walk around', text: 'Use WASD or the arrow keys, or tap where you want to go.' },
  { title: 'Find each other', text: (you) => `Walk over to ${you} and stand side by side.` },
  { title: 'Say hi!', text: 'Tap 💬 (bottom left) for an emote or a message. On a keyboard: 1–4, or Enter to chat.' },
  { title: 'Open your Bag', text: 'Press B or tap Bag. Fish, crops and seeds you carry are in there.' },
  { title: 'Go fishing', text: 'Walk to the end of the dock and press Space (or tap the dock). Press again when a fish bites!' },
];

export function setupIntro(session, game, settings) {
  const { store, code } = session;
  const root = $('intro');
  let running = false, partnerSince = 0;
  // Seen the tour: remembered for you as a player (any device), and in this browser.
  const seen = () => !!localStorage.getItem(seenKey(code)) || !!session.player?.get()?.introSeen;

  const scene = () => game.scene.getScenes(true)[0];
  const partnerName = () => session.remotes.values().next().value?.name || 'your partner';
  const myName = () => session.profile.name || 'You';

  // ---------- the cinematic ----------
  function cinematic() {
    return new Promise((resolve) => {
      const v = game.scene.getScene('valley'), cam = v.cameras.main;
      running = true;
      session.typing = true;
      v.frozen = true;
      cam.stopFollow(); // the valley's camera follows you; the tour moves it by hand
      document.body.classList.add('cinema');
      root.hidden = false;
      root.innerHTML = '<div class="intro-bar top"></div><div class="intro-bar bottom"><p class="intro-caption"></p><div class="intro-hint">Tap or press Space to continue</div></div><button type="button" class="intro-skip">Skip intro ›</button><div class="intro-black"></div>';
      const cap = root.querySelector('.intro-caption');
      requestAnimationFrame(() => root.classList.add('on'));
      let i = -1, typer = null, full = '', auto = null, done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearInterval(typer); clearTimeout(auto);
        window.removeEventListener('keydown', onKey, true);
        root.removeEventListener('pointerdown', onTap);
        cam.pan(156, 96, 700, 'Sine.easeInOut', true);
        cam.zoomTo(4, 700, 'Sine.easeInOut', true);
        root.classList.remove('on');
        setTimeout(() => {
          root.hidden = true; root.innerHTML = '';
          document.body.classList.remove('cinema');
          v.frozen = false;
          session.typing = false;
          cam.startFollow(v.me.container, true, 0.12, 0.12);
          resolve();
        }, 750);
      };
      const next = () => {
        if (typer) { clearInterval(typer); typer = null; cap.textContent = full; scheduleAuto(); return; } // first tap finishes the line
        i++;
        if (i >= SHOTS.length) return finish();
        const s = SHOTS[i];
        cam.pan(s.x, s.y, 1800, 'Sine.easeInOut', true);
        cam.zoomTo(s.zoom, 1800, 'Sine.easeInOut', true);
        full = s.text(myName(), partnerName());
        cap.textContent = '';
        let k = 0;
        clearTimeout(auto);
        typer = setInterval(() => {
          cap.textContent = full.slice(0, ++k);
          if (k >= full.length) { clearInterval(typer); typer = null; scheduleAuto(); }
        }, 28);
      };
      const scheduleAuto = () => { clearTimeout(auto); auto = setTimeout(next, 4200); };
      const onKey = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); return finish(); }
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); next(); }
      };
      const onTap = (e) => { if (e.target.closest('.intro-skip')) return finish(); next(); };
      window.addEventListener('keydown', onKey, true);
      root.addEventListener('pointerdown', onTap);
      setTimeout(() => root.querySelector('.intro-black')?.classList.add('gone'), 60);
      setTimeout(next, 700);
    });
  }

  // ---------- the checklist ----------
  function tutorial() {
    return new Promise((resolve) => {
      const card = $('intro-card');
      let step = 0, walked = 0, last = null, said = false, timer = null, advancing = false;
      const offBubble = session.on((evt) => { if (evt.type === 'bubble' && evt.userId === 'me') said = true; });
      const render = (doneNow = false) => {
        const s = STEPS[step];
        card.hidden = false;
        card.innerHTML = '';
        const head = document.createElement('div');
        head.className = 'intro-card-head';
        head.innerHTML = `<span class="intro-kicker">Getting started · ${step + 1} / ${STEPS.length}</span>`;
        const skip = document.createElement('button');
        skip.type = 'button'; skip.className = 'intro-card-skip'; skip.textContent = 'Skip';
        skip.onclick = () => end(false);
        head.append(skip);
        const title = document.createElement('div');
        title.className = `intro-card-title${doneNow ? ' done' : ''}`;
        title.textContent = `${doneNow ? '✓ ' : ''}${s.title}`;
        const text = document.createElement('div');
        text.className = 'intro-card-text';
        text.textContent = typeof s.text === 'function' ? s.text(partnerName()) : s.text;
        const dots = document.createElement('div');
        dots.className = 'intro-dots';
        STEPS.forEach((_, k) => { const d = document.createElement('i'); if (k < step || (k === step && doneNow)) d.className = 'on'; dots.append(d); });
        card.append(head, title, text, dots);
      };
      const check = () => {
        if (advancing) return;
        const sc = scene(), me = sc?.me?.container;
        let ok = false;
        if (step === 0 && me) {
          if (last && last.scene === sc.scene.key) walked += Math.hypot(me.x - last.x, me.y - last.y);
          last = { x: me.x, y: me.y, scene: sc.scene.key };
          ok = walked > 40;
        } else if (step === 1 && me) {
          ok = [...(sc.actors?.values() || [])].some((a) => a.container && Math.hypot(a.container.x - me.x, a.container.y - me.y) < 30);
        } else if (step === 2) ok = said;
        else if (step === 3) ok = !$('bag-panel').hidden;
        else if (step === 4) ok = !!game.scene.getScene('valley')?.fishing?.active || game.scene.getScene('coast')?.fishing?.active;
        if (!ok) return;
        advancing = true;
        render(true);
        session.music?.jingle?.();
        setTimeout(() => {
          advancing = false;
          step++;
          if (step >= STEPS.length) end(true);
          else render();
        }, 1100);
      };
      const end = (finished) => {
        clearInterval(timer);
        offBubble();
        card.hidden = true;
        card.innerHTML = '';
        resolve(finished);
      };
      render();
      timer = setInterval(check, 250);
    });
  }

  function farewell(finished) {
    const panel = $('intro-done'), body = $('intro-done-body');
    const giftKey = `${seenKey(code)}.gift`;
    const gift = finished && !localStorage.getItem(giftKey) && !session.player?.get()?.giftPaid;
    if (gift) { store.add('coins', WELCOME_GIFT); localStorage.setItem(giftKey, '1'); session.player?.set({ giftPaid: Date.now() }); }
    body.innerHTML = '';
    const add = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; body.append(e); return e; };
    add('div', 'ac-kicker', finished ? 'You did it!' : 'All set');
    add('h2', 'level-title', 'Welcome home 💕');
    add('p', 'intro-done-text', 'Your ⭐ Home Level grows with everything you do together: fishing, gardening, hatching and adopting pets, decorating, daily puzzles and village requests. New things unlock as it grows.');
    add('p', 'intro-done-text', 'There\u2019s no rush and no way to lose. Press H (or ⚙) any time for help.');
    if (gift) add('p', 'intro-done-gift', `🎁 A welcome gift: ${WELCOME_GIFT} coins`);
    const go = add('button', 'btn primary', "Let's go!");
    go.type = 'button';
    panel.hidden = false;
    session.typing = true;
    const close = () => { panel.hidden = true; session.typing = false; };
    go.onclick = close;
    go.focus();
  }

  async function play() {
    if (running) return;
    running = true;
    localStorage.setItem(seenKey(code), new Date().toISOString());
    session.player?.set({ introSeen: Date.now() });
    settings?.close?.();
    if (scene()?.scene.key !== 'valley') { running = false; return session.ui.toast?.('The intro plays in the valley. Head down there and try again!'); }
    await cinematic();
    const finished = await tutorial();
    // let a cast finish before the welcome card pops up (up to a minute)
    const fishing = () => game.scene.getScene('valley')?.fishing?.active || game.scene.getScene('coast')?.fishing?.active;
    for (let t = 0; t < 120 && fishing(); t++) await new Promise((r) => setTimeout(r, 500));
    farewell(finished);
    running = false;
  }

  // Here first, alone: say what happens next, so the quiet valley isn't a puzzle.
  let waitCard = false;
  const showWait = (on) => {
    if (on === waitCard) return;
    waitCard = on;
    const card = $('intro-card');
    if (!on) { card.hidden = true; card.innerHTML = ''; return; }
    card.innerHTML = '';
    const add = (cls, text) => { const e = document.createElement('div'); e.className = cls; e.textContent = text; card.append(e); return e; };
    add('intro-kicker', 'Welcome to Slaiden');
    add('intro-card-title', 'Waiting for your partner');
    add('intro-card-text', `Send them your invite: tap “Copy invite” at the top (room ${code}). A little welcome tour starts as soon as you're both here. Until then, feel free to look around!`);
    card.hidden = false;
  };

  // Start once you're both here for the first time (in the valley, nothing open).
  setInterval(() => {
    if (running || seen()) return showWait(false);
    if (!session.remotes.size) { partnerSince = 0; showWait(!session.typing); return; }
    showWait(false);
    partnerSince ||= Date.now();
    if (Date.now() - partnerSince < 2000) return; // give the partner a moment to appear
    if (scene()?.scene.key !== 'valley' || session.typing || session.deco?.active) return;
    play();
  }, 500);

  $('intro-replay').onclick = () => play();
  session.intro = { play };
}
