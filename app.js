'use strict';

/* =========================================================================
 * EstrelaPay — protótipo (referência visual do app Android)
 * Especificação completa em docs/ESPECIFICACAO.md
 * Toda a matemática fica no app; o cartão só serve para identificar (UID).
 * ========================================================================= */

const STORAGE_KEY = 'maquininha-banco:v1';
const HAS_NFC = 'NDEFReader' in window;

const $ = (sel, root = document) => root.querySelector(sel);
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const BRL_CENTS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
const DECIMAL = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Mostra centavos só quando existem (valores dos ajustes podem ter centavos). */
const fmt = v => (Number.isInteger(v) ? BRL : BRL_CENTS).format(v);
/** Arredonda em centavos para evitar erros de ponto flutuante. */
const money = v => Math.round(v * 100) / 100;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shortMoney = v => (v >= 1000 ? `${v / 1000}k` : String(v));
const clock = ts => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const buzz = p => { try { navigator.vibrate?.(p); } catch { /* sem vibração */ } };

/** Cores das etiquetas dos cartões físicos. Uma cor por cartão, sem repetir. */
const CARD_COLORS = [
  { id: 'roxo', name: 'Roxo', hex: '#7b3f9e' },
  { id: 'azul', name: 'Azul', hex: '#4fb3e8', light: true },
  { id: 'rosa', name: 'Rosa', hex: '#d63d8f' },
  { id: 'laranja', name: 'Laranja', hex: '#f08a24' },
  { id: 'vermelho', name: 'Vermelho', hex: '#d42a35' },
  { id: 'amarelo', name: 'Amarelo', hex: '#f2c230', light: true },
];
const NO_COLOR = { id: null, name: 'Sem cor', hex: '#3a4466' };
const colorOf = id => CARD_COLORS.find(c => c.id === id) ?? NO_COLOR;

/* ---------------------------------------------------------------- ícones */

const ICONS = {
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2"/><path d="M5 6l10-3 1 3"/>',
  credit: '<path d="M17 7L7 17"/><path d="M15 17H7V9"/>',
  debit: '<path d="M7 17L17 7"/><path d="M9 7h8v8"/>',
  transfer: '<path d="M4 8h15l-4-4"/><path d="M20 16H5l4 4"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 15h4"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  nfc: '<path d="M9 8.5a5 5 0 0 1 0 7"/><path d="M12.5 5.5a9 9 0 0 1 0 13"/><path d="M16 3a12.5 12.5 0 0 1 0 18"/><circle cx="5.5" cy="12" r="1.3"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
};
const icon = name => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

/* ---------------------------------------------------------------- estado */

function defaults() {
  return {
    settings: { initialBalance: 25000, shortcutAmount: 2000, showBalances: true },
    cards: [],          // { uid, label, color, createdAt }
    game: null,         // { startedAt, players: [{ uid, name, balance }], log: [] }
    lastRanking: null,  // { endedAt, players: [{ name, balance, color }] }
  };
}

/** Cartões antigos (sem cor) recebem a primeira cor livre. */
function migrate(s) {
  for (const c of s.cards) {
    if (CARD_COLORS.some(k => k.id === c.color)) continue;
    c.color = CARD_COLORS.find(k => !s.cards.some(o => o.color === k.id))?.id ?? null;
  }
  return s;
}

function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (s) return migrate({ ...d, ...s, settings: { ...d.settings, ...s.settings } });
  } catch { /* estado corrompido: recomeça */ }
  return d;
}

let state = load();
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

function normUid(raw) {
  const hex = String(raw).toUpperCase().replace(/[^0-9A-F]/g, '');
  return (hex.match(/.{1,2}/g) || []).join(':');
}
const cardByUid = uid => state.cards.find(c => c.uid === uid);
const playerByUid = uid => state.game?.players.find(p => p.uid === uid);
const cardColor = uid => colorOf(cardByUid(uid)?.color);
const lastDigits = uid => uid.replace(/:/g, '').slice(-4);
const showMoney = v => (state.settings.showBalances ? fmt(v) : 'R$ ••••••');
const swatch = color => `<span class="swatch-mini" style="--c:${color.hex}"></span>`;

function addLog(entry) {
  state.game.log.unshift({ at: Date.now(), ...entry });
  state.game.log = state.game.log.slice(0, 300);
}

/* ---------------------------------------------------------------- NFC */

/**
 * Inicia leitura Web NFC. Cada aproximação dispara onUid(serialNumber).
 * A leitura para quando o signal for abortado (ao fechar a tela).
 */
async function startNfc(signal, onUid, onStatus) {
  try {
    const reader = new NDEFReader();
    reader.onreading = e => {
      if (e.serialNumber) onUid(e.serialNumber);
      else onStatus('Cartão lido, mas sem número de série. Tente outro cartão.', true);
    };
    reader.onreadingerror = () => onStatus('Não consegui ler esse cartão. Afaste e aproxime de novo.', true);
    await reader.scan({ signal });
    onStatus('Pronto! Aproxime o cartão do celular');
  } catch (err) {
    if (err.name === 'AbortError') return;
    if (err.name === 'NotAllowedError') onStatus('Permissão de NFC negada. Libere nas configurações do site.', true);
    else if (err.name === 'NotReadableError') onStatus('NFC desligado ou ocupado. Ative o NFC do celular.', true);
    else onStatus(`Erro de NFC: ${err.message}`, true);
  }
}

/* ---------------------------------------------------------------- folha inferior */

let activeSheet = null;

function openSheet(build) {
  activeSheet?.close(null);
  return new Promise(resolve => {
    const body = $('#sheet-body');
    body.innerHTML = '';
    const el = document.createElement('div');
    body.append(el);
    const cleanups = [];
    let done = false;
    const ctx = {
      el,
      onClose: fn => cleanups.push(fn),
      close(value) {
        if (done) return;
        done = true;
        cleanups.forEach(fn => { try { fn(); } catch { /* ignora */ } });
        if (activeSheet === ctx) {
          activeSheet = null;
          $('#sheet').classList.add('hidden');
        }
        resolve(value);
      },
    };
    el.addEventListener('click', e => { if (e.target.closest('[data-x="cancel"]')) ctx.close(null); });
    activeSheet = ctx;
    $('#sheet').classList.remove('hidden');
    $('.sheet-panel').scrollTop = 0;
    build(ctx);
  });
}

$('.sheet-backdrop').addEventListener('click', () => activeSheet?.close(null));
document.addEventListener('keydown', e => { if (e.key === 'Escape') activeSheet?.close(null); });

/** Teclado numérico. Resolve com o valor (reais inteiros) ou null. */
function askAmount({ title, kicker = '', subtitle = '', initial = 0, okLabel = 'Continuar', tone = 'neutral' }) {
  return openSheet(ctx => {
    let digits = initial ? String(Math.floor(initial)) : '';
    ctx.el.className = `tone-${tone}`;
    ctx.el.innerHTML = `
      ${kicker ? `<div class="sheet-kicker">${esc(kicker)}</div>` : ''}
      <h2>${esc(title)}</h2>
      ${subtitle ? `<p class="muted">${subtitle}</p>` : ''}
      <div class="amount-display" id="amt"></div>
      <div class="chips">
        ${[100, 500, 1000, 2000, 5000].map(v => `<button class="chip" data-add="${v}">+${shortMoney(v)}</button>`).join('')}
        <button class="chip" data-clear>Limpar</button>
      </div>
      <div class="keypad">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map(k => `<button class="key" data-key="${k}">${k}</button>`).join('')}
      </div>
      <div class="sheet-actions">
        <button class="btn ghost" data-x="cancel">Cancelar</button>
        <button class="btn primary" id="amt-ok">${esc(okLabel)}</button>
      </div>`;
    const display = $('#amt', ctx.el);
    const ok = $('#amt-ok', ctx.el);
    const update = () => { display.textContent = fmt(Number(digits) || 0); ok.disabled = !(Number(digits) > 0); };
    const press = k => {
      if (k === '⌫') digits = digits.slice(0, -1);
      else if ((digits + k).length <= 9) digits = (digits + k).replace(/^0+/, '');
      update();
    };
    ctx.el.addEventListener('click', e => {
      const key = e.target.closest('[data-key]');
      const add = e.target.closest('[data-add]');
      if (key) press(key.dataset.key);
      else if (add) { digits = String(Math.min(999999999, (Number(digits) || 0) + Number(add.dataset.add))); update(); }
      else if (e.target.closest('[data-clear]')) { digits = ''; update(); }
    });
    ok.addEventListener('click', () => ctx.close(Number(digits)));
    const onKey = e => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('⌫');
      else if (e.key === 'Enter' && !ok.disabled) ctx.close(Number(digits));
    };
    document.addEventListener('keydown', onKey);
    ctx.onClose(() => document.removeEventListener('keydown', onKey));
    update();
  });
}

/**
 * Pede a apresentação de um cartão.
 * validate(uid) devolve uma mensagem de erro (continua esperando) ou null (aceita).
 * Resolve com o UID, com { action } se um botão extra for usado, ou null se cancelar.
 */
function scanCard({ title, kicker = '', hint = '', tone = 'accent', validate, extra = [], pills = '' }) {
  return openSheet(ctx => {
    ctx.el.className = `tone-${tone}`;
    ctx.el.innerHTML = `
      ${kicker ? `<div class="sheet-kicker">${esc(kicker)}</div>` : ''}
      <h2>${esc(title)}</h2>
      ${hint ? `<p class="muted">${hint}</p>` : ''}
      ${pills ? `<div class="step-pills">${pills}</div>` : ''}
      <div class="scan-zone"><div class="ring"></div><div class="ring"></div><div class="ring"></div><div class="card-ico">${icon('nfc')}</div></div>
      <p class="scan-status" id="scan-status">Aproxime o cartão do celular</p>
      <div class="sheet-actions">
        ${extra.map(x => `<button class="btn ${x.cls || 'primary'}" data-extra="${x.key}">${esc(x.label)}</button>`).join('')}
        <button class="btn ghost" data-x="cancel">Cancelar</button>
      </div>`;
    const status = $('#scan-status', ctx.el);
    const setStatus = (msg, isError = false) => {
      status.textContent = msg;
      status.className = 'scan-status';
      if (isError) { void status.offsetWidth; status.classList.add('error'); }
    };
    const handle = raw => {
      const uid = normUid(raw);
      const err = validate?.(uid);
      if (err) { setStatus(err, true); buzz([60, 40, 60]); return; }
      buzz(80);
      ctx.close(uid);
    };
    ctx.el.addEventListener('click', e => {
      const x = e.target.closest('[data-extra]');
      if (x) ctx.close({ action: x.dataset.extra });
    });

    if (!HAS_NFC) {
      setStatus('Este aparelho não tem leitor NFC.', true);
    } else {
      const ac = new AbortController();
      ctx.onClose(() => ac.abort());
      setStatus('Ativando NFC…');
      startNfc(ac.signal, handle, setStatus);
    }
  });
}

function askText({ title, message = '', initial = '', placeholder = '', okLabel = 'OK', validate }) {
  return openSheet(ctx => {
    ctx.el.innerHTML = `
      <h2>${esc(title)}</h2>
      ${message ? `<p class="muted">${message}</p>` : ''}
      <form>
        <input class="text-input" value="${esc(initial)}" placeholder="${esc(placeholder)}" maxlength="30" autocomplete="off">
        <p class="form-error"></p>
        <div class="sheet-actions">
          <button type="button" class="btn ghost" data-x="cancel">Cancelar</button>
          <button type="submit" class="btn primary">${esc(okLabel)}</button>
        </div>
      </form>`;
    const input = $('input', ctx.el);
    const error = $('.form-error', ctx.el);
    setTimeout(() => { input.focus(); input.select(); }, 60);
    $('form', ctx.el).addEventListener('submit', e => {
      e.preventDefault();
      const v = input.value.trim();
      const err = validate?.(v);
      if (err) { error.textContent = err; return; }
      ctx.close(v);
    });
  });
}

function confirmSheet({ title, message = '', okLabel = 'Confirmar', danger = false }) {
  return openSheet(ctx => {
    ctx.el.innerHTML = `
      <h2>${esc(title)}</h2>
      ${message ? `<p class="muted">${message}</p>` : ''}
      <div class="sheet-actions">
        <button class="btn ghost" data-x="cancel">Cancelar</button>
        <button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(okLabel)}</button>
      </div>`;
    $('[data-ok]', ctx.el).addEventListener('click', () => ctx.close(true));
  }).then(Boolean);
}

function resultSheet({ tone, ico = 'check', title, sub = '', rows = [] }) {
  return openSheet(ctx => {
    ctx.el.className = `tone-${tone}`;
    ctx.el.innerHTML = `
      <div class="result">
        <div class="result-ico">${icon(ico)}</div>
        <div class="result-title">${esc(title)}</div>
        ${sub ? `<div class="result-sub">${esc(sub)}</div>` : ''}
        <div class="result-rows">
          ${rows.map(r => `<div class="result-row"><span>${esc(r.label)}</span><b>${esc(r.value)}</b></div>`).join('')}
        </div>
      </div>
      <div class="sheet-actions"><button class="btn primary" data-x="cancel">OK</button></div>`;
  });
}

/* ---------------------------------------------------------------- cartão visual */

/** Cartão no estilo cartão de banco, na cor da etiqueta. */
function bankcardHtml({ card, player = null, big = false }) {
  const c = colorOf(card.color);
  return `
    <div class="bankcard ${c.light ? 'light' : ''} ${big ? 'big' : ''}" style="--c:${c.hex}">
      <div class="bc-top"><img class="bc-logo" src="logo.png" alt=""><span>${esc(player ? card.label : c.name)}</span></div>
      <div class="bc-name">${esc(player ? player.name : card.label)}</div>
      <div class="bc-bottom">
        ${player ? `<div><small>Saldo</small><b>${showMoney(player.balance)}</b></div>` : '<div></div>'}
        <span class="bc-uid">•••• ${lastDigits(card.uid)}</span>
      </div>
    </div>`;
}

/**
 * Formulário do cartão: cor da etiqueta (sem repetir) + apelido.
 * Resolve com { color, label } ou null.
 */
function cardForm({ uid, card = null }) {
  return openSheet(ctx => {
    const ownerOf = colorId => state.cards.find(o => o.color === colorId && o.uid !== uid);
    let color = card?.color && !ownerOf(card.color) ? card.color : CARD_COLORS.find(k => !ownerOf(k.id))?.id;
    let labelTouched = !!card;
    ctx.el.className = 'tone-accent';
    ctx.el.innerHTML = `
      <div class="sheet-kicker">Cartões</div>
      <h2>${card ? 'Editar cartão' : 'Novo cartão'}</h2>
      <div id="preview"></div>
      <div class="field-label">Cor da etiqueta</div>
      <div class="swatches">
        ${CARD_COLORS.map(k => {
          const owner = ownerOf(k.id);
          return `<button type="button" class="swatch" data-color="${k.id}" style="--c:${k.hex}" ${owner ? 'disabled' : ''}>
            <span class="dot"></span>${k.name}${owner ? `<small>${esc(owner.label)}</small>` : ''}</button>`;
        }).join('')}
      </div>
      <form>
        <div class="field-label">Apelido</div>
        <input class="text-input" maxlength="24" autocomplete="off" value="${esc(card?.label ?? '')}">
        <p class="form-error"></p>
        <div class="sheet-actions">
          <button type="button" class="btn ghost" data-x="cancel">Cancelar</button>
          <button type="submit" class="btn primary">Salvar</button>
        </div>
      </form>`;
    const input = $('input', ctx.el);
    const error = $('.form-error', ctx.el);
    const update = () => {
      ctx.el.querySelectorAll('.swatch').forEach(b => b.classList.toggle('selected', b.dataset.color === color));
      if (!labelTouched) input.value = color ? `Cartão ${colorOf(color).name}` : '';
      $('#preview', ctx.el).innerHTML = bankcardHtml({ card: { uid, color, label: input.value || '—' }, big: true });
    };
    ctx.el.addEventListener('click', e => {
      const b = e.target.closest('[data-color]');
      if (b && !b.disabled) { color = b.dataset.color; update(); }
    });
    input.addEventListener('input', () => { labelTouched = true; update(); });
    $('form', ctx.el).addEventListener('submit', e => {
      e.preventDefault();
      const label = input.value.trim();
      if (!color) { error.textContent = 'Escolha uma cor'; return; }
      if (!label) { error.textContent = 'Informe um apelido'; return; }
      if (state.cards.some(c => c.uid !== uid && c.label.toLowerCase() === label.toLowerCase())) { error.textContent = 'Já existe um cartão com esse apelido'; return; }
      ctx.close({ color, label });
    });
    update();
  });
}

/* ---------------------------------------------------------------- operações */

function requireGame() {
  if (!state.game) { toast('Comece uma partida primeiro'); return false; }
  return true;
}

/** Validador: o cartão precisa estar na partida atual. */
function mustBeInGame(uid) {
  if (playerByUid(uid)) return null;
  const c = cardByUid(uid);
  return c ? `"${c.label}" não está nesta partida` : 'Cartão não cadastrado';
}

const mustAfford = amount => uid => mustBeInGame(uid)
  ?? (playerByUid(uid).balance < amount ? `Saldo insuficiente (${fmt(playerByUid(uid).balance)})` : null);

async function balanceFlow() {
  if (!requireGame()) return;
  const uid = await scanCard({ kicker: 'Saldo', title: 'Consultar saldo', tone: 'neutral', validate: mustBeInGame });
  if (!uid) return;
  const p = playerByUid(uid);
  await openSheet(ctx => {
    ctx.el.innerHTML = `
      ${bankcardHtml({ card: cardByUid(uid), player: p, big: true })}
      <div class="result">
        <div class="result-sub" style="margin:0">Saldo de ${esc(p.name)}</div>
        <div class="result-title" style="color:var(--text)">${fmt(p.balance)}</div>
      </div>
      <div class="sheet-actions"><button class="btn primary" data-x="cancel">OK</button></div>`;
  });
}

async function creditFlow({ shortcut = false } = {}) {
  if (!requireGame()) return;
  const amount = shortcut
    ? state.settings.shortcutAmount
    : await askAmount({ kicker: 'Crédito', title: 'Quanto creditar?', tone: 'credit' });
  if (!amount) return;
  const uid = await scanCard({
    kicker: shortcut ? 'Atalho' : 'Crédito',
    title: `Creditar ${fmt(amount)}`,
    hint: 'Aproxime o cartão que vai receber.',
    tone: 'credit',
    validate: mustBeInGame,
  });
  if (!uid) return;
  const p = playerByUid(uid);
  p.balance = money(p.balance + amount);
  addLog({ type: shortcut ? 'shortcut' : 'credit', amount, to: p.name });
  save(); render();
  await resultSheet({ tone: 'credit', ico: 'credit', title: `+ ${fmt(amount)}`, sub: `Creditado para ${p.name}`, rows: [{ label: 'Novo saldo', value: fmt(p.balance) }] });
}

async function debitFlow() {
  if (!requireGame()) return;
  const amount = await askAmount({ kicker: 'Débito', title: 'Quanto debitar?', tone: 'debit' });
  if (!amount) return;
  const uid = await scanCard({
    kicker: 'Débito', title: `Debitar ${fmt(amount)}`, hint: 'Aproxime o cartão que vai pagar.',
    tone: 'debit', validate: mustAfford(amount),
  });
  if (!uid) return;
  const p = playerByUid(uid);
  p.balance = money(p.balance - amount);
  addLog({ type: 'debit', amount, from: p.name });
  save(); render();
  await resultSheet({ tone: 'debit', ico: 'debit', title: `− ${fmt(amount)}`, sub: `Debitado de ${p.name}`, rows: [{ label: 'Novo saldo', value: fmt(p.balance) }] });
}

async function transferFlow() {
  if (!requireGame()) return;
  if (state.game.players.length < 2) return toast('Precisa de pelo menos 2 jogadores');
  const amount = await askAmount({ kicker: 'Transferência', title: 'Quanto transferir?', tone: 'transfer' });
  if (!amount) return;
  const fromUid = await scanCard({
    kicker: 'Transferência · 1/2', title: 'Cartão de quem paga', hint: `Valor: <b>${fmt(amount)}</b>`,
    tone: 'transfer', validate: mustAfford(amount),
  });
  if (!fromUid) return;
  const from = playerByUid(fromUid);
  const toUid = await scanCard({
    kicker: 'Transferência · 2/2',
    title: 'Cartão de quem recebe',
    hint: `<b>${esc(from.name)}</b> vai pagar <b>${fmt(amount)}</b>. Afaste o cartão e aproxime o de quem recebe.`,
    tone: 'transfer',
    validate: uid => (uid === fromUid ? 'Esse é o cartão de quem paga. Aproxime o outro.' : mustBeInGame(uid)),
  });
  if (!toUid) return;
  const to = playerByUid(toUid);
  if (from.balance < amount) return toast('Saldo mudou: transferência cancelada');
  from.balance = money(from.balance - amount);
  to.balance = money(to.balance + amount);
  addLog({ type: 'transfer', amount, from: from.name, to: to.name });
  save(); render();
  await resultSheet({
    tone: 'transfer', ico: 'transfer', title: fmt(amount), sub: `${from.name} → ${to.name}`,
    rows: [{ label: from.name, value: fmt(from.balance) }, { label: to.name, value: fmt(to.balance) }],
  });
}

async function resetFlow() {
  if (!requireGame()) return;
  const n = state.game.players.length;
  const amount = await askAmount({
    kicker: 'Reiniciar', title: 'Saldo de todos', tone: 'danger',
    subtitle: `Os ${n} jogadores da partida ficarão com este valor.`,
    initial: state.settings.initialBalance, okLabel: 'Reiniciar',
  });
  if (!amount) return;
  const ok = await confirmSheet({
    title: 'Reiniciar o jogo?',
    message: `Todos os ${n} jogadores voltam para <b>${fmt(amount)}</b>. Os jogadores e cartões continuam os mesmos.`,
    okLabel: 'Reiniciar', danger: true,
  });
  if (!ok) return;
  state.game.players.forEach(p => { p.balance = amount; });
  addLog({ type: 'reset', amount });
  save(); render();
  toast(`Jogo reiniciado: ${fmt(amount)} para cada um`);
}

async function newGameFlow() {
  if (state.game) {
    const ok = await confirmSheet({ title: 'Começar nova partida?', message: 'A partida atual será descartada sem mostrar o ranking.', okLabel: 'Descartar e começar', danger: true });
    if (!ok) return;
  }
  if (state.cards.length < 2) {
    toast('Cadastre pelo menos 2 cartões');
    view = 'cards';
    render();
    return;
  }
  const players = [];
  for (;;) {
    const n = players.length + 1;
    const res = await scanCard({
      kicker: 'Nova partida',
      title: `Cartão do jogador ${n}`,
      hint: players.length
        ? 'Aproxime o próximo cartão, ou comece a partida.'
        : `Aproxime cada cartão que vai jogar. Saldo inicial: <b>${fmt(state.settings.initialBalance)}</b>.`,
      pills: players.map(p => `<span class="pill"><span class="dot" style="--c:${cardColor(p.uid).hex}"></span>${esc(p.name)}</span>`).join(''),
      validate: uid => {
        if (!cardByUid(uid)) return 'Cartão não cadastrado. Cadastre-o na aba Cartões.';
        if (players.some(p => p.uid === uid)) return 'Esse cartão já está na partida';
        return null;
      },
      extra: players.length >= 2 ? [{ key: 'start', label: `Começar com ${players.length}` }] : [],
    });
    if (res === null) {
      if (!players.length) return;
      const quit = await confirmSheet({ title: 'Cancelar a nova partida?', message: `${players.length} jogador(es) já adicionados serão descartados.`, okLabel: 'Sim, cancelar', danger: true });
      if (quit) return;
      continue;
    }
    if (typeof res === 'object') break; // { action: 'start' }

    const card = cardByUid(res);
    const name = await askText({
      title: `Nome do jogador ${n}`,
      message: `Cartão <b>${esc(card.label)}</b>`,
      placeholder: 'Ex.: Ana',
      okLabel: 'Adicionar',
      validate: v => (players.some(p => p.name.toLowerCase() === v.toLowerCase()) ? 'Já existe um jogador com esse nome' : null),
    });
    if (name === null) continue;
    players.push({ uid: res, name: name || `Jogador ${n}`, balance: state.settings.initialBalance });
    if (players.length === state.cards.length) break; // todos os cartões já estão na partida
  }
  state.game = { startedAt: Date.now(), players, log: [] };
  addLog({ type: 'start', amount: state.settings.initialBalance, count: players.length });
  save();
  view = 'game';
  render();
  toast(`Partida iniciada com ${players.length} jogadores`);
}

function rankingHtml(players) {
  const medals = ['🥇', '🥈', '🥉'];
  const sorted = [...players].sort((a, b) => b.balance - a.balance);
  return `<ol class="ranking">${sorted.map((p, i) => `
    <li class="${i === 0 ? 'first' : ''}">
      <span class="pos">${medals[i] ?? `${i + 1}º`}</span>
      ${swatch(colorOf(p.color))}
      <span class="nm">${esc(p.name)}</span>
      <span class="bl">${fmt(p.balance)}</span>
    </li>`).join('')}</ol>`;
}
const rankingPlayers = () => state.game.players.map(p => ({ name: p.name, balance: p.balance, color: cardByUid(p.uid)?.color ?? null }));

async function finishFlow() {
  if (!requireGame()) return;
  const res = await openSheet(ctx => {
    ctx.el.className = 'tone-accent';
    ctx.el.innerHTML = `
      <div class="sheet-kicker">Encerrar</div>
      <h2>Ranking da partida</h2>
      <p class="muted">Somente os ${state.game.players.length} cartões desta partida.</p>
      ${rankingHtml(rankingPlayers())}
      <div class="sheet-actions">
        <button class="btn ghost" data-x="cancel">Voltar ao jogo</button>
        <button class="btn danger" data-end>Encerrar partida</button>
      </div>`;
    $('[data-end]', ctx.el).addEventListener('click', () => ctx.close('end'));
  });
  if (res !== 'end') return;
  state.lastRanking = { endedAt: Date.now(), players: rankingPlayers() };
  state.game = null;
  save(); render();
  toast('Partida encerrada');
}

/* ---------------------------------------------------------------- cartões */

async function addCardScan() {
  if (state.cards.length >= CARD_COLORS.length) return toast('Todas as cores estão em uso');
  const uid = await scanCard({
    kicker: 'Cartões', title: 'Cadastrar cartão',
    hint: 'Aproxime o cartão que deseja cadastrar.',
    validate: uid => (cardByUid(uid) ? `Já cadastrado como "${cardByUid(uid).label}"` : null),
  });
  if (!uid) return;
  const data = await cardForm({ uid });
  if (!data) return;
  state.cards.push({ uid, ...data, createdAt: Date.now() });
  save(); render();
  toast('Cartão cadastrado');
}

async function editCard(uid) {
  const card = cardByUid(uid);
  if (!card) return;
  const data = await cardForm({ uid, card });
  if (!data) return;
  Object.assign(card, data);
  save(); render();
}

async function deleteCard(uid) {
  const card = cardByUid(uid);
  if (!card) return;
  if (playerByUid(uid)) return toast('Cartão em uso na partida atual');
  const ok = await confirmSheet({ title: `Excluir "${card.label}"?`, message: `O cartão <code>${uid}</code> será removido e a cor ${colorOf(card.color).name.toLowerCase()} fica livre.`, okLabel: 'Excluir', danger: true });
  if (!ok) return;
  state.cards = state.cards.filter(c => c.uid !== uid);
  save(); render();
}

async function wipeFlow() {
  const ok = await confirmSheet({ title: 'Apagar todos os dados?', message: 'Cartões, partida e ajustes serão removidos deste aparelho.', okLabel: 'Apagar tudo', danger: true });
  if (!ok) return;
  state = defaults();
  save(); render();
  toast('Dados apagados');
}

/* ---------------------------------------------------------------- telas */

let view = 'game';

function logLine(l) {
  switch (l.type) {
    case 'credit': return ['credit', 'credit', `Crédito para ${esc(l.to)}`, `+${fmt(l.amount)}`];
    case 'shortcut': return ['shortcut', 'bolt', `Atalho para ${esc(l.to)}`, `+${fmt(l.amount)}`];
    case 'debit': return ['debit', 'debit', `Débito de ${esc(l.from)}`, `−${fmt(l.amount)}`];
    case 'transfer': return ['transfer', 'transfer', `${esc(l.from)} → ${esc(l.to)}`, fmt(l.amount)];
    case 'reset': return ['', 'reset', 'Jogo reiniciado', `${fmt(l.amount)} cada`];
    case 'start': return ['', 'flag', `Partida iniciada · ${l.count} jogadores`, `${fmt(l.amount)} cada`];
    default: return ['', 'card', esc(l.type), ''];
  }
}

function renderGame() {
  const g = state.game;
  const s = state.settings;
  if (!g) {
    return `
      <section class="empty-state">
        <img class="hero-logo" src="logo.png" alt="">
        <h1>Nenhuma partida</h1>
        <p class="muted">${state.cards.length} cartão(ões) cadastrado(s) · saldo inicial ${fmt(s.initialBalance)}</p>
        <button class="btn primary big" data-action="newGame">${icon('plus')} Nova partida</button>
      </section>
      ${state.lastRanking ? `
        <section class="last-ranking">
          <div class="section-head"><h3>Última partida</h3><span class="muted" style="margin:0">${new Date(state.lastRanking.endedAt).toLocaleDateString('pt-BR')}</span></div>
          ${rankingHtml(state.lastRanking.players)}
        </section>` : ''}`;
  }
  const total = money(g.players.reduce((sum, p) => sum + p.balance, 0));
  const quick = [
    ['balance', 'wallet', 'Saldo', ''],
    ['credit', 'credit', 'Creditar', 'credit'],
    ['debit', 'debit', 'Debitar', 'debit'],
    ['transfer', 'transfer', 'Transferir', 'transfer'],
    ['reset', 'reset', 'Reiniciar', ''],
    ['finish', 'flag', 'Encerrar', ''],
  ];
  return `
    <section class="hero">
      <div class="hero-row">
        <span class="hero-label">Dinheiro em jogo</span>
        <button class="link" data-action="finish">Ranking ${icon('chevron')}</button>
      </div>
      <div class="hero-value">${showMoney(total)}</div>
      <div class="hero-sub">${g.players.length} jogadores · desde ${clock(g.startedAt)}</div>
    </section>

    <div class="quick">
      ${quick.map(([action, ico, label, cls]) => `
        <button class="quick-item ${cls}" data-action="${action}"><span class="quick-tile">${icon(ico)}</span>${label}</button>`).join('')}
    </div>

    <button class="shortcut" data-action="shortcut">${icon('bolt')}<span><b>Creditar ${fmt(s.shortcutAmount)}</b><small>Atalho</small></span></button>

    <div class="section-head"><h3>Cartões na partida</h3></div>
    <div class="cards-grid">
      ${g.players.map(p => bankcardHtml({ card: cardByUid(p.uid) ?? { uid: p.uid, label: '?', color: null }, player: p })).join('')}
    </div>

    <div class="section-head"><h3>Extrato</h3><button class="link" data-action="newGame">Nova partida ${icon('chevron')}</button></div>
    ${g.log.length ? `<ul class="statement">${g.log.slice(0, 30).map(l => {
      const [cls, ico, desc, value] = logLine(l);
      const vcls = cls === 'shortcut' ? 'credit' : cls;
      return `<li><span class="st-ico ${cls}">${icon(ico)}</span><div class="st-main">${desc}<small>${clock(l.at)}</small></div><span class="v ${vcls}">${value}</span></li>`;
    }).join('')}</ul>` : '<div class="empty-box">Nenhuma movimentação ainda</div>'}`;
}

function renderCards() {
  const full = state.cards.length >= CARD_COLORS.length;
  return `
    <div class="page-head"><h1>Cartões</h1><span class="counter">${state.cards.length} de ${CARD_COLORS.length}</span></div>
    <p class="muted">Cada cartão tem uma cor de etiqueta única. O nome dos jogadores é definido a cada partida.</p>
    ${state.cards.length ? `<ul class="list">${state.cards.map(c => {
      const p = playerByUid(c.uid);
      return `
      <li class="row">
        ${swatch(colorOf(c.color))}
        <div class="row-main">
          <div class="row-title">${esc(c.label)} ${p ? `<span class="badge">${esc(p.name)}</span>` : ''}</div>
          <code>${c.uid}</code>
        </div>
        <button class="icon-btn" data-action="editCard" data-uid="${c.uid}" aria-label="Editar">${icon('pencil')}</button>
        <button class="icon-btn" data-action="deleteCard" data-uid="${c.uid}" aria-label="Excluir">${icon('trash')}</button>
      </li>`;
    }).join('')}</ul>` : '<div class="empty-box" style="margin-bottom:18px">Nenhum cartão cadastrado</div>'}
    <button class="btn primary big" data-action="addCardScan" ${full ? 'disabled' : ''}>${icon('nfc')} Cadastrar cartão</button>
    ${full ? '<p class="muted" style="text-align:center;margin-top:12px">As 6 cores estão em uso. Exclua um cartão para liberar uma cor.</p>' : ''}`;
}

function renderSettings() {
  const s = state.settings;
  return `
    <h1 style="margin-top:8px">Ajustes</h1>
    <div class="field">
      <label for="set-initial">Saldo inicial</label>
      <p class="hint">Valor de cada jogador ao começar uma partida e sugestão ao reiniciar.</p>
      <div class="money-input"><span>R$</span><input id="set-initial" type="text" inputmode="numeric" data-setting="initialBalance" data-money value="${DECIMAL.format(s.initialBalance)}"></div>
    </div>
    <div class="field">
      <label for="set-shortcut">Valor do atalho</label>
      <p class="hint">Crédito rápido (ex.: passar pelo ponto de partida).</p>
      <div class="money-input"><span>R$</span><input id="set-shortcut" type="text" inputmode="numeric" data-setting="shortcutAmount" data-money value="${DECIMAL.format(s.shortcutAmount)}"></div>
    </div>
    <div class="field switch-row">
      <div><label for="set-balances">Mostrar saldos</label><p class="hint" style="margin:0">O mesmo que o botão do olho no topo.</p></div>
      <input id="set-balances" class="switch" type="checkbox" data-setting="showBalances" ${s.showBalances ? 'checked' : ''}>
    </div>
    <div class="field switch-row">
      <div><b>Leitor NFC</b><p class="hint" style="margin:0">Usado para identificar os cartões.</p></div>
      <span class="${HAS_NFC ? 'status-ok' : 'status-bad'}">${HAS_NFC ? 'Disponível' : 'Indisponível'}</span>
    </div>
    <button class="btn ghost big" style="color:var(--red)" data-action="wipe">${icon('trash')} Apagar todos os dados</button>`;
}

const TABS = [['game', 'home', 'Início'], ['cards', 'card', 'Cartões'], ['settings', 'sliders', 'Ajustes']];
$('.tabbar').innerHTML = TABS.map(([v, ico, label]) => `<button class="tab" data-view="${v}">${icon(ico)}<span>${label}</span></button>`).join('');

function render() {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
  $('#mode-badge').textContent = HAS_NFC ? 'Leitura NFC' : 'NFC indisponível';
  $('#eye').innerHTML = icon(state.settings.showBalances ? 'eye' : 'eyeOff');
  const main = $('#main');
  main.innerHTML = view === 'game' ? renderGame() : view === 'cards' ? renderCards() : renderSettings();
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------------------------------------------------------------- eventos */

const actions = {
  newGame: newGameFlow,
  balance: balanceFlow,
  credit: () => creditFlow(),
  shortcut: () => creditFlow({ shortcut: true }),
  debit: debitFlow,
  transfer: transferFlow,
  reset: resetFlow,
  finish: finishFlow,
  addCardScan,
  editCard: d => editCard(d.uid),
  deleteCard: d => deleteCard(d.uid),
  wipe: wipeFlow,
};

$('#main').addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (el) actions[el.dataset.action]?.(el.dataset);
});

$('#eye').addEventListener('click', () => {
  state.settings.showBalances = !state.settings.showBalances;
  save(); render();
});

/** Máscara de dinheiro: os dígitos digitados viram centavos (2500000 → 25.000,00). */
const parseMoney = text => Number(String(text).replace(/\D/g, '').slice(0, 11) || 0) / 100;

$('#main').addEventListener('input', e => {
  const el = e.target.closest('[data-money]');
  if (el) el.value = DECIMAL.format(parseMoney(el.value));
});

$('#main').addEventListener('change', e => {
  const el = e.target.closest('[data-setting]');
  if (!el) return;
  const key = el.dataset.setting;
  if (el.type === 'checkbox') {
    state.settings[key] = el.checked;
  } else {
    const v = parseMoney(el.value);
    if (!v) { el.value = DECIMAL.format(state.settings[key]); return toast('Informe um valor maior que zero'); }
    state.settings[key] = v;
  }
  save(); render();
  toast('Ajuste salvo');
});

$('.tabbar').addEventListener('click', e => {
  const tab = e.target.closest('[data-view]');
  if (!tab) return;
  view = tab.dataset.view;
  render();
});

render();
