(function () {
  'use strict';

  var NAV = [
    ['index.html', 'Início', 'inicio'],
    ['a-liga.html', 'A Liga', 'a-liga'],
    ['times.html', 'Times Filiados', 'times'],
    ['diretoria.html', 'Diretoria', 'diretoria'],
    ['noticias.html', 'Notícias', 'noticias'],
    ['contato.html', 'Contato', 'contato']
  ];
  var pagina = document.body.getAttribute('data-pagina');

  function $(s) { return document.querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function paragrafos(t) {
    return String(t || '').split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean)
      .map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
  }
  function dois(n) { return String(n == null ? 0 : n).padStart(2, '0'); }
  function dataBR(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    if (!m) return '';
    return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
  }
  function iniciais(nome) {
    var ignorar = ['de', 'da', 'do', 'dos', 'das', 'e', 'fc', 'f.c', 'f.c.'];
    return String(nome || '').split(/\s+/).filter(function (w) { return w && ignorar.indexOf(w.toLowerCase()) < 0; })
      .slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
  }
  function slug(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }
  function dados(nome) {
    return fetch(nome + '.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(function () { return null; });
  }
  function lista(d) { return d && Array.isArray(d.itens) ? d.itens : []; }

  /* componentes */
  function cartaoTime(t) {
    var escudo = t.escudo
      ? '<img src="' + esc(t.escudo) + '" alt="Escudo do ' + esc(t.nome) + '" loading="lazy">'
      : '<span class="sigla" aria-hidden="true">' + esc(iniciais(t.nome)) + '</span>';
    return '<article class="time"><div class="escudo">' + escudo + '</div><h3>' + esc(t.nome) + '</h3><p>' + esc(t.local) + '</p></article>';
  }
  function cartaoDiretor(d) {
    var foto = d.foto
      ? '<img src="' + esc(d.foto) + '" alt="Foto de ' + esc(d.nome) + '" loading="lazy">'
      : '<span class="sigla" aria-hidden="true">' + esc(iniciais(d.nome)) + '</span>';
    return '<article class="diretor">' + foto + '<div><h3>' + esc(d.nome) + '</h3><p>' + esc(d.cargo) + '</p></div></article>';
  }
  function idNoticia(n) { return 'n-' + (n.data || '') + '-' + slug(n.titulo); }
  function cartaoNoticia(n, completo) {
    var foto = n.foto ? '<img src="' + esc(n.foto) + '" alt="" loading="lazy">' : '';
    var fim = completo
      ? (n.texto ? '<details><summary>Ler notícia completa</summary><div class="texto">' + paragrafos(n.texto) + '</div></details>' : '') + botoesCompartilhar(n)
      : '<a class="ler" href="noticias.html#' + esc(idNoticia(n)) + '">Ler notícia</a>';
    return '<article class="noticia" id="' + esc(idNoticia(n)) + '">' + foto +
      '<div class="corpo"><time datetime="' + esc(n.data) + '">' + esc(dataBR(n.data)) + '</time>' +
      '<h3>' + esc(n.titulo) + '</h3>' + (n.resumo ? '<p>' + esc(n.resumo) + '</p>' : '') + fim + '</div></article>';
  }
  function linkNoticia(n) { return location.origin + location.pathname + '#' + idNoticia(n); }
  function botoesCompartilhar(n) {
    var url = linkNoticia(n), msg = n.titulo + ' ' + url;
    return '<div class="compartilhar"><span>Compartilhar:</span>' +
      '<a href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">Facebook</a>' +
      '<button type="button" class="copiar-link" data-link="' + esc(url) + '">Copiar link</button></div>';
  }
  function copiarLink(btn) {
    var url = btn.getAttribute('data-link'), original = btn.textContent;
    function feito() { btn.textContent = 'Link copiado!'; setTimeout(function () { btn.textContent = original; }, 2000); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(feito, function () { window.prompt('Copie o link:', url); });
    } else { window.prompt('Copie o link:', url); }
  }
  function porData(a, b) { return String(b.data || '').localeCompare(String(a.data || '')); }
  function preencher(sel, itens, fn, vazio) {
    var el = $(sel);
    if (!el) return;
    el.innerHTML = itens.length ? itens.map(fn).join('') : '<p class="vazio">' + vazio + '</p>';
  }

  /* topo e rodapé */
  function montarTopo() {
    var links = NAV.map(function (n) {
      return '<li><a href="' + n[0] + '"' + (n[2] === pagina ? ' aria-current="page"' : '') + '>' + n[1] + '</a></li>';
    }).join('');
    document.body.insertAdjacentHTML('afterbegin',
      '<a class="pular" href="#conteudo">Ir para o conteúdo</a>' +
      '<header class="topo"><div class="wrap">' +
      '<a class="marca" href="index.html"><img src="/logo-topo.png" alt=""><span>Liga Rafaelense de Futsal</span></a>' +
      '<button class="btn-menu" type="button" aria-expanded="false" aria-controls="menu">Menu</button>' +
      '<nav aria-label="Principal"><ul class="menu" id="menu">' + links + '</ul></nav></div></header>');
    var btn = $('.btn-menu'), menu = $('#menu');
    btn.addEventListener('click', function () {
      var aberto = menu.classList.toggle('aberto');
      btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
  }
  function montarRodape(liga) {
    var insta = liga.instagram ? '<p>Instagram: <a href="https://www.instagram.com/' + esc(liga.instagram) + '">@' + esc(liga.instagram) + '</a></p>' : '';
    var mail = liga.email ? '<p>E-mail: <a href="mailto:' + esc(liga.email) + '">' + esc(liga.email) + '</a></p>' : '';
    var cnpj = liga.cnpj ? '<p>CNPJ: ' + esc(liga.cnpj) + '</p>' : '';
    var ano = new Date().getFullYear();
    document.body.insertAdjacentHTML('beforeend',
      '<footer class="rodape"><div class="wrap"><div><h2>' + esc(liga.nome || 'Liga Rafaelense de Futsal') + '</h2><p>' + esc(liga.cidade || '') + '</p>' + cnpj + '</div>' +
      '<div><h2>Contatos</h2>' + insta + mail + '</div>' +
      '<p class="direitos">© ' + esc(liga.fundacao || '') + ' - ' + ano + ' ' + esc(liga.nome || 'Liga Rafaelense de Futsal') + '. Todos os direitos reservados.</p></div></footer>');
  }

  /* páginas */
  function paginaInicio(liga, times, diretoria, noticias) {
    if (liga.chamada) $('#chamada').textContent = liga.chamada;
    $('#numeros').innerHTML =
      '<li><strong>' + dois(times.length) + '</strong><span>Times filiados</span></li>' +
      '<li><strong>' + esc(liga.fundacao) + '</strong><span>Ano de fundação</span></li>' +
      '<li><strong>' + dois(liga.categorias) + '</strong><span>Categorias</span></li>' +
      '<li><strong>' + dois(liga.atletas) + '</strong><span>Atletas cadastrados</span></li>';
    preencher('#times', times.slice(0, 8), cartaoTime, 'Nenhum time filiado cadastrado ainda.');
    preencher('#diretoria', diretoria.slice(0, 3), cartaoDiretor, 'A diretoria ainda não foi cadastrada.');
    preencher('#noticias', noticias.sort(porData).slice(0, 3), function (n) { return cartaoNoticia(n, false); }, 'Nenhuma notícia publicada ainda.');
  }
  function paginaLiga(liga) {
    $('#apresentacao').innerHTML = paragrafos(liga.apresentacao);
    $('#dados').innerHTML =
      '<div><dt>Fundação</dt><dd>' + esc(liga.fundacao) + '</dd></div>' +
      '<div><dt>Cidade</dt><dd>' + esc(liga.cidade) + '</dd></div>' +
      '<div><dt>Categorias</dt><dd>' + dois(liga.categorias) + '</dd></div>' +
      '<div><dt>CNPJ</dt><dd>' + esc(liga.cnpj) + '</dd></div>';
  }
  function paginaTimes(times) {
    $('#total').textContent = times.length === 1 ? '1 time filiado à liga.' : times.length + ' times filiados à liga.';
    preencher('#times', times, cartaoTime, 'Nenhum time filiado cadastrado ainda.');
  }
  function paginaNoticias(noticias) {
    preencher('#noticias', noticias.sort(porData), function (n) { return cartaoNoticia(n, true); }, 'Nenhuma notícia publicada ainda.');
    var alvo = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    $('#noticias').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.copiar-link') : null;
      if (b) copiarLink(b);
    });
    if (alvo) {
      alvo.classList.add('destaque');
      var d = alvo.querySelector('details');
      if (d) d.setAttribute('open', '');
      alvo.scrollIntoView();
    }
  }
  function paginaContato(liga) {
    var c = [];
    if (liga.email) c.push(['E-mail', esc(liga.email), '<a class="btn btn-verde" href="mailto:' + esc(liga.email) + '">Enviar e-mail</a>']);
    if (liga.instagram) c.push(['Instagram', '@' + esc(liga.instagram), '<a class="btn btn-verde" href="https://www.instagram.com/' + esc(liga.instagram) + '">Abrir Instagram</a>']);
    if (liga.whatsapp) {
      var n = String(liga.whatsapp).replace(/\D/g, '');
      if (n.indexOf('55') !== 0) n = '55' + n;
      c.push(['WhatsApp', esc(liga.whatsapp), '<a class="btn btn-verde" href="https://wa.me/' + n + '">Chamar no WhatsApp</a>']);
    }
    $('#contatos').innerHTML = c.map(function (x) {
      return '<article class="contato-cartao"><h3>' + x[0] + '</h3><p>' + x[1] + '</p>' + x[2] + '</article>';
    }).join('');
    $('#institucional').innerHTML = esc(liga.nome) + ' - ' + esc(liga.cidade) + (liga.cnpj ? ' - CNPJ ' + esc(liga.cnpj) : '');
  }

  Promise.all([dados('liga'), dados('times'), dados('diretoria'), dados('noticias')]).then(function (r) {
    var liga = r[0] || {}, times = lista(r[1]), diretoria = lista(r[2]), noticias = lista(r[3]);
    montarTopo();
    montarRodape(liga);
    if (pagina === 'inicio') paginaInicio(liga, times, diretoria, noticias);
    if (pagina === 'a-liga') paginaLiga(liga);
    if (pagina === 'times') paginaTimes(times);
    if (pagina === 'diretoria') preencher('#diretoria', diretoria, cartaoDiretor, 'A diretoria ainda não foi cadastrada.');
    if (pagina === 'noticias') paginaNoticias(noticias);
    if (pagina === 'contato') paginaContato(liga);
  });
})();
