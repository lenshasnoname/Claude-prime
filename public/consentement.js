/* Panneau « Paramétrer vos choix »
   Aucun outil externe. Le choix est gardé dans le localStorage du visiteur.

   Pour brancher un service soumis à accord :
   - un script :  <script type="text/plain" data-consentement="statistiques" data-src="https://..."></script>
   - une vidéo :  <div class="video-consentement" data-consentement="videos" data-youtube="IDENTIFIANT" data-titre="Titre">
                    <a href="https://www.youtube.com/watch?v=IDENTIFIANT">Voir la vidéo sur YouTube</a>
                  </div>
   Rien de tout cela ne se charge tant que le visiteur n'a pas dit « oui » pour l'usage concerné. */
(function () {
  'use strict';

  var VERSION = '2026-12-03';
  var CLE = 'consentement';
  var DUREE_MOIS = 6;
  var PAGE_COOKIES = 'cookies.html';

  var USAGES = [
    {
      id: 'statistiques',
      nom: 'Statistiques',
      texte: "Mesure de la fréquentation du site. Aucun outil n'est installé pour l'instant."
    },
    {
      id: 'videos',
      nom: 'Vidéos',
      texte: 'Lecture des vidéos hébergées sur YouTube, qui dépose ses propres traceurs.'
    }
  ];

  /* ---------- Mémoire du choix ---------- */

  function lireChoix() {
    try {
      var brut = window.localStorage.getItem(CLE);
      if (!brut) return null;
      var enr = JSON.parse(brut);
      if (!enr || enr.version !== VERSION) return null;
      if (!enr.expire || new Date(enr.expire) <= new Date()) return null;
      if (!enr.choix || typeof enr.choix !== 'object') return null;
      return enr;
    } catch (e) {
      return null;
    }
  }

  function enregistrerChoix(choix) {
    var maintenant = new Date();
    var expire = new Date(maintenant.getTime());
    expire.setMonth(expire.getMonth() + DUREE_MOIS);
    var enr = {
      version: VERSION,
      date: maintenant.toISOString(),
      expire: expire.toISOString(),
      choix: choix
    };
    try {
      window.localStorage.setItem(CLE, JSON.stringify(enr));
    } catch (e) {
      /* Stockage indisponible (navigation privée stricte, etc.) :
         le choix vaut pour la page en cours seulement. */
    }
    return enr;
  }

  function choixVides() {
    var c = {};
    USAGES.forEach(function (u) { c[u.id] = false; });
    return c;
  }

  function choixPleins() {
    var c = {};
    USAGES.forEach(function (u) { c[u.id] = true; });
    return c;
  }

  /* ---------- Activation des services ---------- */

  var actifs = {};

  function activerScripts(usage) {
    var liste = document.querySelectorAll('script[type="text/plain"][data-consentement="' + usage + '"]');
    Array.prototype.forEach.call(liste, function (ancien) {
      var nouveau = document.createElement('script');
      Array.prototype.forEach.call(ancien.attributes, function (a) {
        if (a.name !== 'type' && a.name !== 'data-src' && a.name !== 'data-consentement') {
          nouveau.setAttribute(a.name, a.value);
        }
      });
      if (ancien.getAttribute('data-src')) {
        nouveau.src = ancien.getAttribute('data-src');
      } else {
        nouveau.text = ancien.text;
      }
      ancien.parentNode.replaceChild(nouveau, ancien);
    });
  }

  function chargerVideo(bloc) {
    if (bloc.getAttribute('data-chargee')) return;
    var id = bloc.getAttribute('data-youtube');
    if (!id) return;
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id);
    iframe.title = bloc.getAttribute('data-titre') || 'Vidéo';
    iframe.setAttribute('allow', 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('loading', 'lazy');
    bloc.innerHTML = '';
    bloc.appendChild(iframe);
    bloc.setAttribute('data-chargee', 'oui');
  }

  function preparerVideos() {
    var blocs = document.querySelectorAll('.video-consentement[data-youtube]');
    Array.prototype.forEach.call(blocs, function (bloc) {
      if (bloc.getAttribute('data-chargee') || bloc.querySelector('.video-consentement__bouton')) return;
      var titre = bloc.getAttribute('data-titre') || 'Vidéo';
      var lien = bloc.querySelector('a');

      var zone = document.createElement('div');
      zone.className = 'video-consentement__attente';

      var p = document.createElement('p');
      p.textContent = titre;
      p.className = 'video-consentement__titre';

      var bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'video-consentement__bouton';
      bouton.textContent = 'Afficher la vidéo';
      bouton.addEventListener('click', function () { chargerVideo(bloc); });

      var note = document.createElement('p');
      note.className = 'video-consentement__note';
      note.textContent = 'En cliquant, vous acceptez que YouTube dépose ses traceurs pour cette vidéo.';

      zone.appendChild(p);
      zone.appendChild(bouton);
      zone.appendChild(note);
      if (lien) {
        var pl = document.createElement('p');
        pl.className = 'video-consentement__note';
        pl.appendChild(lien);
        zone.appendChild(pl);
      }
      bloc.innerHTML = '';
      bloc.appendChild(zone);
    });
  }

  function appliquer(choix) {
    USAGES.forEach(function (u) {
      if (choix[u.id] && !actifs[u.id]) {
        actifs[u.id] = true;
        activerScripts(u.id);
        if (u.id === 'videos') {
          Array.prototype.forEach.call(document.querySelectorAll('.video-consentement[data-youtube]'), chargerVideo);
        }
      }
    });
  }

  /* ---------- Panneau ---------- */

  var panneau = null;
  var fond = null;
  var focusAvant = null;
  var etat = choixVides();

  function el(balise, classe, texte) {
    var e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte) e.textContent = texte;
    return e;
  }

  function bouton(texte, action) {
    var b = el('button', 'consentement__bouton', texte);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }

  function construire() {
    fond = el('div', 'consentement__fond');
    panneau = el('div', 'consentement');
    panneau.setAttribute('role', 'dialog');
    panneau.setAttribute('aria-modal', 'true');
    panneau.setAttribute('aria-labelledby', 'consentement-titre');
    panneau.setAttribute('aria-describedby', 'consentement-texte');
    panneau.hidden = true;
    fond.hidden = true;
    document.body.appendChild(fond);
    document.body.appendChild(panneau);
    panneau.addEventListener('keydown', clavier);
  }

  function ecranAccueil() {
    panneau.innerHTML = '';
    var h = el('h2', 'consentement__titre', 'Paramétrer vos choix');
    h.id = 'consentement-titre';
    h.tabIndex = -1;

    var p = el('p', 'consentement__texte');
    p.id = 'consentement-texte';
    p.appendChild(document.createTextNode('Certains services (statistiques, vidéos) ne se lancent que si vous les acceptez. '));
    var a = el('a', null, 'En savoir plus');
    a.href = PAGE_COOKIES;
    p.appendChild(a);

    var actions = el('div', 'consentement__actions');
    actions.appendChild(bouton('Tout refuser', toutRefuser));
    actions.appendChild(bouton('Personnaliser', function () { ecranPerso(); }));
    actions.appendChild(bouton('Tout accepter', toutAccepter));

    panneau.appendChild(h);
    panneau.appendChild(p);
    panneau.appendChild(actions);
    h.focus();
  }

  function ecranPerso() {
    panneau.innerHTML = '';
    var h = el('h2', 'consentement__titre', 'Personnaliser');
    h.id = 'consentement-titre';
    h.tabIndex = -1;

    var p = el('p', 'consentement__texte');
    p.id = 'consentement-texte';
    p.appendChild(document.createTextNode('Choisissez usage par usage. Vous pourrez changer d’avis à tout moment avec le lien en bas de page. '));
    var a = el('a', null, 'En savoir plus');
    a.href = PAGE_COOKIES;
    p.appendChild(a);

    var liste = el('ul', 'consentement__liste');
    USAGES.forEach(function (u) {
      var li = el('li', 'consentement__ligne');
      var txt = el('div', 'consentement__desc');
      var nom = el('span', 'consentement__nom', u.nom);
      nom.id = 'consentement-nom-' + u.id;
      var det = el('span', 'consentement__detail', u.texte);
      det.id = 'consentement-det-' + u.id;
      txt.appendChild(nom);
      txt.appendChild(det);

      var inter = el('button', 'consentement__inter');
      inter.type = 'button';
      inter.setAttribute('role', 'switch');
      inter.setAttribute('aria-labelledby', nom.id);
      inter.setAttribute('aria-describedby', det.id);
      var lib = el('span', 'consentement__etat');
      inter.appendChild(el('span', 'consentement__curseur'));
      inter.appendChild(lib);
      function maj() {
        inter.setAttribute('aria-checked', etat[u.id] ? 'true' : 'false');
        lib.textContent = etat[u.id] ? 'Oui' : 'Non';
      }
      inter.addEventListener('click', function () {
        etat[u.id] = !etat[u.id];
        maj();
      });
      maj();

      li.appendChild(txt);
      li.appendChild(inter);
      liste.appendChild(li);
    });

    var actions = el('div', 'consentement__actions');
    actions.appendChild(bouton('Enregistrer mes choix', function () { valider(etat); }));

    panneau.appendChild(h);
    panneau.appendChild(p);
    panneau.appendChild(liste);
    panneau.appendChild(actions);
    h.focus();
  }

  function ouvrir(ecran) {
    if (!panneau) construire();
    var enr = lireChoix();
    etat = enr ? copie(enr.choix) : choixVides();
    focusAvant = document.activeElement;
    panneau.hidden = false;
    fond.hidden = false;
    if (ecran === 'perso') ecranPerso(); else ecranAccueil();
  }

  function fermer() {
    if (!panneau) return;
    panneau.hidden = true;
    fond.hidden = true;
    if (focusAvant && typeof focusAvant.focus === 'function' && document.body.contains(focusAvant)) {
      focusAvant.focus();
    }
  }

  function copie(choix) {
    var c = choixVides();
    USAGES.forEach(function (u) { c[u.id] = choix[u.id] === true; });
    return c;
  }

  function valider(choix) {
    choix = copie(choix);
    var retrait = USAGES.some(function (u) { return actifs[u.id] && !choix[u.id]; });
    enregistrerChoix(choix);
    fermer();
    if (retrait) {
      /* Un service déjà lancé ne s'arrête pas proprement : on recharge la page. */
      window.location.reload();
      return;
    }
    appliquer(choix);
  }

  function toutRefuser() { valider(choixVides()); }
  function toutAccepter() { valider(choixPleins()); }

  function clavier(e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      toutRefuser();
      return;
    }
    if (e.key !== 'Tab') return;
    var cibles = panneau.querySelectorAll('a[href], button:not([disabled])');
    if (!cibles.length) return;
    var premier = cibles[0];
    var dernier = cibles[cibles.length - 1];
    if (e.shiftKey && (document.activeElement === premier || !panneau.contains(document.activeElement) || document.activeElement.id === 'consentement-titre')) {
      e.preventDefault();
      dernier.focus();
    } else if (!e.shiftKey && document.activeElement === dernier) {
      e.preventDefault();
      premier.focus();
    }
  }

  /* ---------- Démarrage ---------- */

  function demarrer() {
    preparerVideos();

    document.addEventListener('click', function (e) {
      var lien = e.target.closest ? e.target.closest('[data-consentement-ouvrir]') : null;
      if (!lien) return;
      e.preventDefault();
      ouvrir('perso');
    });

    var enr = lireChoix();
    if (enr) {
      appliquer(enr.choix);
    } else {
      ouvrir('accueil');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', demarrer);
  } else {
    demarrer();
  }
})();
