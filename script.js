const URL = 'https://script.google.com/macros/s/AKfycbxLZb5umm6UaizCRuGgK6nvzu1ev0FXbYC5L3TsOloj2zlewVzxyEQn7ywqy0K5D_m9WQ/exec'
const URL_ADM = 'https://script.google.com/macros/s/AKfycbweQ8EySEhqCUupCj9E7ofKFFzlwecjdeQUbw-avorTsLVmXaqcTvBdN-VJiNOhbyOw/exec';

const ZAP_EQUIPE = "5591999999999";
const CHAVE_PENDENTES = 'convertidos_pendentes';
const CHAVE_QUEM = 'quem_lancou_salvo';
const CHAVE_USUARIO = 'usuario_salvo';
const CHAVE_CRUZADA = 'cruzada_salva';
const CHAVE_CRUZADA_DATA = 'cruzada_data';

let admValidado = false;
let senhaAdmDigitada = "";
let nomeAdm = "";
let resolverSenhaAdm = null;

function pedirSenhaAdm(){
  return new Promise(resolve=>{
    resolverSenhaAdm = resolve;
    document.getElementById('senhaAdm').value = "";
    document.getElementById('erroSenhaAdm').style.display = 'none';
    document.getElementById('popupSenhaAdm').style.display = 'flex';
    setTimeout(()=>document.getElementById('senhaAdm').focus(), 100);
  });
}

function fecharSenhaAdm(resposta){
  document.getElementById('popupSenhaAdm').style.display = 'none';
  if(resolverSenhaAdm) resolverSenhaAdm(resposta);
}
async function confirmarSenhaAdm(){
  let senha = document.getElementById('senhaAdm').value.trim();
  if(!senha) return;
  let btn = document.getElementById('btnConfirmarSenhaAdm');
  btn.innerText = '⏳ Conferindo...'; btn.disabled = true;
  try{
    let r = await fetch(URL_ADM + "?acao=validarSenhaAdm&senha=" + encodeURIComponent(senha));
    let d = await r.json();
    if(d.ok){
      senhaAdmDigitada = senha;
      admValidado = true;
      nomeAdm = d.nome || "";
      btn.innerText = 'Confirmar'; btn.disabled = false;
      fecharSenhaAdm(true);
      return;
    }
  }catch(e){}
  btn.innerText = 'Confirmar'; btn.disabled = false;
  document.getElementById('erroSenhaAdm').style.display = 'block';
  document.getElementById('senhaAdm').value = "";
  document.getElementById('senhaAdm').focus();
}
document.getElementById('senhaAdm').addEventListener('keydown', e=>{
  if(e.key === 'Enter'){ e.preventDefault(); confirmarSenhaAdm(); }
});

function hojeStr(){ return new Date().toLocaleDateString('pt-BR'); }
function salvarCruzada(){
  let el = document.getElementById('cruzadaCulto');
  if(!el) return;
  localStorage.setItem(CHAVE_CRUZADA, el.value);
  localStorage.setItem(CHAVE_CRUZADA_DATA, hojeStr());
}
function restaurarCruzada(){
  let el = document.getElementById('cruzadaCulto');
  if(!el) return;
  if(localStorage.getItem(CHAVE_CRUZADA_DATA) === hojeStr()){
    el.value = localStorage.getItem(CHAVE_CRUZADA) || "";
  } else {
    el.value = "";
    localStorage.removeItem(CHAVE_CRUZADA);
    localStorage.removeItem(CHAVE_CRUZADA_DATA);
  }
}
let zapOriginal = "";
let idOriginal = "";
let origemOriginal = "Dados";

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
    {id:'usuario', aba:0, msg:'Por gentileza, preencha o campo Quem está lançando'},
    {id:'quemLancou', aba:0, msg:'Por gentileza, preencha o campo Contato'},
    {id:'cruzadaCulto', aba:0, msg:'Por gentileza, preencha o campo Nome da Cruzada/Culto'},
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
  if(!document.querySelector('input[name="definicao"]:checked')){
    mostrarPopup('Ainda há campo pra preencher.\nPor gentileza, preencha o campo Definição');
    trocarAba(3);
    return;
  }
  if(!document.querySelector('input[name="visita"]:checked')){
    mostrarPopup('Ainda há campo pra preencher.\nPor gentileza, preencha o campo Aceita Visita');
    trocarAba(3);
    return;
  }
  let elObs = document.getElementById('obs');
  if(elObs && !elObs.value.trim()){

window.campoFocoPopup = 'obs';
    mostrarPopup('Ainda há campo pra preencher.\nPor gentileza, preencha o campo Observações / Pedido de oração');
    trocarAba(3);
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
    origem: origemOriginal,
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
    obs: document.getElementById('obs').value.trim(),
    definicao: document.querySelector('input[name="definicao"]:checked')?.value || "",
    cruzadaCulto: document.getElementById('cruzadaCulto').value.trim()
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
    restaurarCruzada();
    if(document.getElementById('usuario')) document.getElementById('usuario').value = usuarioSalvo;
    if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = quemSalvo;
    zapOriginal = "";
    trocarAba(1);
    setTimeout(()=>{ document.getElementById('nome').focus(); }, 200);
    btn.innerText = '✅ SALVAR'; btn.disabled = false;
    atualizar();
    return;
  }
  // VISITA REALIZADA: TIRA DA LISTA DA TABELA NA HORA
  if(dados.statusVisita === 'REALIZADA' && idOriginal && origemOriginal === 'Dados'){
    dadosPesquisa = dadosPesquisa.filter(c =>
      !(String(c.id) === String(idOriginal) && (c.origem || 'Dados') === 'Dados')
    );
    let termo = document.getElementById('pesquisaConvertido')?.value || "";
    if(termo.trim()) filtrarTabela(termo);
    else desenharTabela(dadosPesquisa);
  }
  idOriginal = "";
  origemOriginal = "Dados";
  document.getElementById('ok').innerHTML = 'Cadastro salvo com sucesso';
  document.getElementById('ok').style.display='block';
  document.getElementById('ok').scrollIntoView({behavior:'smooth'});
  setTimeout(()=>{ document.getElementById('ok').style.display='none'; }, 2000);
  let usuarioSalvo2 = document.getElementById('usuario') ? document.getElementById('usuario').value : "";
  let quemSalvo2 = document.getElementById('quemLancou') ? document.getElementById('quemLancou').value : "";
  document.getElementById('form').reset();
  restaurarCruzada();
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

restaurarCruzada();
let campoCruzada = document.getElementById('cruzadaCulto');
if(campoCruzada) campoCruzada.addEventListener('input', salvarCruzada);

atualizar();
atualizarAvisoOffline();
window.addEventListener('online', ()=>{
  let lista = getPendentes();
  if(lista.length) atualizarAvisoOffline();
});

let abaAtual = 0;
function trocarAba(n){
  abaAtual = n;
  [0,1,2,3,4].forEach(i=>{
    let s = document.getElementById('step'+i);
    let b = document.getElementById('btnAba'+i);
    if(s) s.classList.toggle('ativo', i===n);
    if(b) b.classList.toggle('ativo', i===n);
  });
  let btnV = document.getElementById('btnVoltar');
  if(btnV){ btnV.style.display = n===0 ? 'none' : 'block'; btnV.onclick = ()=> trocarAba(n-1); }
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
  let guias = [];
  if(document.getElementById('chkDados')?.checked) guias.push('Dados');
  if(document.getElementById('chkVisita')?.checked) guias.push('Visita');
  if(document.getElementById('chkExcluido')?.checked) guias.push('Excluido');
  if(!guias.length){ mostrarPopup('Marca pelo menos uma guia: Dados ou Visita.'); return; }
  document.getElementById('tabelaPesquisa').innerHTML = '<tr><td colspan="8" style="text-align:center;padding:20px">⏳ Carregando...</td></tr>';
  try{
    let r = await fetch(URL + "?acao=listarConvertidos&guias=" + guias.join(','));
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
            <td class="col-check"><input type="checkbox" class="chk-item" value="${c.id||''}" data-origem="${c.origem||'Dados'}" onclick="event.stopPropagation();this.closest('tr').classList.toggle('marcado',this.checked)"></td>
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
  let marcados = [...document.querySelectorAll('.chk-item:checked')].map(c=>String(c.value));
  let lista = marcados.length ? dadosPesquisa.filter(c=>marcados.includes(String(c.id))) : [...dadosPesquisa];
  if(!lista.length) return alert("Nenhum cadastro pra gerar relatório");
  if(!window.jspdf) return alert('❌ A biblioteca do PDF não carregou');
  lista.sort((a,b)=>String(a.nome||'').localeCompare(String(b.nome||''),'pt-BR'));
  let sim = lista.filter(c=>String(c.visita||'').toUpperCase().includes('SIM')).length;
  let masc = lista.filter(c=>String(c.sexo||'').toUpperCase().includes('MASC')).length;
  let fem = lista.filter(c=>String(c.sexo||'').toUpperCase().includes('FEM')).length;
  let hoje = new Date().toLocaleDateString('pt-BR');
  let totalFolhas = Math.ceil(lista.length/26);

  let capa = document.createElement('div');
  capa.id = 'capaPDF';
  capa.innerHTML = '<div style="background:#fff;padding:28px 36px;border-radius:20px;box-shadow:0 20px 50px rgba(0,0,0,.35);font-size:22px;font-weight:800;color:#0F766E;text-align:center">⏳<br>Gerando PDF...</div>';
  capa.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99999;display:flex;align-items:center;justify-content:center';
  document.body.appendChild(capa);

  setTimeout(()=>{
    const { jsPDF } = window.jspdf;
    let doc = new jsPDF({unit:'mm',format:'a4',orientation:'landscape'});
    let cols = [
      {t:'Nº',w:8},{t:'NOME',w:38},{t:'ZAP',w:34},{t:'SEXO',w:24},
      {t:'FAIXA',w:32},{t:'BAIRRO',w:28},{t:'ENDEREÇO',w:32},{t:'ACEITACAO',w:25},{t:'CRUZADA/CULTO',w:27},{t:'VISITA',w:32}
    ];
      for(let p=0;p<totalFolhas;p++){
      if(p>0) doc.addPage();
      doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(17,17,17);
      doc.text('Relatório Novos Convertidos',8,12);
      doc.setFontSize(9); doc.setFont('helvetica','normal');
      doc.text('Pág. '+(p+1)+'/'+totalFolhas,289,12,{align:'right'});
      doc.setFontSize(9); doc.setTextColor(85,85,85);
      doc.text('Gerado em '+hoje+' • '+(marcados.length?'Somente os selecionados':'Todos os cadastros'),8,17);
      doc.setDrawColor(15,118,110); doc.setLineWidth(0.6); doc.line(8,19,289,19);
      doc.setFontSize(10); doc.setTextColor(17,17,17);
      doc.text('Total: '+lista.length+'    Aceita visita: '+sim+'    Masculino: '+masc+'    Feminino: '+fem,8,25);

      let y = 28, x = 8;
      doc.setFillColor(15,118,110); doc.rect(8,y,281,6,'F');
      doc.setTextColor(255,255,255); doc.setFont('helvetica','bold'); doc.setFontSize(7);
      cols.forEach(c=>{ doc.text(c.t,x+1.5,y+4); x+=c.w; });
      y += 6;

      lista.slice(p*26,(p+1)*26).forEach((c,i)=>{
        let visita = String(c.visita||'').toUpperCase().includes('SIM');
                let vals = [String(p*26+i+1).padStart(3,'0'),c.nome||'',c.zap||'',c.sexo||'',c.idade||'',c.bairro||'',((c.endereco||'')+' '+(c.complemento||'')).trim(),
String(c.definicao||'').toUpperCase(),String(c.cruzadaCulto||'').toUpperCase(),visita?'SIM':'NÃO'];
        doc.setFont('helvetica','normal'); doc.setFontSize(7);
        let linhas = vals.map((v,j)=>doc.splitTextToSize(String(v),cols[j].w-3));
        let alt = Math.max(...linhas.map(l=>l.length))*3+2;
        if(i%2) { doc.setFillColor(248,252,251); doc.rect(8,y,281,alt,'F'); }
        x = 8;
        vals.forEach((v,j)=>{
          doc.setFont('helvetica',j===1?'bold':'normal');
          if(j===9) doc.setTextColor(visita?22:153,visita?101:27,visita?52:27);
          else doc.setTextColor(17,17,17);
          doc.text(linhas[j],x+1.5,y+3.5);
          x += cols[j].w;
        });
        doc.setDrawColor(220,230,227); doc.setLineWidth(0.2); doc.line(8,y+alt,289,y+alt);
        y += alt;
      });
      doc.setFontSize(7); doc.setTextColor(136,136,136); doc.setFont('helvetica','normal');
      doc.text('Dados salvos na base de Evangelismo',148.5,205,{align:'center'});
    }
    doc.save('relatorio-novos-convertidos.pdf');
    document.getElementById('capaPDF')?.remove();
  },3000);
}

function salvarPDF(){
  if(typeof html2pdf==='undefined') return alert('❌ A biblioteca do PDF não carregou');
  let tela = document.getElementById('relatorioTela');
  tela.querySelectorAll('.rel-folha').forEach(folha=>{
  folha.style.cssText += ';width:760px;max-width:760px;margin:0;background:#fff';
  folha.querySelector('.rel-tabela').style.overflow = 'visible';
  let tabela = folha.querySelector('table');
  tabela.style.tableLayout = 'fixed';
  tabela.style.width = '100%';
    folha.querySelectorAll('td,th').forEach(c=>{ c.style.whiteSpace='normal'; c.style.wordBreak='break-word'; c.style.fontSize='7px'; c.style.padding='2px 3px'; c.style.lineHeight='1.2'; });
  folha.querySelectorAll('.rel-pill').forEach(c=>{ c.style.fontSize='7px'; c.style.padding='1px 5px'; });
  let top = folha.querySelector('.rel-top');
  top.style.cssText = 'background:#fff;color:#111;padding:8px 10px;border-bottom:2px solid #0F766E';
  top.querySelector('h1').style.cssText = 'font-size:13px;margin:2px 0';
  top.querySelector('p').style.cssText = 'font-size:9px;margin:0;color:#555';
  folha.querySelector('.rel-cards').style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px 10px';
    folha.querySelectorAll('.rel-card').forEach(c=>{ c.style.padding='5px'; c.style.display='flex'; c.style.flexDirection='row-reverse'; c.style.justifyContent='center'; c.style.alignItems='center'; c.style.gap='4px'; });
  folha.querySelectorAll('.rel-card b').forEach(c=>c.style.fontSize='11px');
  folha.querySelectorAll('.rel-card span').forEach(c=>c.style.fontSize='8px');
  folha.querySelector('.rel-rodape').style.cssText = 'font-size:7px;padding:4px;color:#888;text-align:center;background:#fff;border:none';
  });
  html2pdf().set({
    margin:8,
    filename:'relatorio-novos-convertidos.pdf',
    image:{type:'jpeg',quality:0.98},
    html2canvas:{scale:2,useCORS:true,scrollX:0,scrollY:0},
    jsPDF:{unit:'mm',format:'a4',orientation:'landscape'},
    pagebreak:{mode:['css','legacy']}
  }).from(tela).save().then(()=>{
    document.getElementById('capaPDF')?.remove();
    [...document.body.children].forEach(el=>{ if(el!==tela) el.style.display = el.dataset.displayAntigo||''; });
    tela.style.display='none';
  }).catch(e=>alert('❌ Erro: '+e.message));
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
  idOriginal = "";
  origemOriginal = "Dados";
  let ne2 = document.getElementById('nomeEditando');
  if(ne2){ ne2.innerText = ""; ne2.style.display = 'none'; }
  let usuarioSalvo3 = document.getElementById('usuario') ? document.getElementById('usuario').value : "";
  let quemSalvo3 = document.getElementById('quemLancou') ? document.getElementById('quemLancou').value : "";
  document.querySelectorAll('input, textarea, select').forEach(el=>{
    if(el.id === 'chkDados' || el.id === 'chkVisita' || el.id === 'chkTodos') return;
    if(el.type === 'radio' || el.type === 'checkbox') el.checked = false;
    else el.value = "";
    el.readOnly = false;
  });
  restaurarCruzada();
  if(document.getElementById('usuario')) document.getElementById('usuario').value = usuarioSalvo3;
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = quemSalvo3;
  bloquearStatus();
  let camposResp = document.getElementById('camposResponsavel');
  if(camposResp) camposResp.style.display = 'none';
  let ok = document.getElementById('ok');
  if(ok) ok.style.display = 'none';
  let box = document.getElementById('sugestoesBairro');
  if(box) box.style.display = 'none';
  atualizar();
  trocarAba(1);
  setTimeout(()=>{ document.getElementById('nome').focus(); }, 200);
}

function editarConvertido(id){
  let c = dadosPesquisa.find(x => String(x.id) === String(id));
  if(!c) return;
  zapOriginal = c.zap;
  idOriginal = c.id;
  origemOriginal = c.origem || "Dados";
  let ne = document.getElementById('nomeEditando');
  if(ne){ ne.innerText = '✏️ Editando: ' + (c.nome || ''); ne.style.display = 'block'; }
  // MOSTRA QUEM FEZ O CADASTRO
  if(document.getElementById('usuario')) document.getElementById('usuario').value = c.usuario || "";
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').value = c.quemLancou || "";
  if(document.getElementById('usuario')) document.getElementById('usuario').readOnly = false;
  if(document.getElementById('quemLancou')) document.getElementById('quemLancou').readOnly = false;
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
  document.querySelectorAll('input[name="definicao"]').forEach(x=>{
    x.checked = String(c.definicao||'').toLowerCase() === x.value.toLowerCase();
  });
  document.getElementById('cruzadaCulto').value = c.cruzadaCulto || "";
  document.getElementById('cruzadaCulto').readOnly = false;
  let realizada = String(c.statusVisita||'').toUpperCase().includes('REALIZADA');
  let statusAtual = String(c.statusVisita||'PENDENTE').toUpperCase().replace('VISITA ','');
  document.querySelectorAll('input[name="statusVisita"]').forEach(x=>{
    x.disabled = false;
    x.checked = x.value === statusAtual;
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

// EXCLUIR - SÓ COM SENHA DO ADM
function verificarPermissaoExcluir(){
  let btn = document.getElementById('btnExcluir');
  if(!btn) return;
  btn.style.display = 'block';
    let emVisita = document.getElementById('chkVisita')?.checked || document.getElementById('chkExcluido')?.checked;
  btn.disabled = !!emVisita;
  btn.style.opacity = emVisita ? '0.4' : '1';
  btn.style.pointerEvents = emVisita ? 'none' : 'auto';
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
  if(document.getElementById('chkVisita')?.checked) return mostrarPopup("Na lista de Visita não exclui. Volta pra Lançado pra excluir.");
  let marcados = [...document.querySelectorAll('.chk-item:checked')]
    .map(c=>({id:String(c.value), origem:c.dataset.origem || "Dados"}))
    .filter(c=>c.id);
  if(!marcados.length) return mostrarPopup("Marca o quadradinho de quem tu quer excluir primeiro.");
  if(!await pedirSenhaAdm()) return;
  if(!await perguntarExcluir("Quer mesmo excluir o item?")) return;

  let ehMarcado = c => marcados.some(m => m.id === String(c.id) && m.origem === (c.origem || "Dados"));
  let itens = dadosPesquisa.filter(ehMarcado);

  // TIRA DA TABELA NA HORA
  dadosPesquisa = dadosPesquisa.filter(c => !ehMarcado(c));
  let termo = document.getElementById('pesquisaConvertido')?.value || "";
  if(termo.trim()) filtrarTabela(termo);
  else desenharTabela(dadosPesquisa);

  let falhou = false;
  await Promise.all(itens.map(async c=>{
    let q = new URLSearchParams({acao:"excluirConvertido", id:c.id, origem:c.origem || "Dados", senhaAdm:senhaAdmDigitada});
    try{
      let r = await fetch(URL + "?" + q.toString());
      let d = await r.json();
      if(!d.ok || !d.apagados) falhou = true;
    }catch(e){ falhou = true; }
  }));
  senhaAdmDigitada = "";
  admValidado = false;

  if(falhou){
    mostrarPopup("⚠️ Não excluiu na planilha. Confere e tenta de novo.");
    carregarPesquisa();
  }
}


// RECLAMA NA HORA QUE SAI DO WHATSAPP ERRADO
let campoZap = document.getElementById('zap');
if(campoZap){
  campoZap.addEventListener('blur', ()=>{
    let digitos = campoZap.value.replace(/\D/g,'');
    if(digitos.length && digitos.length !== 11){
      mostrarPopup('<b style="color:#DC2626">WhatsApp está incompleto.</b>\nEsse contato é <b style="color:#DC2626">MUITO IMPORTANTE</b> pra nós.\nPor gentileza, digite os <b style="color:#DC2626">11 números sequencialmente</b>\nassim 91986032155');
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

// SE JÁ TEM USUARIO SALVO, PULA A ABA USUARIO
if(localStorage.getItem(CHAVE_USUARIO) && localStorage.getItem(CHAVE_QUEM)){
  trocarAba(1);
} else {
  trocarAba(0);
}

let listaCruzadasGlobal = [];
async function carregarCruzadas(){
  try{
    let r = await fetch(URL + "?acao=listarCruzadas");
    let d = await r.json();
    listaCruzadasGlobal = (d.lista||[]).map(v=>String(v).toUpperCase());
  }catch(e){
    listaCruzadasGlobal = [];
  }
}
carregarCruzadas();
function filtrarCruzada(texto){
  let box = document.getElementById('sugestoesCruzada');
  if(!box) return;
  let t = (texto||"").toUpperCase().trim();
  if(t.length < 1){ box.style.display='none'; return; }
  let achados = listaCruzadasGlobal.filter(v => v.includes(t));
  if(!achados.length){ box.style.display='none'; return; }
  box.innerHTML = achados.map(v => `<div onclick="selecionarCruzada('${v}')">${v}</div>`).join('');
  box.style.display='block';
}


function selecionarCruzada(v){
  document.getElementById('cruzadaCulto').value = v;
  document.getElementById('sugestoesCruzada').style.display='none';
  salvarCruzada();
}

document.addEventListener('click', e=>{
    if(!e.target.closest('.wrap-cruzada')){
    let box = document.getElementById('sugestoesCruzada');
    if(box) box.style.display='none';
  }
});

function limparPesquisa(){
  document.getElementById('pesquisaConvertido').value = "";
  let chk = document.getElementById('chkTodos');
  if(chk) chk.checked = false;
  dadosPesquisa = [];
  document.getElementById('totalPesquisa').innerText = "✅ 0 cadastro(s) encontrado(s)";
  document.getElementById('tabelaPesquisa').innerHTML = '<tr><td colspan="10" style="text-align:center;padding:20px">Lista limpa. Clica em Atualizar pra carregar de novo.</td></tr>';
}

function abrirBairros(){
  let bairros = [...new Set(dadosPesquisa.map(c=>String(c.bairro||"").trim().toUpperCase()).filter(Boolean))].sort();
  document.getElementById('listaBairrosPopup').innerHTML = bairros.length
    ? bairros.map(b=>`<div onclick="escolherBairro('${b}')" style="padding:12px;border-bottom:1px solid #E5E7EB;font-weight:700;cursor:pointer">${b}</div>`).join('')
    : '<div style="padding:12px">Não foi localizado o bairro.<br>Clica em Atualizar primeiro.</div>';
  document.getElementById('popupBairros').style.display = 'flex';
}
function escolherBairro(b){
  document.getElementById('popupBairros').style.display = 'none';
  document.getElementById('pesquisaConvertido').value = b;
  filtrarTabela(b);
}

function enviarZap(){
  var linhas = document.querySelectorAll('#tabelaPesquisa tr');
  var texto = 'Listagem Conversão\nAcesse o link para Visitas\nhttps://htecsistema.github.io/CadConvert/\n---------------------------------------';
  var qtd = 0;
  linhas.forEach(function(tr){
    var td = tr.querySelectorAll('td');
    if(td.length < 10) return;
    qtd++;
    var visita = td[9].innerText.replace(/[^\p{L}\s]/gu,'').trim();
    texto += '\nNome:  *' + td[2].innerText.trim() + '*';
    texto += '\nContato: *' + td[3].innerText.trim() + '*';
    texto += '\nEndereço: *' + td[7].innerText.trim() + ' - ' + td[8].innerText.trim() + '*';
    texto += '\nPedido de Visita: *' + visita + '*';
    texto += '\n---------------------------------------';
  });
  if(!qtd){ alert('Nenhum cadastro na tabela pra enviar.'); return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
}

let chkD = document.getElementById('chkDados');
let chkV = document.getElementById('chkVisita');
let chkE = document.getElementById('chkExcluido');
function marcarGuia(guia){
  if(chkD) chkD.checked = guia === 'Dados';
  if(chkV) chkV.checked = guia === 'Visita';
  if(chkE) chkE.checked = guia === 'Excluido';
  verificarPermissaoExcluir();
  carregarPesquisa();
}
