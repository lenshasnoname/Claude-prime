# Claude-prime

Site statique publié avec GitHub et Cloudflare. Les fichiers servis sont dans `public/`.

| Fichier                   | Rôle                                                  |
|---------------------------|-------------------------------------------------------|
| `public/outils.html`      | Inventaire des outils de vibe coding                  |
| `public/cookies.html`     | Liste des cookies et traceurs                         |
| `public/consentement.js`  | Panneau « Paramétrer vos choix »                      |
| `public/consentement.css` | Mise en forme du panneau                              |
| `wrangler.jsonc`          | Configuration Cloudflare                              |

## Traceurs

| Nom                         | Déposé par  | Usage        | Durée             | Accord requis |
|-----------------------------|-------------|--------------|-------------------|---------------|
| `consentement` (localStorage) | Ce site   | Retenir les choix du visiteur | 6 mois | Non |
| Outil de statistiques       | Aucun pour l'instant | statistiques | — | Oui |
| Vidéos YouTube              | Aucune pour l'instant | videos | Fixée par YouTube | Oui |

Polices : Arial ou Helvetica, déjà installées sur l'ordinateur du visiteur. Rien n'est téléchargé chez Google.

Toute ligne ajoutée ici doit aussi être ajoutée dans `public/cookies.html`. Si la liste change, mettre à jour `VERSION` dans `public/consentement.js` : les visiteurs seront de nouveau interrogés.

## Panneau de consentement

Le choix est enregistré dans le localStorage sous la clé `consentement` :

```json
{ "version": "2026-12-03", "date": "...", "expire": "...", "choix": { "statistiques": false, "videos": true } }
```

Le panneau revient si la version a changé ou si la date limite est passée.

### Ajouter un service soumis à accord

Un script (statistiques par exemple) se déclare en `text/plain`. Il n'est lancé qu'après un « oui » :

```html
<script type="text/plain" data-consentement="statistiques" data-src="https://exemple.com/script.js"></script>
```

Une vidéo YouTube :

```html
<div class="video-consentement" data-consentement="videos" data-youtube="IDENTIFIANT" data-titre="Titre de la vidéo">
  <a href="https://www.youtube.com/watch?v=IDENTIFIANT">Voir la vidéo sur YouTube</a>
</div>
```

Chaque page doit charger `consentement.css` et `consentement.js`, et avoir en bas de page le lien :

```html
<a href="cookies.html" class="lien-consentement" data-consentement-ouvrir>Paramétrer vos choix</a>
```

### À vérifier dans le navigateur

- Fenêtre privée, sans cliquer : F12 → Réseau, aucune adresse google ou youtube.
- « Tout refuser », puis recharger : le panneau ne revient pas, toujours rien de google ou youtube.
- « Personnaliser », vidéos seulement : la vidéo s'affiche, pas les statistiques.
- Lien en bas de page : le panneau se rouvre avec les choix actuels.
- Clavier seul (Tab, Entrée, Échap) : tout fonctionne.
