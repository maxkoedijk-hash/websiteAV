// Teksten per taal (de pagina zet lang="nl" of lang="en").
const isEn = document.documentElement.lang === 'en';
const T = isEn ? {
  soon: 'Sample coming soon', playing: 'Playing', failed: 'Could not play',
  email: 'Please enter a valid email address.',
  sending: 'Sending…', sent: 'Thanks! We’ve received your message and will be in touch soon.',
  error: 'Something went wrong. Please try again or email us at contact@aiconicvoices.com.',
} : {
  soon: 'Fragment volgt', playing: 'Speelt af', failed: 'Afspelen lukt niet',
  email: 'Vul een geldig e-mailadres in.',
  sending: 'Versturen…', sent: 'Bedankt! We hebben je bericht ontvangen en nemen snel contact met je op.',
  error: 'Er ging iets mis. Probeer het opnieuw of mail ons via contact@aiconicvoices.com.',
};

// Mobiel menu
const toggle = document.querySelector('.menu-toggle');
const links = document.getElementById('nav-links');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
links.addEventListener('click', (e) => {
  if (e.target.closest('a')) {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

// Stemfragmenten: één tegelijk afspelen. Zet het pad naar het mp3-bestand in data-sample.
let current = null;
document.querySelectorAll('.play').forEach((btn) => {
  btn.addEventListener('click', () => {
    const status = btn.closest('.voice, .case-voice').querySelector('.voice-status');
    const src = btn.dataset.sample;
    if (!src) {
      status.textContent = T.soon;
      return;
    }
    if (current && current.btn === btn && !current.audio.paused) {
      current.audio.pause();
      status.textContent = '';
      return;
    }
    if (current) {
      current.audio.pause();
      current.status.textContent = '';
    }
    const audio = new Audio(src);
    status.textContent = T.playing;
    audio.play().catch(() => { status.textContent = T.failed; });
    audio.addEventListener('ended', () => { status.textContent = ''; });
    current = { btn, audio, status };
  });
});

// Contactformulier: Netlify Forms vangt het bericht op en mailt het door naar contact@aiconicvoices.com.
const form = document.getElementById('contact-form');
const note = document.getElementById('form-note');
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = form.elements.email;
  if (!email.value || !email.checkValidity()) {
    note.textContent = T.email;
    email.focus();
    return;
  }
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  note.textContent = T.sending;
  try {
    const res = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString(),
    });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    note.textContent = T.sent;
  } catch {
    note.textContent = T.error;
  } finally {
    button.disabled = false;
  }
});

// Gezichten bovenaan: om de paar seconden zacht een ander gezicht uit de pool tonen.
const collage = document.querySelector('.collage');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (collage && !reduceMotion) {
  // Map van de foto's afleiden uit de eerste foto, zodat het ook werkt op /en/.
  const base = collage.querySelector('img').getAttribute('src').replace(/[^/]+$/, '');
  const pool = ['manuel', 'martine', 'alkan', 'machteld', 'joshua', 'shari', 'tom', 'zoe', 'hans',
    'annefleur', 'dasilvian', 'dominik', 'barbara', 'ferdi', 'cas', 'zineb', 'jules']
    .map((n) => `${base}${n}.jpg`);
  const slots = [...collage.querySelectorAll('figure')].map((fig) => {
    const first = fig.querySelector('img');
    const second = document.createElement('img');
    second.alt = '';
    fig.appendChild(second);
    return { layers: [first, second], front: 0, src: first.getAttribute('src') };
  });
  // Alle plekken komen om de beurt aan bod, in een steeds andere volgorde.
  let queue = [];
  const nextSlot = () => {
    if (!queue.length) queue = slots.map((_, i) => i).sort(() => Math.random() - 0.5);
    return slots[queue.shift()];
  };
  setInterval(() => {
    if (document.hidden) return;
    const slot = nextSlot();
    const shown = new Set(slots.map((s) => s.src));
    const options = pool.filter((src) => !shown.has(src));
    const next = options[Math.floor(Math.random() * options.length)];
    const oldLayer = slot.layers[slot.front];
    const newLayer = slot.layers[1 - slot.front];
    slot.front = 1 - slot.front;
    slot.src = next;
    newLayer.onload = () => {
      // Nieuw gezicht komt bovenop en landt zacht; daarna blijft het gewoon staan.
      oldLayer.classList.remove('is-top');
      newLayer.classList.add('is-top', 'is-visible');
      setTimeout(() => {
        // Oude laag (nu volledig bedekt) zonder animatie klaarzetten voor de volgende keer.
        oldLayer.classList.add('is-reset');
        oldLayer.classList.remove('is-visible');
        void oldLayer.offsetWidth;
        oldLayer.classList.remove('is-reset');
      }, 1500);
    };
    newLayer.src = next;
  }, 1800);
}

// Video's: pas na een klik laden (sneller en zonder YouTube-cookies vooraf).
document.querySelectorAll('.video-embed button[data-yt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0`;
    frame.title = btn.querySelector('img')?.alt || 'Video';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    btn.replaceWith(frame);
  });
});
