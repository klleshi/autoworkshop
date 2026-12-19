// Le statistiche del sito con Google Analytics 4: l'unico file che parla con Google.
//
// Da solo non fa niente: finché nessuno chiama statistiche.consenti() non parte nessuna richiesta
// verso Google e non si scrive nessun cookie. La chiama scelta-cookie.js, solo dopo «Accetta» e
// alle visite successive finché la scelta vale; se chi visita cambia idea chiama revoca().
// Quello che fa è scritto nell'informativa (privacy.html, sezioni 5, 6, 9, 11, 12 e 14): se cambia
// questo file, cambiano anche quei testi.
(function(){
  var ID = 'G-JQLVQRZKXP';
  // I clic che contiamo: per dominio quelli verso gli store, per pagina quelli verso i download.
  var STORE = {
    'apps.microsoft.com': 'clic_microsoft_store',
    'play.google.com': 'clic_google_play'
  };
  var DOWNLOAD = {
    'scarica-windows.html': 'download_windows_zip',
    'scarica-linux.html': 'download_linux_deb'
  };
  var accese = false;

  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }

  // Consent Mode v2: tutto negato, finché chi visita non dice di sì. Resta nella pagina: gtag.js,
  // che lo leggerebbe, non è ancora stato scaricato.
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
  // `finoA` è la scadenza della scelta: i cookie non durano un giorno di più.
  function consenti(finoA){
    if (accese) return;
    accese = true;
    gtag('consent', 'update', {analytics_storage: 'granted'});
    gtag('js', new Date());
    gtag('config', ID, {
      page_location: senzaTransazione(location.href),
      page_referrer: senzaTransazione(document.referrer),
      // Solo su questo sito: di suo gtag.js li metterebbe su tutto klleshi.com.
      cookie_domain: 'none',
      cookie_expires: Math.max(1, Math.floor((finoA - Date.now()) / 1000)),
      // Niente funzioni pubblicitarie, qualunque cosa dicano le impostazioni di Analytics.
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(script);
  }

  // Si guarda il link al momento del clic, perché la home cambia i suoi pulsanti secondo il
  // dispositivo. Il link si apre senza aspettare l'evento. Da spente non si mette da parte niente:
  // chi accetta dopo non manda i clic di prima.
  function clic(e){
    var link = e.target.closest('a[href]');
    if (!accese || !link) return;
    var nome = link.host === location.host ? DOWNLOAD[link.pathname.split('/').pop()] : STORE[link.hostname];
    if (nome) gtag('event', nome, {transport_type: 'beacon'});
  }
  document.addEventListener('click', clic);
  document.addEventListener('auxclick', function(e){ if (e.button === 1) clic(e); });

  // Chi visita ha detto di no, o la sua scelta è scaduta. Risponde true se Analytics era acceso in
  // questa pagina: allora chi chiama la ricarica, così gtag.js non c'è proprio più.
  // «ga-disable» da solo non basta: ferma gli eventi nuovi, ma quelli già in coda Firefox li manda
  // mentre la pagina si chiude (visto il 19/12/2026 con «scroll»). Per questo, fino alla ricarica,
  // la pagina si vieta ogni connessione fuori dal sito. I cookie li cancella scelta-cookie.js.
  function revoca(){
    if (accese){
      window['ga-disable-' + ID] = true;
      var divieto = document.createElement('meta');
      divieto.httpEquiv = 'Content-Security-Policy';
      divieto.content = "default-src 'self' 'unsafe-inline'";
      document.head.appendChild(divieto);
    }
    return accese;
  }

  window.statistiche = {consenti: consenti, revoca: revoca};
})();
