# 🚨 IR Simulator

**Simulateur de réponse à incident dans le navigateur.**
Vous êtes l'analyste SOC de garde. Une cyberattaque est en cours. Chaque décision a un impact : temps perdu, machines chiffrées, preuves détruites…

À la fin, vous recevez une **note sur 20** et un **rapport d'incident** détaillé.

## 🎮 Jouer

👉 **Démo en ligne :** https://vbenji23.github.io/ir-simulator/

Ou en local : clonez le dépôt et ouvrez `index.html` dans un navigateur (aucune installation nécessaire).

## ✨ Fonctionnalités

- **Scénario à embranchements** : vos choix changent la suite de l'histoire
- **Artefacts réalistes** : alertes EDR, journaux SIEM, EventID Windows 4624, journaux proxy et messagerie
- **État en temps réel** : horloge, pourcentage du parc chiffré, preuves collectées, score
- **Progression selon les phases du NIST SP 800-61** : Détection → Analyse → Confinement → Éradication → Récupération → Post-incident
- **Retour pédagogique** après chaque décision
- **Rapport final** : note /20, chronologie des décisions, leçons à retenir
- **Export** du rapport en JSON ou en PDF (impression)
- **Raccourcis clavier** : `A` `B` `C` `D` pour choisir, `Entrée` pour continuer

## 📖 Scénario disponible

| Scénario | Contexte | Niveau |
|---|---|---|
| Opération Minuit | Ransomware dans une PME de transport (phishing → vol d'identifiants → propagation SMB → chiffrement + exfiltration) | Débutant |

Notions abordées : isolement EDR, mouvement latéral (T1021), suppression des shadow copies (T1490), comptes de service à privilèges, beacon C2, persistance par tâche planifiée, sauvegardes immuables, RGPD (notification CNIL sous 72 h).

## 🛠️ Technique

- HTML / CSS / JavaScript pur, sans framework ni dépendance
- 100 % côté client, hébergeable sur GitHub Pages
- Affichage via `textContent` (pas d'`innerHTML` avec des données) pour éviter toute injection

```
ir-simulator/
├── index.html
├── css/style.css
└── js/
    ├── scenarios.js   ← contenu des scénarios (graphe de nœuds)
    └── engine.js      ← moteur du jeu + rapport
```

## ➕ Ajouter un scénario

Les scénarios sont décrits dans `js/scenarios.js`, sous forme de nœuds :

```js
monNoeud: {
  phase: "Confinement",
  title: "Titre de la situation",
  text: ["Paragraphe 1", "Paragraphe 2"],
  artifacts: [{ label: "Journal", content: "lignes de log..." }],
  question: "Que faites-vous ?",
  choices: [
    {
      label: "Texte du choix",
      next: "noeudSuivant",
      effects: { time: 10, score: 15, encrypted: 0, evidence: 1 },
      verdict: "good",            // good | mixed | bad
      feedback: "Explication pédagogique"
    }
  ]
}
```

## 🗺️ Feuille de route

- [x] v1 : moteur, scénario ransomware, rapport noté
- [ ] v2 : nouveaux scénarios (compromission de compte Microsoft 365, serveur web défacé, fuite via clé USB)
- [ ] v3 : mode chronométré, meilleur score enregistré, choix de la difficulté
- [ ] v4 : éditeur visuel de scénarios

## 📚 Références

- NIST SP 800-61 — *Computer Security Incident Handling Guide*
- ANSSI — guides sur les attaques par rançongiciels
- MITRE ATT&CK

---

Projet réalisé par **Benjamin Vincenti** — étudiant en cybersécurité à Guardia Cyber School.
Scénarios fictifs à but pédagogique.
