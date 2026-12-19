const URL = 'https://script.google.com/macros/s/AKfycbxLZb5umm6UaizCRuGgK6nvzu1ev0FXbYC5L3TsOloj2zlewVzxyEQn7ywqy0K5D_m9WQ/exec'
const ZAP_EQUIPE = "5591999999999";
const CHAVE_PENDENTES = 'convertidos_pendentes';
const CHAVE_QUEM = 'quem_lancou_salvo';
const CHAVE_USUARIO = 'usuario_salvo';
let zapOriginal = "";
let idOriginal = "";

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

function mostrarPopup(msg){
  let p = document.getElementById('popupMsg');
  let t = document.getElementById('popupTexto');
  if(!p || !t) return;
    t.innerHTML = msg;
  p.style.display = 'flex';
}

async function enviar(e){
  e.preventDefault();
  let btn = document.querySelector('.btn');

  // VALIDAÇÃO DO SISTEMA - AVISA E VAI PRA ABA DO CAMPO
  let camposObrigatorios = [
    {id:'usuario', aba:1, msg:'Por gentileza, preencha o campo Quem está lançando'},
    {id:'quemLancou', aba:1, msg:'Por gentileza, preencha o campo Contato'},
    {id:'nome', aba:1, msg:'Por gentileza, preencha o campo Nome Completo'},
    {id:'sexo', aba:1, msg:'Por gentileza, preencha o campo Sexo'},
    {id:'idade', aba:1, msg:'Por gentileza, preencha o campo Faixa Etária'},
    {id:'conjugal', aba:1, msg:'Por gentileza, preencha o campo Situação Conjugal'},
    {id:'endereco', aba:2, msg:'Por gentileza, preencha o campo Endereço'},
    {id:'bairro', aba:2, msg:'Por gentileza, preencha o campo Bairro'},
  ];
  for(let c of camposObrigatorios){
    let el = document.getElementById(c.id);
    if(el && !el.value.trim()){
      mostrarPopup('⚠️ Ainda há campo pra preencher.\n' + c.msg);
      trocarAba(c.aba);
      setTimeout(()=>{ el.focus(); }, 200);
      return;
    }
  }
  if(!document.querySelector('input[name="visita"]:checked')){
    mostrarPopup('Ainda há campo pra preencher.\nPor gentileza, preencha o campo Aceita Visita');
    trocarAba(3);
    return;
  }
  let elObs = document.getElementById('obs');
  if(elObs && !elObs.value.trim()){
    mostrarPopup('Ainda há campo pra preencher.\nPor gentileza, preencha o campo Observações / Pedido de oração');
    trocarAba(3);
    setTimeout(()=>{ elObs.focus(); }, 200);
    return;
  }
  if(document.querySelector('input[name="statusVisita"]:checked')?.value === 'REALIZADA'){
    if(!document.getElementById('respVisita').value.trim()){
      mostrarPopup('Ainda há campo pra preencher.\nPor gentileza, preencha o campo Nome do responsável da visita');
      trocarAba(3);
      setTimeout(()=>{ document.getElementById('respVisita').focus(); }, 200);
      return;
    }
    if(!document.getElementById('zapRespVisita').value.trim()){
      mostrarPopup('Ainda há campo pra preencher.\nPor gentileza, preencha o campo Zap do responsável');
      trocarAba(3);
      setTimeout(()=>{ document.getElementById('zapRespVisita').focus(); }, 200);
      return;
    }
  }
  btn.innerText = '⏳ SALVANDO...'; btn.disabled = true;
  let dados = {
    zapOriginal: zapOriginal,
    idOriginal: idOriginal,
    usuario: document.getElementById('usuario') ? document.getElementById('usuario').value.trim() : "",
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
    statusVisita: document.querySelector('input[name="statusVisita"]:checked')?.value || "PENDENTE",
    respVisita: document.getElementById('respVisita').value.trim(),
    zapRespVisita: document.getElementById('zapRespVisita').value.trim(),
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
    setTimeout(()=>{ document.getElementById('ok').style.display='none'; }, 2000);
    let usuarioSalvo = document.getElementById('usuario') ? document.getElementById('usuario').value : "";
    let quemSalvo = document.getElementById('quemLancou') ? document.getElementById('quemLancou').value : "";
    document.getElementById('form').reset();
    if(document.getElementById('usuario')) document.getElementById('usuario').value = usuarioSalvo;
    if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = quemSalvo;
    zapOriginal = "";
    trocarAba(1);
    setTimeout(()=>{ document.getElementById('nome').focus(); }, 200);
    btn.innerText = '✅ SALVAR'; btn.disabled = false;
    atualizar();
    return;
  }

  document.getElementById('ok').innerHTML = 'Cadastro salvo com sucesso';
  document.getElementById('ok').style.display='block';
  document.getElementById('ok').scrollIntoView({behavior:'smooth'});
  setTimeout(()=>{ document.getElementById('ok').style.display='none'; }, 2000);
  let usuarioSalvo2 = document.getElementById('usuario') ? document.getElementById('usuario').value : "";
  let quemSalvo2 = document.getElementById('quemLancou') ? document.getElementById('quemLancou').value : "";
  document.getElementById('form').reset();
  if(document.getElementById('usuario')) document.getElementById('usuario').value = usuarioSalvo2;
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = quemSalvo2;
  zapOriginal = "";
  trocarAba(1);
  setTimeout(()=>{ document.getElementById('nome').focus(); }, 200);
  btn.innerText = '✅ SALVAR'; btn.disabled = false;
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
    setTimeout(()=>{ document.getElementById('ok').style.display='none'; }, 2000);
    carregarPesquisa();
  } else {
    alert("⚠️ Ainda ficaram " + restantes.length + " pendentes. Tenta de novo com internet.");
  }
  if(btn) btn.innerText = '🔄 SINCRONIZAR AGORA';
}

// USUARIO + QUEM LANÇOU - NÃO APAGA QUANDO SALVAR / LIMPAR, JÁ VEM PREENCHIDO
let campoUsuario = document.getElementById('usuario');
if(campoUsuario){
  let salvoU = localStorage.getItem(CHAVE_USUARIO);
  if(salvoU) campoUsuario.value = salvoU;
  campoUsuario.addEventListener('input', ()=>{
    localStorage.setItem(CHAVE_USUARIO, campoUsuario.value);
  });
}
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
  [1,2,3,4].forEach(i=>{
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
  if(n===4 && !dadosPesquisa.length) carregarPesquisa();
}
function proximaAba(){
  if(abaAtual < 4) trocarAba(abaAtual+1);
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
    document.getElementById('tabelaPesquisa').innerHTML = '<tr><td colspan="10" style="text-align:center;padding:20px">Nenhum cadastro encontrado.</td></tr>';
    return;
  }
  document.getElementById('tabelaPesquisa').innerHTML = lista.map((c,i)=>{
    let visita = String(c.visita||'').toUpperCase();
    let pill = visita.includes('SIM') ? '<span class="pill-visita pill-sim">✅ SIM</span>' : '<span class="pill-visita pill-nao">🙏 NÃO</span>';
    return `<tr>
      <td class="col-check"><input type="checkbox" class="chk-item" value="${c.id||''}" onclick="event.stopPropagation();this.closest('tr').classList.toggle('marcado',this.checked)"></td>
      <td class="col-num">${i+1}</td>
            <td class="fix-esq" onclick="editarConvertido('${c.id}')" style="cursor:pointer">${c.nome||''}</td>
      <td class="col-zap"> ${c.zap||''}</td>
      <td>${c.sexo||''}</td>
      <td>${c.idade||''}</td>
      <td>${c.conjugal||''}</td>
      <td>${c.bairro||''}</td>
      <td>${c.endereco||''} ${c.complemento||''}</td>
      <td class="fix-dir">${pill}</td>
    </tr>`;
  }).join('');
}

function marcarTodos(chk){
  document.querySelectorAll('.chk-item').forEach(c=>{
    c.checked = chk.checked;
    c.closest('tr').classList.toggle('marcado', chk.checked);
  });
}

function gerarRelatorio(){
  let marcados = [...document.querySelectorAll('.chk-item:checked')].map(c=>c.value);
  let lista = marcados.length ? dadosPesquisa.filter(c=>marcados.includes(c.zap)) : dadosPesquisa;
  if(!lista.length) return alert("Nenhum cadastro pra gerar relatório");
  let linhas = lista.map((c,i)=>`<tr><td>${i+1}</td><td>${c.nome||''}</td><td>${c.zap||''}</td><td>${c.bairro||''}</td><td>${c.endereco||''}</td><td>${c.visita||''}</td></tr>`).join('');
  let w = window.open('','_blank');
  w.document.write(`<html><head><title>Relatório Novos Convertidos</title><style>body{font-family:Arial}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #999;padding:4px 6px}th{background:#0F766E;color:#fff}h2{text-align:center}</style></head><body><h2>Relatório Novos Convertidos - ${lista.length} pessoa(s)</h2><table><thead><tr><th>Nº</th><th>NOME</th><th>ZAP</th><th>BAIRRO</th><th>ENDEREÇO</th><th>VISITA</th></tr></thead><tbody>${linhas}</tbody></table><script>window.print()<\/script></body></html>`);
  w.document.close();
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

// MENSAGEM DO SISTEMA - POR CAMPO
const mensagensCampos = {
  usuario: "Por gentileza, preencha o campo Quem está lançando",
  quemLancou: "Por gentileza, preencha o campo Contato",
  nome: "Por gentileza, preencha o campo Nome Completo",
  sexo: "Por gentileza, preencha o campo Sexo",
  idade: "Por gentileza, preencha o campo Faixa Etária",
  conjugal: "Por gentileza, preencha o campo Situação Conjugal",
  endereco: "Por gentileza, preencha o campo Endereço",
  bairro: "Por gentileza, preencha o campo Bairro",
  obs: "Por gentileza, preencha o campo Observações / Pedido de oração"
};
Object.keys(mensagensCampos).forEach(id=>{
  let el = document.getElementById(id);
  if(!el) return;
  el.addEventListener('invalid', ()=>{
    el.setCustomValidity(mensagensCampos[id]);
  });
  el.addEventListener('input', ()=>{
    el.setCustomValidity('');
  });
  el.addEventListener('change', ()=>{
    el.setCustomValidity('');
  });
});
// ACEITA VISITA
let radioVisita = document.querySelector('input[name="visita"][value="SIM"]');
if(radioVisita){
  radioVisita.addEventListener('invalid', ()=>{
    radioVisita.setCustomValidity('Por gentileza, preencha o campo Aceita Visita');
  });
  document.querySelectorAll('input[name="visita"]').forEach(r=>{
    r.addEventListener('change', ()=>{
      radioVisita.setCustomValidity('');
    });
  });
}

function limparFormulario(){
  zapOriginal = "";
  let usuarioSalvo3 = document.getElementById('usuario') ? document.getElementById('usuario').value : "";
  let quemSalvo3 = document.getElementById('quemLancou') ? document.getElementById('quemLancou').value : "";
  document.getElementById('form').reset();
  if(document.getElementById('usuario')) document.getElementById('usuario').value = usuarioSalvo3;
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = quemSalvo3;
  document.getElementById('ok').style.display='none';
  let box = document.getElementById('sugestoesBairro');
  if(box) box.style.display='none';
  atualizar();
  trocarAba(1);
  setTimeout(()=>{ document.getElementById('nome').focus(); }, 200);
}

function editarConvertido(id){
  let c = dadosPesquisa.find(x => String(x.id) === String(id));
  if(!c) return;
  zapOriginal = c.zap;
  idOriginal = c.id;
  // MOSTRA QUEM FEZ O CADASTRO
  if(document.getElementById('usuario')) document.getElementById('usuario').value = c.usuario || "";
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = c.quemLancou || "";
  let ehAdmin = String(c.quemLancou || "").replace(/\D/g,'') === "91986032155";
  if(document.getElementById('usuario')) document.getElementById('usuario').readOnly = !ehAdmin;
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').readOnly = !ehAdmin;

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
  let realizada = String(c.statusVisita||'').toUpperCase().includes('REALIZADA');
  document.querySelectorAll('input[name="statusVisita"]').forEach(x=>{
    x.disabled = false;
    x.checked = realizada ? x.value==='REALIZADA' : x.value==='PENDENTE';
  });
  document.getElementById('respVisita').value = c.respVisita || "";
  document.getElementById('zapRespVisita').value = c.zapRespVisita || "";
  document.getElementById('camposResponsavel').style.display = realizada ? 'flex' : 'none';
  let travaResp = (c.respVisita || c.zapRespVisita) && String(c.quemLancou || "").replace(/\D/g,'') !== "91996358365";
  document.getElementById('respVisita').readOnly = !!travaResp;
  document.getElementById('zapRespVisita').readOnly = !!travaResp;

  if(typeof verificarPermissaoExcluir === 'function') verificarPermissaoExcluir();

  trocarAba(1);
  atualizar();
  window.scrollTo({top:0, behavior:'smooth'});
}

// EXCLUIR - SÓ SE O CONTATO FOR (91) 98603-2155
const ZAP_ADMIN = "91986032155";

function verificarPermissaoExcluir(){
  let campo = document.getElementById('quemLancou');
  let btn = document.getElementById('btnExcluir');
  if(!campo || !btn) return;
  let numero = campo.value.replace(/\D/g,'');
  btn.style.display = (numero === ZAP_ADMIN) ? 'block' : 'none';
}

// escuta quando digitar o contato e já confere ao abrir
let campoQuemExcluir = document.getElementById('quemLancou');
if(campoQuemExcluir){
  campoQuemExcluir.addEventListener('input', verificarPermissaoExcluir);
}
verificarPermissaoExcluir();
setInterval(verificarPermissaoExcluir, 1000);

let resolverConfirmar = null;
function perguntarExcluir(texto){
  return new Promise(resolve=>{
    resolverConfirmar = resolve;
    document.getElementById('popupConfirmarTexto').innerText = texto;
    document.getElementById('popupConfirmar').style.display = 'flex';
  });
}
function fecharConfirmar(resposta){
  document.getElementById('popupConfirmar').style.display = 'none';
  if(resolverConfirmar) resolverConfirmar(resposta);
}

async function excluirSelecionados(){
  let numero = document.getElementById('quemLancou').value.replace(/\D/g,'');
  if(numero !== ZAP_ADMIN) return mostrarPopup("⛔ Só o administrador pode excluir.");
  let marcados = [...document.querySelectorAll('.chk-item:checked')].map(c=>c.value).filter(Boolean);
  if(!marcados.length) return mostrarPopup("Marca o quadradinho de quem tu quer excluir primeiro.");
  if(!await perguntarExcluir("Quer mesmo excluir o item?")) return;

  // TIRA DA LISTA NA HORA
  dadosPesquisa = dadosPesquisa.filter(c => !marcados.includes(String(c.id)));
  desenharTabela(dadosPesquisa);

  // EXCLUI NA PLANILHA POR TRÁS, TODOS JUNTOS
  await Promise.all(marcados.map(zap=>{
    let q = new URLSearchParams({acao:"excluirConvertido", id:zap, quemLancou:document.getElementById('quemLancou').value});
    return fetch(URL + "?" + q.toString()).catch(()=>{});
  }));
}

// RECLAMA NA HORA QUE SAI DO WHATSAPP ERRADO
let campoZap = document.getElementById('zap');
if(campoZap){
  campoZap.addEventListener('blur', ()=>{
    let digitos = campoZap.value.replace(/\D/g,'');
    if(digitos.length && digitos.length !== 11){
      mostrarPopup('<b style="color:#DC2626">WhatsApp está incompleto.</b>\nPerdão Crente!\nEsse contato é <b style="color:#DC2626">MUITO IMPORTANTE</b> pra nós.\nPor gentileza, digite os <b style="color:#DC2626">11 números sequencialmente</b>\nassim 91986032155');
      let btnOk = document.querySelector('#popupMsg button');
      if(btnOk){
        btnOk.onclick = ()=>{
          document.getElementById('popupMsg').style.display='none';
          campoZap.value = '';
          atualizar();
          setTimeout(()=>{ campoZap.focus(); }, 100);
        };
      }
    }
  });
}

function bloquearStatus(){
  document.querySelectorAll('input[name="statusVisita"]').forEach(r=>{
    r.disabled = true;
    r.checked = (r.value === 'PENDENTE');
  });
}
function desbloquearStatus(){
  document.querySelectorAll('input[name="statusVisita"]').forEach(r=> r.disabled = false);
}
bloquearStatus();
document.getElementById('form').addEventListener('reset', ()=> setTimeout(()=>{ bloquearStatus(); document.getElementById('camposResponsavel').style.display='none'; idOriginal = ""; }, 50));
document.getElementById('tabelaPesquisa').addEventListener('click', e=>{
  if(e.target.type === 'checkbox') return;
  setTimeout(desbloquearStatus, 100);
});

document.querySelectorAll('input[name="statusVisita"]').forEach(r=>{
  r.addEventListener('change', ()=>{
    document.getElementById('camposResponsavel').style.display =
      document.querySelector('input[name="statusVisita"]:checked')?.value === 'REALIZADA' ? 'flex' : 'none';
  });
});
