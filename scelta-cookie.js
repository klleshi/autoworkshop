// Il banner dei cookie e la scelta di chi visita. Un file solo, senza librerie né risorse esterne.
//
// Le regole, dalle linee guida del Garante del 10/6/2021 (docweb 9677876):
// - prima della scelta niente: non si accende nessun servizio e non si scrive nessun cookie;
// - «Rifiuta», la X ed Esc valgono tutti come un no, anche riaprendo il banner dopo un sì; scorrere
//   o cambiare pagina non è una scelta, e il banner resta;
// - «Rifiuta», «Accetta» e la X hanno la stessa evidenza: lo stile è uno solo, .comando;
// - la scelta vale 6 mesi, poi si chiede di nuovo; si cambia quando si vuole dal link
//   «Rivedi le tue scelte sui cookie» in fondo alle pagine (data-scelta-cookie).
//
// Dove si carica statistiche.js il banner si apre da solo. In paga.html e grazie.html no, per non
// coprire il pagamento: lì non c'è niente da accendere, e il banner si apre solo dal link.
(function(){
  // ---------- le categorie ----------
  //
  // Per aggiungerne una (i cookie pubblicitari, quando ci sarà Google Ads):
  // 1. una voce qui sotto. `servizio` dà un oggetto con consenti(finoA) e revoca(), come
  //    statistiche.js; revoca() risponde true se la pagina va ricaricata per spegnerlo davvero.
  //    `cookie` riconosce i nomi dei suoi cookie, da cancellare quando la risposta non è sì;
  // 2. TITOLO e TESTO aggiornati, e VERSIONE più alta: il banner torna a chiedere a tutti;
  // 3. l'informativa, nello stesso commit.
  // Con due o più categorie il banner mostra da solo l'elenco con le caselle, tutte vuote, e il
  // pulsante «Salva la scelta».
  var CATEGORIE = [
    {
      id: 'statistiche',
      nome: 'Misurazione',
      testo: 'Google Analytics: quante persone visitano il sito, quali pagine leggono e se scaricano l\'app.',
      cookie: /^_ga(_|$)/,
      servizio: function(){ return window.statistiche; }
    }
  ];

  var TITOLO = 'Possiamo contare la tua visita?';
  var TESTO = 'Usiamo Google Analytics solo per sapere quante persone visitano il sito, quali pagine ' +
    'leggono e se scaricano l\'app. Niente pubblicità. Se preferisci di no, il sito funziona allo ' +
    'stesso modo.';

  // ---------- la scelta ----------

  var CHIAVE = 'scelta-cookie';
  var VERSIONE = 1;
  var MESI = 6;

  var scelta = leggi();

  // {quando, scade, categorie}, o null: nessuna scelta, scaduta, di un'altra versione, senza la
  // risposta a una categoria, o illeggibile. Nel dubbio è null, cioè niente consenso.
  function leggi(){
    try {
      var s = JSON.parse(localStorage.getItem(CHIAVE));
      if (!s || s.versione !== VERSIONE) return null;
      var risposte = CATEGORIE.every(function(c){ return typeof s.categorie[c.id] === 'boolean'; });
      var letta = conScadenza(new Date(s.quando), s.categorie);
      // Una data nel futuro viene da un orologio sbagliato: il consenso non deve durare di più.
      var valida = letta.quando <= Date.now() + 864e5 && letta.scade > Date.now();
      return risposte && valida ? letta : null;
    } catch (e) {
      return null;
    }
  }

  function conScadenza(quando, categorie){
    var scade = new Date(quando);
    scade.setMonth(scade.getMonth() + MESI);
    return {quando: quando, scade: scade, categorie: categorie};
  }

  function salva(categorie){
    scelta = conScadenza(new Date(), categorie);
    try {
      localStorage.setItem(CHIAVE, JSON.stringify({
        versione: VERSIONE,
        quando: scelta.quando.toISOString(),
        categorie: categorie
      }));
    } catch (e) {
      // Memoria del browser bloccata: la scelta vale per questa pagina, alla prossima si richiede.
    }
    applica();
  }

  // Accende quello che è consentito, spegne il resto e ne cancella i cookie. I cookie si cancellano
  // anche in paga.html e grazie.html, dove il servizio non c'è ma il link per rifiutare sì.
  function applica(){
    var ricarica = false;
    CATEGORIE.forEach(function(c){
      var servizio = c.servizio();
      if (scelta && scelta.categorie[c.id]){
        if (servizio) servizio.consenti(scelta.scade);
        return;
      }
      if (servizio && servizio.revoca()) ricarica = true;
      cancellaCookie(c.cookie);
    });
    if (ricarica) location.reload();
  }

  // Quelli di questo sito e quelli di tutto klleshi.com, dove li metteva il vecchio sito fino al
  // 22/11/2026.
  function cancellaCookie(nomi){
    var sopra = location.hostname.split('.').slice(-2).join('.');
    document.cookie.split(';').forEach(function(c){
      var nome = c.split('=')[0].trim();
      if (!nomi.test(nome)) return;
      var scaduto = nome + '=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = scaduto;
      document.cookie = scaduto + '; domain=' + sopra;
    });
  }

  // La scelta può cambiare in un'altra scheda, o prima di tornare qui con il tasto Indietro.
  function rileggi(){
    scelta = leggi();
    applica();
    if (scelta) chiudi();
    else if (daChiedere()) apri(null);
  }

  // Si chiede solo dove c'è qualcosa da accendere.
  function daChiedere(){
    return !scelta && CATEGORIE.some(function(c){ return !!c.servizio(); });
  }

  // ---------- il banner ----------

  // Da computer un riquadro in basso a destra; fino a 900 px, o su uno schermo molto basso, una
  // striscia in fondo. La larghezza non è a caso: da 1200 px in su il riquadro non arriva mai ai
  // tre pulsanti in cima alla home, e nei Prezzi lascia libera la scritta di «Scarica l'app».
  var STILE =
    '#scelta-cookie{ position:fixed; z-index:1000; right:var(--frame-margin); bottom:var(--frame-margin);' +
    ' width:330px; border:1px solid var(--line); background:var(--panel); color:var(--ink);' +
    ' box-shadow:0 0 40px rgba(0,0,0,.5); font-family:"IBM Plex Sans",system-ui,sans-serif;' +
    ' font-size:14px; line-height:1.5; }' +
    '#scelta-cookie .dentro{ display:grid; grid-template-columns:minmax(0,1fr) auto; gap:10px 12px;' +
    ' align-items:center; padding:14px 16px 16px; overflow:auto;' +
    ' max-height:calc(100vh - 2*var(--frame-margin) - 2px); }' +
    '#scelta-cookie h2{ font-family:"Big Shoulders Display","IBM Plex Sans",sans-serif; font-weight:700;' +
    ' grid-row:1; font-size:1.35rem; line-height:1.1; margin:0; padding:0; border:0; }' +
    '#scelta-cookie h2:focus{ outline:none; }' +
    '#scelta-cookie .righe, #scelta-cookie .comandi{ grid-column:1 / -1; }' +
    '#scelta-cookie p{ display:inline; margin:0; color:var(--ink-dim); font-size:inherit; }' +
    '#scelta-cookie .attuale{ display:block; margin-top:6px; color:var(--ink); }' +
    '#scelta-cookie a{ color:var(--ink); text-decoration:underline; text-underline-offset:3px; }' +
    '#scelta-cookie a:hover, #scelta-cookie a:focus-visible{ color:var(--accent); }' +
    '#scelta-cookie .comandi{ display:grid; grid-template-columns:repeat(auto-fit,minmax(118px,1fr)); gap:10px; }' +
    '#scelta-cookie .comando{ min-height:44px; padding:8px 12px; margin:0;' +
    ' border:1px solid var(--line); border-radius:0; background:transparent; color:var(--ink);' +
    ' font:600 14px/1.3 "IBM Plex Sans",system-ui,sans-serif; cursor:pointer;' +
    ' transition:border-color .15s ease, color .15s ease; }' +
    '#scelta-cookie .comando:hover, #scelta-cookie .comando:focus-visible{ border-color:var(--accent); color:var(--accent); }' +
    '#scelta-cookie .chiudi{ grid-column:-2; grid-row:1; width:44px; padding:0; font-size:26px; line-height:1; }' +
    '#scelta-cookie ul{ list-style:none; margin:8px 0; padding:0; }' +
    '#scelta-cookie li{ margin:0 0 6px; padding:0; color:var(--ink-dim); font-size:inherit; }' +
    '#scelta-cookie label{ display:flex; gap:10px; align-items:flex-start; cursor:pointer; }' +
    '#scelta-cookie input{ flex:none; width:18px; height:18px; margin:2px 0 0; accent-color:var(--accent); }' +
    '#scelta-cookie strong{ color:var(--ink); font-weight:600; }' +
    '@media (min-width:1400px){ #scelta-cookie{ width:380px; } }' +
    '@media (max-width:900px), (max-height:480px){' +
    ' #scelta-cookie{ left:0; right:0; bottom:0; width:auto; border-width:1px 0 0; font-size:13.5px; line-height:1.45; }' +
    ' #scelta-cookie .tick{ display:none; }' +
    ' #scelta-cookie .dentro{ gap:6px 12px; padding:10px 14px 14px; max-height:100vh; } }' +
    '@media (min-width:601px) and (max-width:900px), (min-width:601px) and (max-height:480px){' +
    ' #scelta-cookie .dentro{ grid-template-columns:minmax(0,1fr) 250px 44px; gap:4px 20px; padding:12px 24px 16px; }' +
    ' #scelta-cookie h2{ grid-column:1 / 3; }' +
    ' #scelta-cookie .righe{ grid-column:1; grid-row:2; }' +
    ' #scelta-cookie .comandi{ grid-column:2 / -1; grid-row:2; } }' +
    '@media print{ #scelta-cookie{ display:none; } }';

  var banner = null;
  var tornaA = null;

  function elemento(tag, classe, testo){
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (testo) e.textContent = testo;
    return e;
  }

  function comando(testo, azione){
    var b = elemento('button', 'comando', testo);
    b.type = 'button';
    b.addEventListener('click', azione);
    return b;
  }

  function tutte(risposta){
    var categorie = {};
    CATEGORIE.forEach(function(c){ categorie[c.id] = risposta; });
    return categorie;
  }

  function scegli(categorie){
    chiudi();
    salva(categorie);
  }
  function rifiuta(){ scegli(tutte(false)); }
  function accetta(){ scegli(tutte(true)); }

  // «hai accettato il 19 dicembre 2026», solo quando il banner si riapre dal link.
  function sceltaAttuale(){
    var giorno = scelta.quando.toLocaleDateString('it-IT', {day: 'numeric', month: 'long', year: 'numeric'});
    var si = CATEGORIE.filter(function(c){ return scelta.categorie[c.id]; });
    var cosa = si.length === 0 ? 'hai rifiutato' : 'hai accettato';
    if (si.length && si.length < CATEGORIE.length){
      cosa += ' solo «' + si.map(function(c){ return c.nome; }).join('», «') + '»';
    }
    return 'La tua scelta attuale: ' + cosa + ' il ' + giorno + '.';
  }

  // Le caselle, solo con due o più categorie: vuote, o com'erano se il banner si riapre.
  function elencoCategorie(){
    var elenco = elemento('ul');
    CATEGORIE.forEach(function(c){
      var casella = elemento('input');
      casella.type = 'checkbox';
      casella.value = c.id;
      casella.checked = !!(scelta && scelta.categorie[c.id]);
      var descrizione = elemento('span');
      descrizione.append(elemento('strong', '', c.nome + '. '), c.testo);
      var etichetta = elemento('label');
      etichetta.append(casella, descrizione);
      var voce = elemento('li');
      voce.append(etichetta);
      elenco.append(voce);
    });
    return elenco;
  }

  // `link` è quello in fondo alla pagina, se il banner si apre da lì; null se si apre da solo.
  function apri(link){
    if (!banner) disegna(!!link);
    if (link){
      tornaA = link;
      banner.querySelector('h2').focus();
    }
  }

  function disegna(dalLink){
    if (!document.getElementById('scelta-cookie-stile')){
      var stile = elemento('style', '', STILE);
      stile.id = 'scelta-cookie-stile';
      document.head.append(stile);
    }

    var titolo = elemento('h2', '', TITOLO);
    titolo.id = 'scelta-cookie-titolo';
    titolo.tabIndex = -1;

    var righe = elemento('div', 'righe');
    righe.id = 'scelta-cookie-testo';
    righe.append(elemento('p', '', TESTO));
    var elenco = CATEGORIE.length > 1 ? elencoCategorie() : null;
    if (elenco) righe.append(elenco);
    var informativa = elemento('a', '', 'Informativa sui cookie');
    informativa.href = 'privacy.html#cookie';
    var dettagli = elemento('p');
    dettagli.append(informativa);
    righe.append(' ', dettagli);
    if (dalLink && scelta) righe.append(elemento('p', 'attuale', sceltaAttuale()));

    var comandi = elemento('div', 'comandi');
    comandi.append(comando('Rifiuta', rifiuta));
    if (elenco){
      comandi.append(comando('Salva la scelta', function(){
        var categorie = tutte(false);
        elenco.querySelectorAll('input').forEach(function(c){ categorie[c.value] = c.checked; });
        scegli(categorie);
      }));
    }
    comandi.append(comando('Accetta', accetta));

    var x = comando('×', rifiuta);
    x.classList.add('chiudi');
    x.setAttribute('aria-label', 'Chiudi e rifiuta');
    x.title = 'Chiudi e rifiuta';

    var dentro = elemento('div', 'dentro');
    dentro.append(titolo, righe, comandi, x);

    banner = elemento('div');
    banner.id = 'scelta-cookie';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', titolo.id);
    banner.setAttribute('aria-describedby', righe.id);
    ['tl', 'tr', 'bl', 'br'].forEach(function(angolo){ banner.append(elemento('span', 'tick ' + angolo)); });
    banner.append(dentro);

    // Primo nella pagina, così la tastiera e i lettori di schermo lo trovano subito.
    document.body.prepend(banner);
    lasciaSpazio();
    window.addEventListener('resize', lasciaSpazio);
    if (document.fonts) document.fonts.ready.then(lasciaSpazio);
  }

  // Il fondo della pagina, con il link, si raggiunge anche con il banner aperto; e chi va avanti
  // con la tastiera non finisce su un link nascosto dal banner.
  function lasciaSpazio(){
    var alto = banner ? banner.offsetHeight + 'px' : '';
    document.body.style.paddingBottom = alto;
    document.documentElement.style.scrollPaddingBottom = alto;
  }

  function chiudi(){
    if (!banner) return;
    window.removeEventListener('resize', lasciaSpazio);
    banner.remove();
    banner = null;
    lasciaSpazio();
    if (tornaA) tornaA.focus();
    tornaA = null;
  }

  document.addEventListener('click', function(e){
    var link = e.target.closest('[data-scelta-cookie]');
    if (!link) return;
    e.preventDefault();
    apri(link);
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && banner) rifiuta();
  });
  window.addEventListener('storage', function(e){
    if (e.key === CHIAVE || e.key === null) rileggi();
  });
  window.addEventListener('pageshow', function(e){
    if (e.persisted) rileggi();
  });

  applica();
  if (daChiedere()) apri(null);
})();
