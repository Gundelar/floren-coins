
// Floren Coins PWA - state in localStorage + reason catalogs
const STORAGE_KEY = 'FLOREN_COINS_V1';

// Catalogs
const REASONS_ADD = [
  "Gana a toques a un descocido",
  "Haz un pase a un desconocido y que te devuelva el balón",
  "Convence a alguien para que te tire un penalti con dos amigos como portería",
  "Hacer toques y jugadas con balón en un semáforo en rojo",
  "Foto con desconocido que se llame como la estrella (Sergio)",
  "Foto con gente con camiseta de otros equipos (max 1 por equipo y color)",
  "Desfile de modelos improvisado (bajo petición) *",
  "Improvisar un poema según la situación del momento (bajo petición) *",
  "Conseguir que 5 desconocidos pasen por debajo del limbo",
  "Conseguir una ronda de chupitos para el grupo",
  "Improvisar el discurso de tu boda en voz alta",
  "Conseguir que coreen el nombre “Viva el novio”",
  "Gritar en un bar: \"pon Camela que me caso\"",
  "Preguntar a 3 personas cuál es su receta para un matrimonio feliz y apuntarlas",
  "Hacer flexiones en un lugar público con aplauso final",
  "Entrevistar a una persona en modo periodista sobre el partido del Madrid y que te contesté seriamente",
  "Conseguir que 5 desconocidos coreen “¡Novio! ¡Novio!” en la calle",
  "Otros…"
];

const REASONS_SUB = [
  "Usar el Móvil 10 minutos",
  "Ir al baño",
  "Dejar de hablar con acento andaluz durante 30 minutos",
  "No gritar ALA MADRID PUTA BARSA cada vez veas una camiseta del Madrid o de Barsa",
  "Beber agua",
  "Nombrar a un “ayudante” para la próxima misión",
  "Poder inventar una regla absurda que los demás deben cumplir por 5 minutos",
  "Chupito para la estrella",
  "¡Momentazo! Estrofa de la nueva canción de Sergio Ramos",
  "Otros…"
];

function uid(){ return Math.random().toString(36).slice(2,9); }
function nowISO(){ return new Date().toISOString(); }

/** @type {{id:string,name:string,balance:number,history:{id:string,ts:string,delta:number,reason:string}[]}[]} */
let players = [];

function load(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    players = raw ? JSON.parse(raw) : [];
  }catch(e){ players = []; }
}

function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(players)); render(); }
function totalCoins(){ return players.reduce((s,p)=> s+(p.balance||0), 0); }
function addPlayer(name){ players.push({ id: uid(), name, balance:0, history:[] }); save(); }
function removePlayer(id){ players = players.filter(p=> p.id !== id); save(); }
function renamePlayer(id, newName){ const p = players.find(x=> x.id===id); if(!p) return; p.name = newName; save(); }

function adjust(id, delta, reason){
  const p = players.find(x=> x.id===id); if(!p) return;
  p.balance = (p.balance||0) + delta;
  p.history = [{ id: uid(), ts: nowISO(), delta, reason: (reason||'').trim() }, ...(p.history||[])];
  save();
}

function undoLast(id){
  const p = players.find(x=> x.id===id); if(!p || !p.history?.length) return;
  const [last, ...rest] = p.history;
  p.history = rest;
  p.balance -= last.delta;
  save();
}
function resetPlayer(id){ const p = players.find(x=> x.id===id); if(!p) return; p.balance = 0; p.history = []; save(); }

function exportCSV(){
  const rows = [['player','timestamp','delta','reason']];
  players.forEach(p=> (p.history||[]).slice().reverse().forEach(h=>{
    rows.push([p.name, h.ts, h.delta, h.reason?.replaceAll('\"','\"\"')||'']);
  }));
  const csv = rows.map(r=> r.map(c=> '\"'+String(c??'')+'\"').join(',')).join('\\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='floren-coins.csv'; a.click(); URL.revokeObjectURL(url);
}

function exportJSON(){
  const blob = new Blob([JSON.stringify(players)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'floren-coins-backup.json'; a.click(); URL.revokeObjectURL(url);
}

function importJSONFile(){
  const inp = document.createElement('input'); inp.type='file'; inp.accept='.json,application/json';
  inp.onchange = () => {
    const file = inp.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try{
        const data = JSON.parse(reader.result);
        if(Array.isArray(data)){ players = data; save(); } else alert('Formato no válido');
      }catch(e){ alert('JSON inválido'); }
    };
    reader.readAsText(file);
  };
  inp.click();
}

function render(){
  document.getElementById('totalSpan').textContent = totalCoins();
  const container = document.getElementById('players');
  container.innerHTML = '';
  const tpl = document.getElementById('playerTpl');
  players.forEach(p=>{
    const node = tpl.content.cloneNode(true);
    node.querySelector('.player-name').textContent = p.name;
    node.querySelector('.balance-val').textContent = p.balance;
    const card = node.querySelector('.card');

    // Quick buttons now open dialog preset
    card.querySelector('[data-action=\"quickAdd\"]').onclick = ()=> openAdjust(p.id, 'add', 1);
    card.querySelector('[data-action=\"quickSub\"]').onclick = ()=> openAdjust(p.id, 'sub', 1);
    card.querySelector('[data-action=\"adjust\"]').onclick = ()=> openAdjust(p.id);

    card.querySelector('[data-action=\"undo\"]').onclick = ()=> undoLast(p.id);
    card.querySelector('[data-action=\"rename\"]').onclick = ()=> {
      const nn = prompt('Nuevo nombre', p.name);
      if(nn && nn.trim()) renamePlayer(p.id, nn.trim());
    };
    card.querySelector('[data-action=\"reset\"]').onclick = ()=> {
      if(confirm('Poner saldo a 0 y borrar historial de '+p.name+'?')) resetPlayer(p.id);
    };
    card.querySelector('[data-action=\"remove\"]').onclick = ()=> {
      if(confirm('Eliminar a '+p.name+' y todo su historial?')) removePlayer(p.id);
    };

    const hist = card.querySelector('.history');
    (p.history||[]).slice(0,5).forEach(h=>{
      const line = document.createElement('div');
      line.className = 'rowline';
      const sign = h.delta>0? '+'+h.delta : h.delta;
      line.textContent = new Date(h.ts).toLocaleString() + ' · ' + sign + ' · ' + (h.reason||'—');
      hist.appendChild(line);
    });
    if((p.history||[]).length>5){
      const more = document.createElement('div'); more.className='rowline';
      more.textContent = '…'+((p.history||[]).length-5)+' más';
      hist.appendChild(more);
    }

    container.appendChild(node);
  });
}

function setupUI(){
  document.getElementById('addPlayerBtn').onclick = ()=>{
    const inp = document.getElementById('playerName');
    const name = (inp.value||'').trim();
    if(!name) return;
    addPlayer(name);
    inp.value=''; inp.focus();
  };
  document.getElementById('exportBtn').onclick = exportCSV;
  document.getElementById('backupBtn').onclick = exportJSON;
  document.getElementById('restoreBtn').onclick = importJSONFile;
}

// Adjust dialog with op + reason catalogs
function openAdjust(id, presetOp=null, presetAmount=null){
  const dlg = document.getElementById('adjustDlg');
  const form = document.getElementById('adjustForm');
  const amountInput = document.getElementById('amountInput');
  const reasonSelect = document.getElementById('reasonSelect');
  const reasonOtherWrap = document.getElementById('reasonOtherWrap');
  const reasonOther = document.getElementById('reasonOther');

  // helper to load reasons based on op
  function loadReasons(op){
    const list = op==='sub' ? REASONS_SUB : REASONS_ADD;
    reasonSelect.innerHTML = '';
    list.forEach(txt=>{
      const opt = document.createElement('option');
      opt.value = txt; opt.textContent = txt;
      reasonSelect.appendChild(opt);
    });
    reasonSelect.value = list[0];
    reasonOther.value='';
    reasonOtherWrap.style.display = (reasonSelect.value.toLowerCase().startsWith('otros')) ? 'block' : 'none';
  }

  // set default op
  const radios = form.querySelectorAll('input[name=\"op\"]');
  const defaultOp = presetOp || 'add';
  radios.forEach(r=> r.checked = (r.value===defaultOp));
  loadReasons(defaultOp);

  // set amount
  amountInput.value = presetAmount!=null ? String(presetAmount) : '';

  // when op changes -> reload reasons
  radios.forEach(r=> r.onchange = ()=> loadReasons(r.value));

  reasonSelect.onchange = ()=>{
    const v = reasonSelect.value || '';
    reasonOtherWrap.style.display = v.toLowerCase().startsWith('otros') ? 'block' : 'none';
  };

  form.onsubmit = (ev)=> ev.preventDefault();
  dlg.returnValue='';
  dlg.showModal();

  dlg.addEventListener('close', ()=>{
    if(dlg.returnValue!=='apply') return;
    const fd = new FormData(form);
    const op = fd.get('op');
    const amount = Number(fd.get('amount'));
    if(!amount || amount<=0){ alert('Importe inválido'); return; }
    let reason = fd.get('reasonSelect') || '';
    if(String(reason).toLowerCase().startsWith('otros')){
      const extra = fd.get('reasonOther') || '';
      reason = extra ? 'Otros: '+extra : 'Otros';
    }
    adjust(id, op==='add' ? amount : -amount, String(reason));
  }, {once:true});
}

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault(); deferredPrompt = e;
  const btn = document.getElementById('installBtn');
  btn.hidden = false;
  btn.onclick = async ()=>{ btn.hidden = true; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; };
});

load(); setupUI(); render();
