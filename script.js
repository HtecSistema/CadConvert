const URL = 'https://script.google.com/macros/s/AKfycbxLZb5umm6UaizCRuGgK6nvzu1ev0FXbYC5L3TsOloj2zlewVzxyEQn7ywqy0K5D_m9WQ/exec'
const ZAP_EQUIPE = "5591999999999";
const CHAVE_PENDENTES = 'convertidos_pendentes';
const CHAVE_QUEM = 'quem_lancou_salvo';
let zapOriginal = "";

function getPendentes(){ try{ return JSON.parse(localStorage.getItem(CHAVE_PENDENTES)||'[]'); }catch(e){ return []; } }
function setPendentes(l){ localStorage.setItem(CHAVE_PENDENTES, JSON.stringify(l)); atualizarAvisoOffline(); }
function atualizarAvisoOffline(){
  let lista = getPendentes();
  let aviso = document.getElementById('avisoOffline');
  let qtd = document.getElementById('qtdPendente');
  if(!aviso) return;
  if(lista.length){
    aviso.style.display='block';
    if(qtd) qtd.innerText = lista.length;
  } else aviso.style.display='none';
}

function maskZap(el){
  let v = el.value.replace(/\D/g,'').slice(0,11);
  if(v.length>10) v = v.replace(/(\d{2})(\d{5})(\d{0,4})/,'($1) $2-$3');
  else if(v.length>6) v = v.replace(/(\d{2})(\d{4})(\d{0,4})/,'($1) $2-$3');
  else if(v.length>2) v = v.replace(/(\d{2})(\d{0,5})/,'($1) $2');
  el.value = v;
  atualizar();
}
function atualizar(){
  let total = 8, feito = 0;
  if(document.getElementById('nome').value.trim()) feito++;
  if(document.getElementById('zap').value.length>=14) feito++;
  if(document.getElementById('sexo').value) feito++;
  if(document.getElementById('idade').value) feito++;
  if(document.getElementById('conjugal').value) feito++;
  if(document.getElementById('bairro').value.trim()) feito++;
  if(document.getElementById('endereco').value.trim()) feito++;
  if(document.querySelector('input[name="visita"]:checked')) feito++;
  let p = Math.round(feito/total*100);
  document.getElementById('bar').style.width = p+'%';
  document.getElementById('pct').innerText = p+'% preenchido • '+feito+' de '+total+' campos';
}
document.querySelectorAll('input,textarea,select').forEach(e=>e.addEventListener('input',atualizar));
document.querySelectorAll('input[type=radio]').forEach(e=>e.addEventListener('change',atualizar));

async function enviarParaPlanilha(dados){
  let q = new URLSearchParams({acao:"cadastrarConvertido", ...dados});
  let r = await fetch(URL + "?" + q.toString());
  let d = await r.json();
  if(!d.ok) throw new Error("erro");
  return d;
}

async function enviar(e){
  e.preventDefault();
  let btn = document.querySelector('.btn');
  btn.innerText = '⏳ SALVANDO...'; btn.disabled = true;

  let dados = {
    zapOriginal: zapOriginal,
    quemLancou: document.getElementById('quemLancou') ? document.getElementById('quemLancou').value.trim() : "",
    nome: document.getElementById('nome').value.trim(),
    zap: document.getElementById('zap').value.trim(),
    sexo: document.getElementById('sexo').value || "",
    idade: document.getElementById('idade').value || "",
    conjugal: document.getElementById('conjugal').value || "",
    bairro: document.getElementById('bairro').value.trim(),
    endereco: document.getElementById('endereco').value.trim(),
    complemento: document.getElementById('complemento').value.trim(),
    visita: document.querySelector('input[name="visita"]:checked')?.value || "",
    obs: document.getElementById('obs').value.trim()
  };

  let d = null;
  try{
    d = await enviarParaPlanilha(dados);
  }catch(err){
    // SEM INTERNET OU FALHOU -> SALVA OFFLINE
    let lista = getPendentes();
    lista.push({ ...dados, _quando: new Date().toISOString() });
    setPendentes(lista);
    document.getElementById('ok').innerHTML = '📶 Sem internet! Salvo no celular.<br>Quando voltar a internet, clica em SINCRONIZAR AGORA. 🙏';
    document.getElementById('ok').style.display='block';
    document.getElementById('ok').scrollIntoView({behavior:'smooth'});
    let quemSalvo = document.getElementById('quemLancou') ? document.getElementById('quemLancou').value : "";
    document.getElementById('form').reset();
    if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = quemSalvo;
    zapOriginal = "";
    trocarAba(1);
    setTimeout(()=>{ document.getElementById('nome').focus(); }, 200);
    btn.innerText = '✅ FINALIZAR CADASTRO'; btn.disabled = false;
    atualizar();
    return;
  }

  document.getElementById('ok').innerHTML = 'Cadastro salvo com sucesso';
  document.getElementById('ok').style.display='block';
  document.getElementById('ok').scrollIntoView({behavior:'smooth'});
  let quemSalvo2 = document.getElementById('quemLancou') ? document.getElementById('quemLancou').value : "";
  document.getElementById('form').reset();
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = quemSalvo2;
  zapOriginal = "";
  trocarAba(1);
  setTimeout(()=>{ document.getElementById('nome').focus(); }, 200);
  btn.innerText = '✅ FINALIZAR CADASTRO'; btn.disabled = false;
  atualizar();
}

async function sincronizarPendentes(){
  let lista = getPendentes();
  if(!lista.length){ alert("Nenhum pendente."); return; }
  let btn = document.querySelector('#avisoOffline button');
  if(btn) btn.innerText = '⏳ SINCRONIZANDO...';
  let restantes = [];
  for(let item of lista){
    try{ await enviarParaPlanilha(item); }
    catch(e){ restantes.push(item); }
  }
  setPendentes(restantes);
  if(!restantes.length){
    alert("✅ Tudo sincronizado com a guia Dados!");
    document.getElementById('ok').innerHTML = 'Cadastro salvo com sucesso';
    document.getElementById('ok').style.display='block';
    document.getElementById('ok').scrollIntoView({behavior:'smooth'});
    carregarPesquisa();
  } else {
    alert("⚠️ Ainda ficaram " + restantes.length + " pendentes. Tenta de novo com internet.");
  }
  if(btn) btn.innerText = '🔄 SINCRONIZAR AGORA';
}

// QUEM LANÇOU - NÃO APAGA QUANDO SALVAR
let campoQuem = document.getElementById('quemLancou');
if(campoQuem){
  let salvo = localStorage.getItem(CHAVE_QUEM);
  if(salvo) campoQuem.value = salvo;
  campoQuem.addEventListener('input', ()=>{
    localStorage.setItem(CHAVE_QUEM, campoQuem.value);
  });
}

atualizar();
atualizarAvisoOffline();
window.addEventListener('online', ()=>{
  let lista = getPendentes();
  if(lista.length) atualizarAvisoOffline();
});

let abaAtual = 1;
function trocarAba(n){
  abaAtual = n;
  [1,2,3].forEach(i=>{
    let s = document.getElementById('step'+i);
    let b = document.getElementById('btnAba'+i);
    if(s) s.classList.toggle('ativo', i===n);
    if(b) b.classList.toggle('ativo', i===n);
  });
  let btnV = document.getElementById('btnVoltar');
  if(btnV){ btnV.style.display = n===1 ? 'none' : 'block'; btnV.onclick = ()=> trocarAba(n-1); }
  let btnP = document.getElementById('btnProx');
  if(btnP){ btnP.style.display = n===3 ? 'none' : 'block'; btnP.innerText = 'Continuar →'; }
  window.scrollTo({top:0, behavior:'smooth'});
  if(n===3 && !dadosPesquisa.length) carregarPesquisa();
}
function proximaAba(){
  if(abaAtual < 3) trocarAba(abaAtual+1);
}

let dadosPesquisa = [];
async function carregarPesquisa(){
  document.getElementById('tabelaPesquisa').innerHTML = '<tr><td colspan="8" style="text-align:center;padding:20px">⏳ Carregando...</td></tr>';
  try{
    let r = await fetch(URL + "?acao=listarConvertidos");
    let d = await r.json();
    dadosPesquisa = d.lista || [];
    desenharTabela(dadosPesquisa);
  }catch(e){
    document.getElementById('tabelaPesquisa').innerHTML = '<tr><td colspan="8" style="text-align:center;padding:20px">⚠️ Não carregou. Confere a URL e clica em Atualizar.</td></tr>';
  }
}
function desenharTabela(lista){
  document.getElementById('totalPesquisa').innerText = `✅ ${lista.length} cadastro(s) encontrado(s)`;
  if(!lista.length){
    document.getElementById('tabelaPesquisa').innerHTML = '<tr><td colspan="8" style="text-align:center;padding:20px">Nenhum cadastro encontrado.</td></tr>';
    return;
  }
    document.getElementById('tabelaPesquisa').innerHTML = lista.map(c=>{
    let inicial = (c.nome||'?').trim().charAt(0).toUpperCase();
    let visita = String(c.visita||'').toUpperCase();
    let pill = visita.includes('SIM') ? '<span class="pill-visita pill-sim">✅ SIM</span>' : '<span class="pill-visita pill-nao">🙏 NÃO</span>';
        return `<tr onclick="editarConvertido('${c.zap}')" style="cursor:pointer">
      <td class="fix-esq"><div class="nome-cell"><span class="avatar">${inicial}</span>${c.nome||''}<br><small style="color:#8AA39D">${c.data||''}</small></div></td>
      <td>📲 ${c.zap||''}</td>
      <td>${c.sexo||''}</td>
      <td>${c.idade||''}</td>
      <td>${c.conjugal||''}</td>
      <td>🏠 ${c.bairro||''}</td>
      <td>${c.endereco||''} ${c.complemento||''}</td>
      <td class="fix-dir">${pill}</td>
    </tr>`;
  }).join('');
}
function filtrarTabela(texto){
  let b = texto.toLowerCase().trim();
  if(!b) return desenharTabela(dadosPesquisa);
  let f = dadosPesquisa.filter(c => Object.values(c).join(' ').toLowerCase().includes(b));
  desenharTabela(f);
}

let listaBairrosGlobal = [];
async function carregarBairros(){
  try{
    let r = await fetch(URL + "?acao=listarBairros");
    let d = await r.json();
    listaBairrosGlobal = d.lista || [];
    if(!listaBairrosGlobal.length) throw new Error("vazio");
  }catch(e){
    listaBairrosGlobal = ["ACAIZAL","ANDRADINA","ANGELIM","ARAGAO","CANAA","CELIO MIRANDA","CENTRO","CIDADE NOVA","COLONIA DO URAIM","JADERLANDIA","JARDIM ATLANTICO","JARDIM BELA VISTA","JARDIM CAMBOATA I","JARDIM CAMBOATA II","JUPARANA","JUSCELINO KUBITSCHEK","LAERCIO CABELINE","MODULO II","MORADA DO SOL","MORADA VERDE","NAGIB DEMASCKI","NOVA CONQUISTA","OURO PRETO","OUTRO","PARAISO","PROMISSAO I","PROMISSAO II","PROMISSAO III","PROMISSAO IV","TIAO MINEIRO","TROPICAL","URAIM","VILA RICA"];
  }
}
carregarBairros();
function filtrarBairro(texto){
  let box = document.getElementById('sugestoesBairro');
  if(!box) return;
  let t = (texto||"").toUpperCase().trim();
  if(t.length < 1){ box.style.display='none'; return; }
  let achados = listaBairrosGlobal.filter(b => b.includes(t));
  if(!achados.length){ box.style.display='none'; return; }
  box.innerHTML = achados.map(b => `<div onclick="selecionarBairro('${b}')">${b}</div>`).join('');
  box.style.display='block';
}
function selecionarBairro(b){
  document.getElementById('bairro').value = b;
  document.getElementById('sugestoesBairro').style.display='none';
  atualizar();
}
document.addEventListener('click', e=>{
  if(!e.target.closest('.wrap-bairro')){
    let box = document.getElementById('sugestoesBairro');
    if(box) box.style.display='none';
  }
});

function limparFormulario(){
  zapOriginal = "";
  let quemSalvo3 = document.getElementById('quemLancou') ? document.getElementById('quemLancou').value : "";
  document.getElementById('form').reset();
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = quemSalvo3;
  document.getElementById('ok').style.display='none';
  let box = document.getElementById('sugestoesBairro');
  if(box) box.style.display='none';
  atualizar();
  trocarAba(1);
  setTimeout(()=>{ document.getElementById('nome').focus(); }, 200);
}

function editarConvertido(zap){
  zapOriginal = zap;
  let c = dadosPesquisa.find(x => x.zap === zap);
  if(!c) return;
  document.getElementById('nome').value = c.nome || "";
  document.getElementById('zap').value = c.zap || "";
  document.getElementById('sexo').value = c.sexo || "";
  document.getElementById('idade').value = c.idade || "";
  document.getElementById('conjugal').value = c.conjugal || "";
  document.getElementById('bairro').value = c.bairro || "";
  document.getElementById('endereco').value = c.endereco || "";
  document.getElementById('complemento').value = c.complemento || "";
  document.getElementById('obs').value = c.obs || "";
  let r = document.querySelector(`input[name="visita"][value="${c.visita}"]`);
  if(r) r.checked = true;
  trocarAba(1);
  atualizar();
  window.scrollTo({top:0, behavior:'smooth'});
}
