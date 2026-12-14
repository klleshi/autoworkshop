// Le statistiche del sito con Google Analytics 4: un file solo per tutte le pagine.
//
// SPENTE. Finché nessuno chiama statistiche.consenti() non parte nessuna richiesta verso Google
// e non si scrive nessun cookie. La chiamerà il banner dei cookie, quando ci sarà: dopo
// «Accetta», e alle visite successive se la scelta salvata è sì.
// Prima di accenderle va aggiornata l'informativa (privacy.html, sezioni 5, 6, 9, 12 e 14), che
// oggi dice che il sito non usa cookie e non carica niente da altri siti.
(function(){
  var ID = 'G-JQLVQRZKXP';
  var NEGOZI = {
    'apps.microsoft.com': 'clic_microsoft_store',
    'play.google.com': 'clic_google_play'
  };
  var accese = false;

  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }

  // Consent Mode v2: tutto negato, finché chi visita non dice di sì.
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied'
  });

  // Il numero della transazione di Paddle (paga.html?_ptxn=…) non va a Google.
  function senzaTransazione(indirizzo){
    if (!indirizzo) return indirizzo;
    var url = new URL(indirizzo);
    url.searchParams.delete('_ptxn');
    return url.href;
  }

  // Chi visita ha detto di sì: solo ora si scarica gtag.js, e si concedono solo le statistiche.
  function consenti(){
    if (accese) return;
    accese = true;
    gtag('consent', 'update', {analytics_storage: 'granted'});
    gtag('js', new Date());
    gtag('config', ID, {
      page_location: senzaTransazione(location.href),
      page_referrer: senzaTransazione(document.referrer)
    });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(script);
  }

  // Manda un evento, poi chiama `poi`. Da spente non conta niente e chiama `poi` subito.
  // Se Google non risponde `poi` non arriva: chi lo passa mette anche un tempo massimo.
  function evento(nome, poi){
    if (!accese){
      if (poi) poi();
      return;
    }
    var dati = {transport_type: 'beacon'};
    if (poi) dati.event_callback = poi;
    gtag('event', nome, dati);
  }

  // I link agli store, in qualsiasi pagina. Il dominio si guarda al momento del clic, perché la
  // home cambia i suoi pulsanti secondo il dispositivo. La navigazione non aspetta l'evento.
  function clic(e){
    var link = e.target.closest('a[href]');
    var nome = link && NEGOZI[link.hostname];
    if (nome) evento(nome);
  }
  document.addEventListener('click', clic);
  document.addEventListener('auxclick', function(e){ if (e.button === 1) clic(e); });

  window.statistiche = {consenti: consenti, evento: evento};
})();
