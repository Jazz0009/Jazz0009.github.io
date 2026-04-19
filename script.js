/* ===========================================================
   JAIMIN_KADIWAL.core — interactive logic
   - Boot sequence (once per device, skippable)
   - Pipeline stage tracking on scroll
   - Live telemetry (clock, temp)
   =========================================================== */

(() => {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const BOOT_FLAG = 'jk_boot_complete_v1';
  const boot      = $('#boot');
  const bootStage = $('#bootStage');
  const bootLog   = $('#bootLog');
  const bootSkip  = $('#bootSkip');
  const hud       = $('#hud');
  const clockLbl  = $('.clock-pulse');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------
  // Boot sequence
  // ---------------------------------------------------------
  const bootPhases = [
    {
      log: '[0.000] POWER GOOD',
      stage: `<div style="font-family:var(--font-mono);letter-spacing:.2em;color:var(--ink-dim);font-size:12px">— STANDBY —</div>`,
      duration: 350,
    },
    {
      log: '[0.350] VDD RAMP 0.00 → 1.20 V',
      stage: `
        <div class="vdd" role="presentation">
          <div class="vdd__label"><span>VDD</span><span id="vddReading">0.00 V</span></div>
          <div class="vdd__bar"><div class="vdd__fill" id="vddFill"></div></div>
        </div>`,
      duration: 1000,
      after: () => {
        const out = $('#vddReading');
        if (!out) return;
        let t0 = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / 900);
          out.textContent = (p * 1.20).toFixed(2) + ' V';
          if (p < 1) requestAnimationFrame(tick);
          else out.textContent = '1.20 V';
        };
        requestAnimationFrame(tick);
      },
    },
    {
      log: '[1.350] PLL LOCK @ 3.14 GHz ... <span class="ok">OK</span>',
      stage: `
        <svg class="scope" viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
          <rect x="6" y="6" width="308" height="98" class="scope__frame"/>
          <line x1="6"   y1="55"  x2="314" y2="55"  class="scope__grid"/>
          <line x1="80"  y1="10"  x2="80"  y2="100" class="scope__grid"/>
          <line x1="160" y1="10"  x2="160" y2="100" class="scope__grid"/>
          <line x1="240" y1="10"  x2="240" y2="100" class="scope__grid"/>
          <path class="scope__trace" d="
            M 10 55
            L 22 55 L 22 22 L 44 22 L 44 88 L 66 88 L 66 22
            L 88 22 L 88 88 L 110 88 L 110 22
            L 132 22 L 132 88 L 154 88 L 154 22
            L 176 22 L 176 88 L 198 88 L 198 22
            L 220 22 L 220 88 L 242 88 L 242 22
            L 264 22 L 264 88 L 286 88 L 286 22
            L 310 22
          "/>
        </svg>`,
      duration: 1200,
    },
    {
      log: '[2.550] RESET# 1 → 0 &nbsp; <span class="sig">(deasserted)</span>',
      stage: `
        <div class="reset-sig">
          <span class="reset-sig__label">RESET#</span>
          <svg class="reset-sig__wave" viewBox="0 0 180 40">
            <path d="M 0 10 L 90 10 L 90 30 L 180 30"
                  fill="none" stroke="var(--signal)" stroke-width="1.5"
                  stroke-dasharray="300" stroke-dashoffset="300">
              <animate attributeName="stroke-dashoffset" from="300" to="0" dur=".5s" fill="freeze"/>
            </path>
          </svg>
          <span class="reset-sig__label" style="color:var(--signal)">HIGH → LOW</span>
        </div>`,
      duration: 650,
    },
    {
      log: '[3.200] FETCH @ 0x0000_0000 ... boot_rom',
      stage: `
        <div class="hexrom" id="hexrom"></div>`,
      duration: 800,
      after: () => {
        const box = $('#hexrom');
        if (!box) return;
        const lines = [
          '0x0000_0000  : 0xDEAD_BEEF',
          '0x0000_0004  : 0xCAFE_BABE',
          '0x0000_0008  : 0x4A41_494D',  // "JAIM"
          '0x0000_000C  : 0x494E_5F4B',  // "IN_K"
          '0x0000_0010  : 0x4144_4957',  // "ADIW"
          '0x0000_0014  : 0x414C_0000',  // "AL  "
        ];
        lines.forEach((l, i) => {
          const div = document.createElement('div');
          div.className = 'hexrom__row';
          div.textContent = l;
          div.style.animationDelay = (i * 80) + 'ms';
          box.appendChild(div);
        });
      },
    },
    {
      log: '[4.000] LOAD JAIMIN_KADIWAL.core ... <span class="ok">OK</span>',
      stage: `<div style="font-family:var(--font-mono);color:var(--ink);letter-spacing:.18em;font-size:14px;text-align:center">
        JAIMIN_KADIWAL.core<br/>
        <span style="color:var(--ok);font-size:12px;letter-spacing:.12em">LOADED · 100%</span>
      </div>`,
      duration: 550,
    },
    {
      log: '[4.550] SYSTEM READY · <span class="sig">PIPELINE ONLINE</span>',
      stage: `<div style="font-family:var(--font-display);color:var(--signal);font-size:26px;font-weight:600;letter-spacing:.04em">SYSTEM READY</div>`,
      duration: 600,
    },
  ];

  function appendLog(html) {
    const line = document.createElement('div');
    line.innerHTML = html;
    bootLog.appendChild(line);
    bootLog.scrollTop = bootLog.scrollHeight;
  }

  function runBoot() {
    let i = 0;
    const next = () => {
      if (i >= bootPhases.length) {
        setTimeout(finishBoot, 350);
        return;
      }
      const phase = bootPhases[i++];
      bootStage.innerHTML = phase.stage;
      appendLog(phase.log);
      if (phase.after) try { phase.after(); } catch(e) { console.warn(e); }
      setTimeout(next, phase.duration);
    };
    next();
  }

  function finishBoot() {
    try { localStorage.setItem(BOOT_FLAG, '1'); } catch(e) {}
    boot.classList.add('is-done');
    hud.classList.add('is-ready');
    clockLbl?.classList.add('is-ready');
    // remove from DOM after transition
    setTimeout(() => boot.remove(), 700);
  }

  function skipBoot() {
    boot.classList.add('is-done');
    hud.classList.add('is-ready');
    clockLbl?.classList.add('is-ready');
    setTimeout(() => boot.remove(), 500);
    try { localStorage.setItem(BOOT_FLAG, '1'); } catch(e) {}
  }

  // Decide: run boot, or skip if previously seen
  let hasBooted = false;
  try { hasBooted = localStorage.getItem(BOOT_FLAG) === '1'; } catch(e) {}

  if (hasBooted || prefersReducedMotion) {
    skipBoot();
  } else {
    bootSkip?.addEventListener('click', skipBoot);
    // small delay so CSS is settled
    setTimeout(runBoot, 120);
  }

  // ---------------------------------------------------------
  // Pipeline stage tracking on scroll
  // ---------------------------------------------------------
  const sections  = $$('.stage');
  const pstages   = $$('.pstage');
  const pstageMap = Object.fromEntries(pstages.map(p => [p.dataset.stage, p]));
  const pcLines   = {
    IF:  'PC := 0x0000_0000',
    ID:  'DECODE: extract_operands(self)',
    EX:  'EXEC: dispatch_to_functional_units()',
    MEM: 'LOAD: prior_experience[]',
    WB:  'WRITEBACK: → world[]',
  };

  function setActive(stageKey) {
    pstages.forEach(p => p.classList.toggle('is-active', p.dataset.stage === stageKey));
  }

  const io = new IntersectionObserver((entries) => {
    // Find the entry most in view
    let best = null;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      if (!best || e.intersectionRatio > best.intersectionRatio) best = e;
    }
    if (best) {
      const key = best.target.dataset.stage;
      if (key && pstageMap[key]) setActive(key);
    }
  }, {
    threshold: [0.25, 0.5, 0.75],
    rootMargin: '-20% 0px -30% 0px',
  });

  sections.forEach(s => io.observe(s));

  // Reveal animations on scroll for non-IF sections
  const revealables = $$('.stage:not(.stage--if) .section__title, .id__bio, .id__iword, .id__edu, .ex__grid, .mem__hierarchy, .wb__ring, .wb__foot, .wb__lede');
  revealables.forEach(el => el.classList.add('reveal'));

  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        revealIO.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  revealables.forEach(el => revealIO.observe(el));

  // ---------------------------------------------------------
  // Live telemetry — small wobble on CLK & TEMP to feel alive
  // ---------------------------------------------------------
  const telemClk  = $('#telemClk');
  const telemTemp = $('#telemTemp');
  let tempBase = 42;
  setInterval(() => {
    if (!telemClk) return;
    // CLK wobbles ± 0.02 GHz around 3.14
    const clk = (3.14 + (Math.random() - 0.5) * 0.04).toFixed(2);
    telemClk.textContent = clk + ' GHz';
    // temp wanders slowly between 40-46
    tempBase += (Math.random() - 0.5) * 0.4;
    tempBase = Math.max(40, Math.min(46, tempBase));
    telemTemp.textContent = Math.round(tempBase) + '°C';
  }, 1600);

  // ---------------------------------------------------------
  // Smooth scroll offset for HUD height (nav clicks)
  // ---------------------------------------------------------
  pstages.forEach(a => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || !id.startsWith('#')) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.pageYOffset - 56;
      window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  });

  // ---------------------------------------------------------
  // Konami-style reset: pressing "R" for 1s re-triggers boot
  // (not advertised, just a small easter egg for demo purposes)
  // ---------------------------------------------------------
  let rHoldTimer = null;
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'r' || e.repeat) return;
    if (rHoldTimer) return;
    rHoldTimer = setTimeout(() => {
      try { localStorage.removeItem(BOOT_FLAG); } catch(e) {}
      location.reload();
    }, 1000);
  });
  window.addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() !== 'r') return;
    clearTimeout(rHoldTimer); rHoldTimer = null;
  });

})();
