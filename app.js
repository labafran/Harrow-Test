// app.js - versión robusta para evitar problemas de timing / fetch / botones inertes
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    console.log('[app] init');

    // elementos
    const categorySelect = document.getElementById('categorySelect');
    const shuffleArea = document.getElementById('shuffleArea');
    const spreadArea = document.getElementById('spreadArea');
    const grid = document.getElementById('grid');
    const chosenSuitEl = document.getElementById('chosenSuit');
    const deckEl = document.getElementById('deck');
    const resetBtn = document.getElementById('resetBtn');

    // comprobaciones básicas
    if (!categorySelect || !shuffleArea || !spreadArea || !grid || !chosenSuitEl || !deckEl || !resetBtn) {
      console.error('[app] Faltan elementos en el HTML. Revisá que existan: categorySelect, shuffleArea, spreadArea, grid, chosenSuit, deck, resetBtn');
      return;
    }

    const suits = ["Hammers", "Keys", "Crowns", "Shields", "Books", "Stars"];
    let CARDS = [];
    let ready = false;

    // helpers
    const safeGetMeaning = (c) => {
      return c.meaning_upright || c.meaning || c.meaning_upr || '';
    };
    const safeGetReversed = (c) => {
      return c.meaning_reversed || c.reversed || c.meaning_rev || '';
    };

    function shuffleArray(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    // crea stack visual simple
    function createStack(n = 7) {
      deckEl.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const c = document.createElement('div');
        c.className = 'card';
        c.style.width = '8rem';
        c.style.height = '11rem';
        c.style.position = 'absolute';
        c.style.top = '0';
        c.style.left = '0';
        c.style.zIndex = `${100 - i}`;
        c.style.borderRadius = '8px';
        c.style.boxShadow = '0 8px 20px rgba(0,0,0,0.5)';
        c.style.background = 'linear-gradient(135deg,#1e293b,#0f172a)';
        deckEl.appendChild(c);
      }
    }

    // animación de barajar (usa GSAP si existe)
    function animateShuffle(cb) {
      const cards = Array.from(deckEl.children);
      if (typeof gsap === 'undefined') {
        console.warn('[app] GSAP no encontrado: hago animación fallback');
        // fallback: simple timeout
        cards.forEach((c, i) => {
          c.style.transform = `translate(${Math.random() * 40 - 20}px, ${Math.random() * 20 - 10}px) rotate(${Math.random() * 20 - 10}deg)`;
        });
        setTimeout(() => {
          cards.forEach(c => (c.style.transform = 'none'));
          if (cb) cb();
        }, 450);
        return;
      }

      gsap.killTweensOf(cards);
      const tl = gsap.timeline({ onComplete: cb });
      tl.to(cards, {
        duration: 0.16,
        x: () => Math.random() * 80 - 40,
        y: () => Math.random() * 40 - 20,
        rotation: () => Math.random() * 40 - 20,
        stagger: 0.03,
        ease: 'power1.inOut'
      }).to(cards, {
        duration: 0.22,
        x: 0,
        y: 0,
        rotation: 0,
        stagger: 0.02,
        ease: 'power2.out'
      });
    }

    // render 3x3
    function renderGrid(cardsToRender) {
      grid.innerHTML = '';
      let idx = 0;
      cardsToRender.forEach(c => {
        idx++;
        const inverted = Math.random() < 0.5;
        const el = document.createElement('div');
        el.className = 'card face-down';
        el.dataset.id = c.id || (`card-${idx}`);
        el.dataset.inverted = inverted ? '1' : '0';
        el.style.width = 'var(--card-w, 180px)';
        el.style.height = 'var(--card-h, 250px)';
        el.style.cursor = 'pointer';
        el.innerHTML = `
          <div class="card-face card-front">
            <div class="card-title font-bold">${c.name}${inverted ? ' (invertida)' : ''}</div>
            <div class="card-meaning text-sm mt-2 text-gray-600">${inverted ? safeGetReversed(c) : safeGetMeaning(c)}</div>
          </div>
          <div class="card-face card-back"></div>
        `;

        // flip handler (click + keyboard)
        el.addEventListener('click', () => {
          el.classList.toggle('face-up');
        });
        el.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            el.classList.toggle('face-up');
          }
        });
        grid.appendChild(el);
      });

      // animar la entrada si GSAP existe
      if (typeof gsap !== 'undefined') {
        gsap.from(grid.children, { scale: 0.8, y: 20, duration: 0.35, stagger: 0.05, ease: 'back.out(1.2)' });
      }
    }

    function disableSuitButtons(state) {
      const btns = document.querySelectorAll('.suit-btn');
      btns.forEach(b => b.disabled = !!state);
    }

    // flujo
    function startShuffle(suit) {
      console.log('[app] startShuffle', suit);
      if (!ready) {
        console.warn('[app] las cartas no están cargadas todavía.');
        return;
      }
      disableSuitButtons(true);
      categorySelect.classList.add('hidden');
      shuffleArea.classList.remove('hidden');
      spreadArea.classList.add('hidden');

      createStack(7);
      animateShuffle(() => {
        setTimeout(() => showSpread(suit), 350);
      });
    }

    function showSpread(suit) {
      shuffleArea.classList.add('hidden');
      spreadArea.classList.remove('hidden');
      chosenSuitEl.textContent = suit;

      const suitCards = CARDS.filter(x => String(x.suit) === String(suit));
      if (!suitCards || suitCards.length === 0) {
        console.warn('[app] No encontré cartas del suit', suit, '-> uso fallback de ese suit si existe');
        // fallback: generar 9 cartas sintéticas para evitar pantalla vacía
        const temp = [];
        for (let i = 1; i <= 9; i++) {
          temp.push({ id: `${suit}-${i}`, name: `${suit} ${i}`, meaning: 'Significado pendiente', reversed: 'Inverso pendiente', suit });
        }
        renderGrid(temp);
        disableSuitButtons(false);
        return;
      }

      const shuffled = (typeof gsap !== 'undefined' && gsap.utils && gsap.utils.shuffle)
        ? gsap.utils.shuffle(suitCards).slice(0, 9)
        : shuffleArray(suitCards).slice(0, 9);

      renderGrid(shuffled);
      disableSuitButtons(false);
    }

    function reset() {
      categorySelect.classList.remove('hidden');
      shuffleArea.classList.add('hidden');
      spreadArea.classList.add('hidden');
      disableSuitButtons(false);
    }

    // event delegation en el selector de categorías (más robusto que buscar botones antes)
    categorySelect.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.suit-btn');
      if (!btn) return;
      const suit = btn.dataset.suit;
      if (!suit) {
        console.warn('[app] botón sin data-suit');
        return;
      }
      startShuffle(suit);
    });

    // por si alguien dejó botones fuera de #categorySelect, también los escuchamos
    document.querySelectorAll('.suit-btn').forEach(b => {
      if (!b.dataset.__listenerAttached) {
        b.addEventListener('click', () => {
          const suit = b.dataset.suit;
          startShuffle(suit);
        });
        b.dataset.__listenerAttached = '1';
      }
    });

    resetBtn.addEventListener('click', reset);

    // carga de cards.json (con fallback si falla)
    async function loadCards() {
      const possiblePaths = ['cards.json', './cards.json', 'data/cards.json', './data/cards.json'];
      for (const p of possiblePaths) {
        try {
          console.log('[app] intentando cargar', p);
          const res = await fetch(p);
          if (!res.ok) {
            console.warn('[app] fetch', p, 'respondió', res.status);
            continue;
          }
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            CARDS = data;
            ready = true;
            console.log('[app] Cartas cargadas desde', p, '->', CARDS.length);
            return;
          }
        } catch (err) {
          console.warn('[app] error cargando', p, err);
        }
      }

      // fallback: generamos un mazo mínimo para que la app no muera
      console.warn('[app] No pude cargar cards.json. Uso mazo fallback (9 cartas por suit).');
      CARDS = [];
      suits.forEach(s => {
        for (let i = 1; i <= 9; i++) {
          CARDS.push({
            id: `${s}-${i}`,
            name: `${s} ${i}`,
            suit: s,
            meaning: `Significado de ${s} ${i}`,
            reversed: `Inverso de ${s} ${i}`
          });
        }
      });
      ready = true;
      console.log('[app] Mazo fallback creado:', CARDS.length);
    }

    // arrancamos
    loadCards().then(() => {
      reset();
      console.log('[app] listo');
      // imprime en consola para que verifiques fácil si JS se está ejecutando
      console.log('> Comprueba: busca "Cartas cargadas" o "Mazo fallback" en la consola.');
    }).catch(e => {
      console.error('[app] fallo en loadCards()', e);
      reset();
    });

  } // init end
})(); // IIFE end
