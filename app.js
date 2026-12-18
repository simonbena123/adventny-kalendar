const $ = id => document.getElementById(id);
const grid = $('grid'), modal = $('modal');
const read = key => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
let opened = read('advent-opened'), used = read('advent-used');

function date(n) { return new Date('2026-12-' + String(n).padStart(2, '0') + 'T00:00:00+01:00'); }
function unlocked(n) { return Date.now() >= date(n).getTime(); }
function el(tag, text) { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; return node; }
function action(text, fn) { const b = el('button', text); b.className = 'action'; b.type = 'button'; b.addEventListener('click', fn); return b; }
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function symbol(kind) {
  const span = el('span'); span.className = 'symbol'; span.setAttribute('aria-hidden', 'true');
  const paths = {
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    heart: '<path d="M20.8 8.6c0 4.2-8.8 9.4-8.8 9.4S3.2 12.8 3.2 8.6a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z"/>',
    gift: '<rect x="4" y="9" width="16" height="12" rx="1"/><path d="M3 9h18M12 9v12M12 9C3 9 5 1 9 4c2 1 3 5 3 5s1-4 3-5c4-3 6 5-3 5Z"/>'
  };
  span.innerHTML = '<svg viewBox="0 0 24 24">' + paths[kind] + '</svg>';
  return span;
}
function render() {
  grid.replaceChildren();
  const today = Array.from({ length: 24 }, (_, i) => i + 1).find(n => unlocked(n) && Date.now() < date(n).getTime() + 86400000);
  for (let n = 1; n <= 24; n++) {
    const seen = opened.includes(n) && unlocked(n);
    const b = el('button'); b.className = 'door' + (seen ? ' opened' : '') + (n === today && !seen ? ' today' : '');
    b.type = 'button';
    b.append(Object.assign(el('span', String(n).padStart(2, '0')), { className: 'num' }), symbol(seen ? 'heart' : unlocked(n) ? 'gift' : 'lock'));
    b.setAttribute('aria-label', n + '. december, ' + (seen ? 'otvorené' : unlocked(n) ? 'pripravené na otvorenie' : 'zamknuté'));
    b.addEventListener('click', () => show(n));
    grid.append(b);
  }
  const total = new Set(opened.filter(n => Number.isInteger(n) && n >= 1 && n <= 24 && unlocked(n))).size;
  $('progress-label').textContent = total + '/24 otvorených prekvapení';
  $('progress-fill').style.width = (total / 24 * 100) + '%';
  $('progress-track').setAttribute('aria-valuenow', total);
}
function snow() {
  const layer = $('snowfall');
  for (let i = 0; i < 48; i++) {
    const f = el('span', i % 5 === 0 ? '✦' : i % 3 === 0 ? '❄' : '•');
    f.className = 'snow'; f.style.left = Math.random() * 100 + '%';
    f.style.fontSize = (5 + Math.random() * 8) + 'px';
    f.style.animationDuration = (12 + Math.random() * 16) + 's';
    f.style.animationDelay = -(Math.random() * 24) + 's'; layer.append(f);
  }
}
function markOpened(n) {
  if (!opened.includes(n)) { opened.push(n); save('advent-opened', opened); render(); }
}
function show(n) {
  const d = $('detail'); d.replaceChildren(el('h2', n + '. december'));
  const c = window.DAYS && window.DAYS[n];
  if (!unlocked(n)) d.append(el('p', 'Toto prekvapenie sa odomkne až ' + n + '. decembra. ♡'));
  else if (!c) d.append(el('p', 'Prekvapenie sa ešte pripravuje. ♡'));
  else {
    markOpened(n);
    if (c.type === 'puzzle') renderPuzzle(d, c);
    else if (c.type === 'memory_game') renderMemoryGame(d, c);
    else if (c.type === 'wordle') renderWordle(d, c);
    else if (c.type === 'riddle') renderRiddle(d, c);
    else if (c.type === 'matching_game') renderMatchingGame(d, c);
    else if (c.type === 'quote_matching_game') renderQuoteMatchingGame(d, c);
    else if (c.type === 'gift_pick') renderGiftPick(d, c, n);
    else if (c.type === 'photo_flashback') renderPhotoFlashback(d, c);
    else if (c.type === 'letter') renderLetter(d, c);
    else if (c.type === 'voucher') renderVoucher(d, c, n);
    else if (c.type === 'scratch') renderScratch(d, c);
    else if (['photo', 'video', 'audio'].includes(c.type)) renderMedia(d, c);
    else renderText(d, c);
  }
  if (!modal.open) modal.showModal();
}
function renderPhotoFlashback(d, c) {
  const wrap = el('article'); wrap.className = 'photo-flashback';
  const date = el('div', c.flashbackDate || '13. DECEMBER 2025'); date.className = 'flashback-date';
  const quote = el('h3', '„' + (c.flashbackQuote || '') + '“'); quote.className = 'flashback-quote';
  const attribution = el('p', c.flashbackAttribution || ''); attribution.className = 'flashback-attribution';
  const center = el('div'); center.className = 'flashback-center'; center.append(quote, attribution);
  const photos = Array.isArray(c.gallery) ? c.gallery.slice(0, 16) : [];
  const gallery = el('div'); gallery.className = 'flashback-gallery';
  photos.forEach((src, i) => { const frame = el('figure'); frame.className = 'flashback-photo photo-' + i; const img = el('img'); img.src = src; img.alt = 'Naša spomienka ' + (i + 1); img.loading = 'lazy'; frame.append(img); gallery.append(frame); });
  gallery.append(center);
  const footer = el('p', c.flashbackFooter || ''); footer.className = 'flashback-footer';
  wrap.append(date);
  if (photos.length) wrap.append(gallery);
  else { gallery.classList.add('flashback-empty'); gallery.append(center); wrap.append(gallery); }
  if (footer.textContent) wrap.append(footer);
  d.append(wrap);
}
function renderGiftPick(d, c, n) {
  const prizes = Array.isArray(c.prizes) ? c.prizes.slice(0, 4) : [];
  if (prizes.length !== 4 || prizes.some(x => typeof x !== 'string' || !x.trim())) {
    d.append(el('p', 'Darčeky sa nepodarilo načítať. Skús obnoviť stránku. ♡'));
    return;
  }
  const wrap = el('section'); wrap.className = 'gift-pick';
  const intro = el('p', c.text || 'Vyber si jeden darček, bubi. Každý skrýva malé prekvapenie, ale vybrať si môžeš iba jeden. ♡');
  intro.style.cssText = 'text-align:center;margin:8px 0 18px';
  const grid = el('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0';
  const key = 'advent-gift-' + n;
  let chosen = localStorage.getItem(key);
  const reveal = () => {
    wrap.querySelector('.gift-result')?.remove();
    if (chosen === null) return;
    const i = Number(chosen);
    if (!Number.isInteger(i) || i < 0 || i > 3) { chosen = null; localStorage.removeItem(key); return; }
    const result = el('section'); result.className = 'gift-result';
    result.style.cssText = 'text-align:center;padding:12px 4px;animation:gift-result-in .5s ease';
    result.append(el('div', '✨'), el('h3', 'Toto si vyhrala, bubi! ♡'), el('p', prizes[i]), el('p', 'A pozri, čo všetko si ešte mohla dostať…'));
    const others = el('div'); others.style.cssText = 'margin-top:12px;padding:10px;border-radius:14px;background:#f6e8df;text-align:left';
    prizes.forEach((prize, j) => { if (j !== i) { const p = el('p', '🎁 ' + prize); p.style.margin = '7px 0'; others.append(p); } });
    result.append(others); wrap.append(result);
  };
  prizes.forEach((prize, i) => {
    const b = el('button'); b.type = 'button'; b.className = 'gift-card';
    b.style.cssText = 'min-height:118px;border:1px solid #d8b9b5;border-radius:18px;background:linear-gradient(145deg,#fff8ef,#f1d8d5);color:#742e3c;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;box-shadow:0 5px 14px #742e3c12';
    b.append(el('span', '🎁'), el('small', 'Darček ' + (i + 1)));
    b.querySelector('span').style.fontSize = '38px';
    if (chosen !== null) {
      b.disabled = true;
      b.style.opacity = String(i === Number(chosen) ? 1 : .22);
      b.style.filter = i === Number(chosen) ? 'none' : 'grayscale(1)';
      if (i === Number(chosen)) b.style.outline = '2px solid #b88a43';
    } else {
      b.addEventListener('click', () => {
        if (chosen !== null) return;
        chosen = String(i); localStorage.setItem(key, chosen);
        b.style.transform = 'scale(1.08)';
        setTimeout(() => { grid.querySelectorAll('button').forEach((x, j) => {
          x.disabled = true; x.style.opacity = j === i ? '1' : '.22'; x.style.filter = j === i ? 'none' : 'grayscale(1)';
          if (j === i) x.style.outline = '2px solid #b88a43';
        }); reveal(); }, 350);
      });
    }
    grid.append(b);
  });
  wrap.append(intro, grid); d.append(wrap); reveal();
}
function renderPuzzle(d,c){d.append(el('h3',c.title||'Puzzle našej spomienky ♡'));if(c.text){const p=el('p',c.text);p.style.cssText='white-space:pre-wrap;text-align:center;line-height:1.55';d.append(p)}if(!c.puzzleSrc){d.append(el('p','Fotku puzzle sa nepodarilo načítať. ♡'));return}const size=10,total=100,board=el('div'),status=el('p','Poskladaj všetkých 100 dielikov. Vyber dva dieliky a vymeň ich. ♡'),stats=el('p','Správne dieliky: 0/100 · Ťahy: 0');board.style.cssText='display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:2px;width:100%;max-width:620px;margin:16px auto;touch-action:manipulation';status.style.cssText='text-align:center;min-height:42px;font-size:14px';stats.style.cssText='text-align:center;font-weight:600;color:#742e3c';let tiles=shuffle(Array.from({length:total},(_,i)=>i)),selected=null,moves=0,solved=false;const buttons=[];function paint(){let correct=0;tiles.forEach((tile,slot)=>{const b=buttons[slot];b.style.backgroundPosition=(tile%size*100/(size-1))+'% '+(Math.floor(tile/size)*100/(size-1))+'%';b.style.outline=selected===slot?'2px solid #a75c6a':'';if(tile===slot)correct++});stats.textContent='Správne dieliky: '+correct+'/100 · Ťahy: '+moves;if(correct===total){solved=true;status.textContent=c.success||'Podarilo sa ti poskladať nás! ❤️ Vedel som, že to zvládneš, bubi. ♡';status.style.fontWeight='700'}}function reset(){tiles=shuffle(Array.from({length:total},(_,i)=>i));selected=null;moves=0;solved=false;status.textContent='Skús to znova, bubi. ♡';paint()}for(let i=0;i<total;i++){const b=el('button');b.type='button';b.setAttribute('aria-label','Dielik '+(i+1));b.style.cssText='aspect-ratio:1;min-width:0;padding:0;border:1px solid #fff8f0;border-radius:2px;background-image:url("'+c.puzzleSrc+'");background-size:1000% 1000%;background-repeat:no-repeat;cursor:pointer;touch-action:manipulation';b.addEventListener('click',()=>{if(solved)return;if(selected===null){selected=i;paint();return}if(selected===i){selected=null;paint();return}[tiles[selected],tiles[i]]=[tiles[i],tiles[selected]];selected=null;moves++;paint()});buttons.push(b);board.append(b)}d.append(stats,board,status,action('Zamiešať dieliky znova ↻',reset));paint()}
function renderMemoryGame(d, c) {
  d.append(el('h3', c.title || 'Pexeso našich spomienok ♡'));
  if (c.text) { const intro = el('p', c.text); intro.style.cssText = 'white-space:pre-wrap;text-align:center;line-height:1.55'; d.append(intro); }
  const photos = Array.isArray(c.memoryPhotos) && c.memoryPhotos.length === 18 ? c.memoryPhotos : null;
  if (!photos) { d.append(el('p', 'Fotky do pexesa sa nepodarilo načítať. ♡')); return; }
  const deck = shuffle(photos.flatMap((src, pair) => [{src,pair},{src,pair}]));
  const board = el('div');
  board.className = 'memory-board'; board.style.cssText = 'display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin:16px auto;width:100%;max-width:560px';
  const status = el('p', 'Nájdi všetkých 18 dvojíc. Veľa šťastia, bubi! ♡');
  status.style.cssText = 'text-align:center;min-height:42px;font-size:14px';
  const stats = el('p', 'Nájdené dvojice: 0/18 · Ťahy: 0');
  stats.style.cssText = 'text-align:center;font-weight:600;color:#742e3c';
  let first = null, locked = false, found = 0, moves = 0;
  const buttons = [];
  function paintStats() { stats.textContent = 'Nájdené dvojice: ' + found + '/18 · Ťahy: ' + moves; }
  deck.forEach((card, index) => {
    const b = el('button', '♡');
    b.type = 'button'; b.setAttribute('aria-label', 'Zakrytá kartička');
    b.style.cssText = 'aspect-ratio:1;min-width:0;padding:2px;border:1px solid #d8b9b5;border-radius:9px;background:linear-gradient(145deg,#fff8ef,#f0d9df);color:#742e3c;font:700 clamp(20px,6vw,32px) system-ui;box-shadow:0 3px 8px #742e3c12;transition:transform .18s,background .18s';
    b.addEventListener('click', () => {
      if (locked || b.disabled || b.dataset.flipped === '1') return;
      b.dataset.flipped = '1'; b.replaceChildren(); const img = el('img'); img.src = card.src; img.alt = 'Spomienka'; img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:9px;display:block'; b.append(img); b.setAttribute('aria-label', 'Odkrytá kartička');
      b.style.background = '#fffaf2'; b.style.transform = 'rotateY(180deg)';
      if (first === null) { first = index; return; }
      moves++; const firstIndex = first; first = null;
      if (deck[firstIndex].pair === card.pair) {
        found++; [buttons[firstIndex], b].forEach(x => { x.disabled = true; x.style.background = '#e6eee2'; x.style.borderColor = '#a5b99c'; x.style.opacity = '.82'; });
        paintStats();
        if (found === 18) { status.textContent = c.success || 'Našla si všetkých 18 dvojíc! Každá jedna mi pripomína, aké mám šťastie, že ťa mám. ♡'; status.style.fontWeight = '700'; }
        else status.textContent = 'Jupíí, našla si dvojicu! Pokračuj, bubi. ♡';
      } else {
        locked = true; status.textContent = 'Nie sú to rovnaké kartičky. Skús ešte raz! ♡'; paintStats();
        setTimeout(() => {
          [buttons[firstIndex], b].forEach(x => { x.dataset.flipped = '0'; x.replaceChildren(document.createTextNode('♡')); x.setAttribute('aria-label','Zakrytá kartička'); x.style.background = 'linear-gradient(145deg,#fff8ef,#f0d9df)'; x.style.transform = ''; });
          locked = false;
        }, 850);
      }
    });
    buttons.push(b); board.append(b);
  });
  const reset = action('Zamiešať a hrať znova ↻', () => renderMemoryGame(d, c));
  d.append(stats, board, status, reset);
}
function renderText(d, c) {
  if (c.title) d.append(el('h3', c.title));
  const p = el('p', c.text || '♡'); p.style.whiteSpace = 'pre-wrap'; d.append(p);
}
function renderLetter(d, c) {
  const letter = el('article'); letter.className = 'love-letter';
  const ornament = el('div', '✧ ❦ ✧'); ornament.className = 'letter-ornament'; letter.append(ornament);
  if (c.title) letter.append(el('h3', c.title));
  const p = el('p', c.text || ''); letter.append(p);
  const signature = el('div', 's láskou tvoj Šimi'); signature.className = 'letter-end'; letter.append(signature);
  d.append(letter);
}
function renderVoucher(d, c, n) {
  renderText(d, c);
  const isUsed = used.includes(n);
  d.append(action(isUsed ? 'Voucher už bol uplatnený ♡' : 'Uplatniť voucher ♡', () => {
    if (used.includes(n)) return;
    used.push(n); save('advent-used', used);
    show(n);
  }));
}
function renderScratch(d, c) {
  if (c.title) d.append(el('h3', c.title));
  const cover = el('button', '✨ Odhaľ svoje prekvapenie ✨');
  cover.className = 'action'; cover.type = 'button';
  const p = el('p', c.text || '♡'); p.style.whiteSpace = 'pre-wrap'; p.hidden = true;
  cover.addEventListener('click', () => { p.hidden = false; cover.disabled = true; cover.textContent = 'Prekvapenie odhalené ♡'; });
  d.append(cover, p);
}
function renderMedia(d, c) {
  if (c.title) d.append(el('h3', c.title));
  if (c.text) { const p = el('p', c.text); p.style.whiteSpace = 'pre-wrap'; d.append(p); }
  if (c.src) {
    const media = el(c.type === 'photo' ? 'img' : c.type);
    media.src = c.src; media.style.maxWidth = '100%';
    if (c.type !== 'photo') media.controls = true;
    else media.alt = c.title || 'Spomienka';
    d.append(media);
  } else d.append(el('p', 'Médium sa nepodarilo načítať. ♡'));
}

function renderWordle(d, c) {
  const answer = 'PRDKA';
  d.append(el('h3', c.title || 'Wordle ♡'));
  if (c.text) {
    const hint = el('p', c.text);
    hint.style.cssText = 'white-space:pre-wrap;text-align:center;line-height:1.65;margin:10px 0 18px';
    d.append(hint);
  }
  const board = el('div');
  board.style.cssText = 'display:grid;grid-template-rows:repeat(6,42px);gap:7px;max-width:290px;margin:18px auto';
  const input = el('input');
  input.type = 'text'; input.maxLength = 5; input.autocomplete = 'off';
  input.autocapitalize = 'characters'; input.spellcheck = false;
  input.placeholder = 'NAPÍŠ 5 PÍSMEN';
  input.style.cssText = 'width:100%;max-width:290px;margin:8px auto;padding:13px;border:1px solid #d8b9b5;border-radius:12px;font:700 18px system-ui;letter-spacing:4px;text-align:center;text-transform:uppercase;color:#742e3c;background:#fffaf2;display:block';
  const submit = action('Potvrdiť tip ♡', submitGuess);
  const reset = action('Resetovať hru ↻', resetGame);
  const status = el('p', 'Máš 6 pokusov. Veľa šťastia! ♡');
  status.style.cssText = 'min-height:42px;text-align:center;font-size:14px';
  let guesses = [], finished = false;
  function paint() {
    board.replaceChildren();
    for (let row = 0; row < 6; row++) {
      const line = el('div');
      line.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:6px';
      for (let col = 0; col < 5; col++) {
        const cell = el('div');
        const guess = guesses[row];
        cell.textContent = guess ? guess.word[col] : '';
        let color = '#fffaf2', ink = '#742e3c', border = '#d8b9b5';
        if (guess) {
          color = guess.colors[col] === 'green' ? '#54865f' : guess.colors[col] === 'yellow' ? '#c3a044' : '#77777a';
          ink = '#ffffff'; border = color;
        }
        cell.style.cssText = 'display:grid;place-items:center;border:1px solid '+border+';border-radius:7px;background:'+color+';color:'+ink+';font:700 20px system-ui;min-width:0';
        line.append(cell);
      }
      board.append(line);
    }
  }
  function score(word) {
    const colors = Array(5).fill('gray');
    const remaining = {};
    for (let i = 0; i < 5; i++) {
      if (word[i] === answer[i]) colors[i] = 'green';
      else remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
    }
    for (let i = 0; i < 5; i++) {
      if (colors[i] === 'green') continue;
      if (remaining[word[i]] > 0) { colors[i] = 'yellow'; remaining[word[i]]--; }
    }
    return colors;
  }
  function submitGuess() {
    if (finished) return;
    const word = input.value.toUpperCase().replace(/[^A-Z]/g, '');
    if (word.length !== 5) { status.textContent = 'Napíš presne 5 písmen. ♡'; return; }
    const colors = score(word);
    guesses.push({word, colors});
    input.value = '';
    paint();
    if (word === answer) {
      finished = true; input.disabled = true; submit.disabled = true;
      status.textContent = 'ODHALILA SI SVOJU PRAVÚ IDENTITU. 💨😂';
    } else if (guesses.length === 6) {
      finished = true; input.disabled = true; submit.disabled = true;
      status.textContent = 'Šesť pokusov je za tebou! Tajné slovo bolo PRDKA. 😂';
    } else {
      status.textContent = 'Zostáva ' + (6 - guesses.length) + ' ' + (6 - guesses.length === 1 ? 'pokus' : 'pokusy') + '. Skús znova! ♡';
    }
  }
  function resetGame() {
    guesses = []; finished = false; input.disabled = false; submit.disabled = false;
    input.value = ''; status.textContent = 'Nová hra! Máš 6 pokusov. ♡'; paint(); input.focus();
  }
  input.addEventListener('input', () => { input.value = input.value.replace(/[^a-zA-Z]/g, '').slice(0,5).toUpperCase(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') submitGuess(); });
  d.append(board, input, submit, reset, status);
  paint();
}

function renderRiddle(d, c) {
  d.append(el('h3', c.title || 'Kde sme to boli? ♡'));
  const clues = el('p', c.text || ''); clues.style.whiteSpace = 'pre-wrap'; d.append(clues);
  const input = el('input'); input.placeholder = 'Napíš správnu odpoveď...'; input.autocomplete = 'off';
  input.style.cssText = 'width:100%;padding:14px;border:1px solid #d8b9b5;border-radius:12px;font:inherit;color:#742e3c;background:#fff7ef';
  const check = action('Overiť odpoveď ♡', verify), hint = action('Potrebujem ďalšiu nápovedu', () => {
    hint.hidden = true; const p = el('p', c.hint || 'Verím, že na to prídeš. ♡'); p.style.whiteSpace = 'pre-wrap'; d.insertBefore(p, input);
  });
  const msg = el('p'); msg.setAttribute('aria-live', 'polite');
  function norm(v) { return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim(); }
  function verify() {
    if (!input.value.trim()) { msg.textContent = 'Najprv napíš svoju odpoveď. ♡'; return; }
    if (norm(input.value) === norm(c.answer || '')) {
      msg.textContent = c.success || 'Správne! Vedela som, že to uhádneš. ♡'; check.disabled = true; input.disabled = true; hint.hidden = true;
    } else msg.textContent = 'Skús ešte raz, láska. ♡';
  }
  input.addEventListener('keydown', e => { if (e.key === 'Enter') verify(); });
  d.append(input, check, hint, msg);
}
function renderQuoteMatchingGame(d, c) {
  d.append(el('h3', c.title || 'Kto to povedal? ♡'));
  if (c.text) { const p = el('p', c.text); p.style.whiteSpace = 'pre-wrap'; d.append(p); }
  const pairs = shuffle(Array.isArray(c.pairs) ? c.pairs.slice(0, 4) : []);
  if (pairs.length !== 4 || pairs.some(x => !x || typeof x.quote !== 'string' || !['Šimon', 'Lenka'].includes(x.person))) {
    d.append(el('p', 'Minihra ešte nie je kompletne pripravená. ♡')); return;
  }
  const area = el('div'); area.style.cssText = 'display:grid;gap:10px;margin-top:16px';
  const status = el('p', 'Pri každej hláške vyber, kto ju povedal. ♡');
  let found = 0;
  pairs.forEach(pair => {
    const card = el('section');
    card.style.cssText = 'padding:13px;border:1px solid #d8b9b5;border-radius:14px;background:#fffaf0;text-align:center';
    const quote = el('p', '„' + pair.quote + '“');
    quote.style.cssText = 'font:italic 17px/1.5 Georgia,serif;color:#742e3c;margin:4px 0 12px;white-space:pre-wrap';
    const choices = el('div'); choices.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';
    ['Šimon', 'Lenka'].forEach(person => {
      const b = action(person, () => {
        if (b.disabled) return;
        if (person === pair.person) {
          b.disabled = true; b.textContent = person + ' ✓'; b.style.background = '#dce8d8'; b.style.borderColor = '#8ba58a';
          choices.querySelectorAll('button').forEach(x => { x.disabled = true; if (x !== b) x.style.opacity = '.4'; });
          card.style.borderColor = '#8ba58a'; found++;
          status.textContent = found === 4 ? (c.success || 'Všetky hlášky si správne priradila! 😂♡') : 'Správne! Máš ' + found + ' zo 4. ♡';
        } else {
          status.textContent = 'Toto nie je ono, skús ešte raz. 😂';
          b.disabled = true; b.style.opacity = '.4';
        }
      });
      b.style.cssText += ';min-height:42px;border-radius:10px';
      choices.append(b);
    });
    card.append(quote, choices); area.append(card);
  });
  d.append(area, status);
}
function renderMatchingGame(d, c) {
  d.append(el('h3', c.title || 'Naše spoločné spomienky ♡'));
  if (c.text) { const p = el('p', c.text); p.style.whiteSpace = 'pre-wrap'; d.append(p); }
  const pairs = (Array.isArray(c.pairs) ? c.pairs : []).slice(0, 4);
  if (pairs.length !== 4) { d.append(el('p', 'Minihra ešte nie je kompletne pripravená. ♡')); return; }
  const photos = shuffle(pairs.map((pair, i) => ({ ...pair, original: i })));
  const labels = shuffle(pairs.map((pair, i) => ({ label: pair.label, original: i })));
  const area = el('div'); area.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px';
  const status = el('p', 'Vyber fotku a potom spomienku, ktorá k nej patrí. ♡');
  let selected = null, found = 0;
  const photoButtons = [], labelButtons = [];
  photos.forEach((pair, i) => {
    const b = el('button'); b.type = 'button'; b.style.cssText = 'border:1px solid #d8b9b5;border-radius:12px;padding:7px;background:#fffaf0;min-width:0';
    const img = el('img'); img.src = pair.src; img.alt = 'Spomienka ' + (i + 1); img.style.cssText = 'width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px';
    b.append(img); b.addEventListener('click', () => choosePhoto(i)); photoButtons.push(b); area.append(b);
  });
  const labelsBox = el('div'); labelsBox.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px';
  labels.forEach((item, i) => {
    const b = action(item.label, () => chooseLabel(i)); b.style.borderRadius = '12px'; b.style.minHeight = '54px'; labelButtons.push(b); labelsBox.append(b);
  });
  function choosePhoto(i) {
    if (photoButtons[i].disabled) return;
    selected = i; photoButtons.forEach((b, j) => b.style.outline = j === i ? '3px solid #a75c6a' : '');
    status.textContent = 'Teraz vyber spomienku, ktorá patrí k tejto fotke. ♡';
  }
  function chooseLabel(i) {
    if (selected === null || labelButtons[i].disabled) { status.textContent = 'Najprv vyber jednu fotku. ♡'; return; }
    if (photos[selected].original === labels[i].original) {
      photoButtons[selected].disabled = true; labelButtons[i].disabled = true;
      photoButtons[selected].style.opacity = '.55'; labelButtons[i].textContent += ' ✓';
      found++; selected = null; photoButtons.forEach(b => b.style.outline = '');
      status.textContent = found === 4 ? (c.success || 'Všetky spomienky si uhádla! Som rád, že ich mám práve s tebou. ♡') : 'Toto je ono! Máš ' + found + ' zo 4. ♡';
    } else { status.textContent = 'Skús inú spomienku, táto k fotke nepatrí. ♡'; }
  }
  d.append(area, labelsBox, status);
}
$('close').addEventListener('click', () => modal.close());
$('calendar').addEventListener('click', () => {
  grid.hidden = false; grid.style.display = 'grid'; $('vouchers').hidden = true;
});
$('wallet').addEventListener('click', () => {
  grid.hidden = true; grid.style.display = 'none';
  const v = $('vouchers'); v.hidden = false; v.replaceChildren(el('h2', 'Moje vouchery'));
  const list = opened.filter(n => window.DAYS && window.DAYS[n] && window.DAYS[n].type === 'voucher' && unlocked(n));
  if (!list.length) v.append(el('p', 'Tvoje poukážky sa objavia tu. ♡'));
  for (const n of list) {
    const b = action((window.DAYS[n].title || (n + '. december')) + (used.includes(n) ? ' · Uplatnené' : ''), () => show(n));
    v.append(b);
  }
});
function tick() {
  const next = Array.from({ length: 24 }, (_, i) => i + 1).find(n => !unlocked(n));
  if (!next) { $('count').textContent = 'Veselé Vianoce ♡'; return; }
  const s = Math.max(0, Math.floor((date(next).getTime() - Date.now()) / 1000));
  $('count').textContent = 'Ďalšie prekvapenie za ' + Math.floor(s / 86400) + 'd ' + (Math.floor(s / 3600) % 24) + 'h ' + (Math.floor(s / 60) % 60) + 'm ' + (s % 60) + 's';
}
snow(); render(); tick();
setInterval(tick, 1000); setInterval(render, 30000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
