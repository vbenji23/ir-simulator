/*
 * Scénarios d'IR Simulator.
 *
 * Chaque scénario est un graphe de "nœuds". Chaque nœud propose des choix,
 * et chaque choix :
 *   - mène à un autre nœud (next)
 *   - modifie l'état (effects) : time (minutes), score, encrypted (% du parc), evidence (preuves)
 *   - a un verdict : "good" | "mixed" | "bad"
 *   - affiche un retour pédagogique (feedback)
 * Un nœud avec end: true termine la partie et affiche le rapport.
 */

const PHASES = ["Détection", "Analyse", "Confinement", "Éradication", "Récupération", "Post-incident"];

const SCENARIOS = [
  {
    id: "operation-minuit",
    title: "Opération Minuit",
    company: "Transports Martin — PME de 80 salariés",
    difficulty: "Débutant",
    duration: "10 min",
    pitch:
      "Il est 02h47. Vous êtes d'astreinte SOC quand une alerte critique tombe sur un poste de la comptabilité. " +
      "Un ransomware est peut-être en train de se propager. Chaque minute compte.",
    startTime: "02:47",
    startEncrypted: 3,
    maxScore: 140,
    start: "alerte",
    nodes: {
      alerte: {
        phase: "Détection",
        title: "Alerte critique sur PC-COMPTA-03",
        text: [
          "Votre téléphone d'astreinte sonne. L'EDR remonte une alerte critique : un exécutable inconnu vient de supprimer les copies de sauvegarde Windows (shadow copies) sur un poste de la comptabilité.",
          "C'est un comportement typique d'un ransomware juste avant le chiffrement."
        ],
        artifacts: [
          {
            label: "Alerte EDR",
            content:
`[EDR] 2026-11-28 02:47:13   Sévérité : CRITIQUE
Hôte        : PC-COMPTA-03 (10.0.20.43)
Utilisateur : TRANSMARTIN\\svc_backup
Processus   : C:\\Users\\Public\\upd.exe   (signature : aucune)
Commande    : vssadmin.exe delete shadows /all /quiet
Règle       : Suppression des copies de sauvegarde (T1490)`
          }
        ],
        question: "Quelle est votre première action ?",
        choices: [
          {
            label: "Isoler PC-COMPTA-03 du réseau via la console EDR (le poste reste allumé)",
            next: "isole",
            effects: { time: 4, score: 20, encrypted: 1, evidence: 1 },
            verdict: "good",
            feedback:
              "Excellent réflexe. L'isolement réseau coupe la propagation tout en gardant le poste allumé : la mémoire vive (processus, clés, connexions) reste disponible pour l'analyse."
          },
          {
            label: "Demander à quelqu'un d'aller éteindre le PC en le débranchant",
            next: "isole",
            effects: { time: 25, score: 5, encrypted: 4, evidence: 0 },
            verdict: "mixed",
            feedback:
              "Ça stoppe le chiffrement sur ce poste, mais vous perdez tout le contenu de la mémoire vive (preuves précieuses) et il a fallu 25 minutes pour envoyer quelqu'un. L'isolement via l'EDR est plus rapide et conserve les preuves."
          },
          {
            label: "Lancer un scan antivirus complet sur le poste",
            next: "isole",
            effects: { time: 45, score: -10, encrypted: 10, evidence: 0 },
            verdict: "bad",
            feedback:
              "Pendant 45 minutes de scan, le poste est resté connecté au réseau et le malware a continué à se propager. Face à un ransomware actif, on confine d'abord, on analyse ensuite."
          },
          {
            label: "Ce n'est peut-être rien : attendre 8h30 et prévenir le responsable informatique",
            next: "tard",
            effects: { time: 343, score: -25, encrypted: 42, evidence: 0 },
            verdict: "bad",
            feedback:
              "Une alerte critique de type « suppression des shadow copies » ne doit jamais attendre. Les ransomwares chiffrent souvent la nuit et le week-end, justement parce que personne ne réagit."
          }
        ]
      },

      tard: {
        phase: "Analyse",
        title: "08h30 — Le réveil est brutal",
        text: [
          "Les salariés arrivent et ne peuvent plus ouvrir leurs fichiers. Les fonds d'écran ont été remplacés par une note de rançon.",
          "Près de la moitié du parc est chiffré, dont le serveur de fichiers. Le directeur est dans votre bureau."
        ],
        artifacts: [
          {
            label: "LISEZ-MOI.txt (présent sur tous les postes chiffrés)",
            content:
`--- MIDNIGHT TEAM ---
Vos fichiers sont chiffrés (.mdnght).
Nous avons aussi copié vos données clients.
Payez 8 BTC sous 72h, sinon publication sur notre blog.
Contact : midnight[.]onion`
          }
        ],
        question: "Le directeur vous demande quoi faire. Vous répondez :",
        choices: [
          {
            label: "On isole tout de suite les machines touchées et on cherche comment l'attaquant circule",
            next: "compte",
            effects: { time: 30, score: 10, encrypted: 3, evidence: 1 },
            verdict: "good",
            feedback:
              "Bonne décision, même tardive : on confine d'abord, puis on identifie le moyen de propagation. Les dégâts sont déjà lourds, mais on limite la suite."
          },
          {
            label: "On paie la rançon, c'est le plus rapide pour reprendre l'activité",
            next: "rancon",
            effects: { time: 120, score: -40, encrypted: 0, evidence: 0 },
            verdict: "bad",
            feedback:
              "L'ANSSI recommande de ne pas payer : aucune garantie de récupérer les données, financement des criminels, et l'attaquant est toujours dans le réseau. En plus, vous n'avez rien fait pour stopper la propagation."
          }
        ]
      },

      isole: {
        phase: "Analyse",
        title: "Le poste est isolé… mais il n'est pas seul",
        text: [
          "PC-COMPTA-03 est coupé du réseau. En regardant le SIEM, vous voyez que ce poste a contacté d'autres machines juste avant l'alerte.",
          "Le même fichier upd.exe a été copié à distance sur plusieurs machines, dont le serveur de fichiers."
        ],
        artifacts: [
          {
            label: "SIEM — connexions sortantes de PC-COMPTA-03",
            content:
`02:31:02  PC-COMPTA-03 -> SRV-FICHIERS-01  445/tcp  SMB  écriture ADMIN$\\upd.exe
02:31:09  PC-COMPTA-03 -> SRV-FICHIERS-01  135/tcp  service créé : "UpdSvc"
02:33:40  PC-COMPTA-03 -> PC-RH-01         445/tcp  SMB  écriture ADMIN$\\upd.exe
02:34:12  PC-COMPTA-03 -> PC-DIRECTION-02  445/tcp  SMB  écriture ADMIN$\\upd.exe`
          }
        ],
        question: "Comment poursuivez-vous ?",
        choices: [
          {
            label: "Isoler les 3 machines contaminées et chercher quel compte a servi à se connecter",
            next: "compte",
            effects: { time: 12, score: 15, encrypted: 2, evidence: 1 },
            verdict: "good",
            feedback:
              "Parfait. Écrire dans ADMIN$ et créer un service à distance demande des droits administrateur : trouver le compte utilisé, c'est trouver la clé de l'attaquant."
          },
          {
            label: "Couper immédiatement tout le réseau de l'entreprise",
            next: "compte",
            effects: { time: 8, score: 5, encrypted: 0, evidence: 0 },
            verdict: "mixed",
            feedback:
              "Efficace contre la propagation, mais radical : toute l'entreprise est à l'arrêt, y compris les outils dont vous avez besoin pour enquêter. Un confinement ciblé est préférable quand on a la visibilité nécessaire."
          },
          {
            label: "Restaurer immédiatement SRV-FICHIERS-01 depuis la dernière sauvegarde",
            next: "reinfection",
            effects: { time: 60, score: -15, encrypted: 8, evidence: 0 },
            verdict: "bad",
            feedback:
              "Trop tôt ! Restaurer avant d'avoir chassé l'attaquant, c'est lui rendre un serveur propre à chiffrer à nouveau. On ne passe à la récupération qu'après le confinement et l'éradication."
          }
        ]
      },

      reinfection: {
        phase: "Récupération",
        title: "Rechiffré en 20 minutes",
        text: [
          "La restauration du serveur s'est bien passée… pendant 20 minutes. Puis les fichiers ont de nouveau été chiffrés.",
          "L'attaquant a toujours un accès valide au réseau. Vous avez perdu une heure et une sauvegarde."
        ],
        artifacts: [],
        question: "Que faites-vous ?",
        choices: [
          {
            label: "Revenir à l'enquête : identifier le compte utilisé par l'attaquant",
            next: "compte",
            effects: { time: 10, score: 5, encrypted: 2, evidence: 1 },
            verdict: "mixed",
            feedback:
              "C'est la bonne direction. Retenez l'ordre des phases : confinement → éradication → récupération. Sauter une étape coûte toujours plus cher."
          }
        ]
      },

      compte: {
        phase: "Confinement",
        title: "Un compte de service trop puissant",
        text: [
          "En analysant les journaux du contrôleur de domaine, vous trouvez le compte utilisé pour les connexions à distance.",
          "Il s'agit de svc_backup, un compte de service du logiciel de sauvegarde… membre du groupe « Admins du domaine »."
        ],
        artifacts: [
          {
            label: "Journal de sécurité Windows — EventID 4624",
            content:
`EventID   : 4624 (ouverture de session réussie)
Compte    : TRANSMARTIN\\svc_backup
Type      : 3 (réseau)
Source    : 10.0.20.43 (PC-COMPTA-03)
Cibles    : SRV-FICHIERS-01, PC-RH-01, PC-DIRECTION-02
Groupes   : Admins du domaine, Utilisateurs du domaine`
          }
        ],
        question: "Que faites-vous du compte svc_backup ?",
        choices: [
          {
            label: "Le désactiver et changer son mot de passe, puis vérifier les autres comptes à privilèges",
            next: "origine",
            effects: { time: 15, score: 20, encrypted: 0, evidence: 1 },
            verdict: "good",
            feedback:
              "Très bien. Désactiver (et non supprimer) garde l'historique du compte pour l'enquête. Vérifier les autres comptes admins est indispensable : l'attaquant a pu en voler plusieurs."
          },
          {
            label: "Supprimer complètement le compte de l'Active Directory",
            next: "origine",
            effects: { time: 10, score: 0, encrypted: 0, evidence: -1 },
            verdict: "mixed",
            feedback:
              "Ça bloque l'attaquant, mais vous perdez les traces liées au compte et vous cassez le logiciel de sauvegarde. Désactiver suffit et préserve les preuves."
          },
          {
            label: "Ne rien toucher : c'est un compte légitime, il sert aux sauvegardes",
            next: "origine",
            effects: { time: 20, score: -25, encrypted: 20, evidence: 0 },
            verdict: "bad",
            feedback:
              "Un compte légitime peut être volé. Les attaquants adorent les comptes de service : mots de passe rarement changés, privilèges élevés, peu surveillés. Pendant ce temps, la propagation a continué."
          }
        ]
      },

      origine: {
        phase: "Éradication",
        title: "Remonter à la source",
        text: [
          "La propagation est stoppée. Il faut maintenant comprendre comment l'attaquant est entré, pour fermer la porte.",
          "En croisant les journaux de messagerie et du proxy, deux éléments ressortent autour de PC-COMPTA-03, deux jours avant l'attaque."
        ],
        artifacts: [
          {
            label: "Journal de messagerie — 26/11",
            content:
`09:12  De    : compta@transports-rnartin.fr     <- "rn" au lieu de "m"
       À     : c.lefevre@transports-martin.fr
       Objet : Facture impayée n°2026-1184 — RELANCE
       PJ    : Facture_2026-1184.docm  (document avec macro)`
          },
          {
            label: "Journal du proxy — 26/11",
            content:
`09:14  PC-COMPTA-03  GET  hxxp://cdn-update[.]xyz/upd.exe   200  1.2 Mo
09:15  PC-COMPTA-03  POST hxxps://cdn-update[.]xyz/beacon   (toutes les 60 s)
...    (le POST se répète jusqu'au 28/11 02:47)`
          }
        ],
        question: "Quelle est votre priorité ?",
        choices: [
          {
            label: "Bloquer cdn-update[.]xyz sur le proxy et chercher tous les postes qui l'ont contacté",
            next: "eradication",
            effects: { time: 20, score: 20, encrypted: 0, evidence: 2 },
            verdict: "good",
            feedback:
              "Excellent. Le POST toutes les 60 secondes est un « beacon » : le malware qui appelle son serveur de commande (C2). Bloquer le C2 et rechercher qui d'autre l'a contacté révèle les autres machines infectées."
          },
          {
            label: "Analyser la pièce jointe .docm dans un bac à sable pour comprendre la chaîne d'infection",
            next: "eradication",
            effects: { time: 35, score: 15, encrypted: 0, evidence: 2 },
            verdict: "good",
            feedback:
              "Bonne démarche d'analyse : on obtient les indicateurs (IOC) de toute la chaîne. Pensez quand même à bloquer le C2 en priorité, c'est plus rapide et ça coupe l'attaquant."
          },
          {
            label: "Réinstaller PC-COMPTA-03 tout de suite pour repartir sur une base saine",
            next: "eradication",
            effects: { time: 40, score: -10, encrypted: 0, evidence: -2 },
            verdict: "bad",
            feedback:
              "Vous effacez la scène de crime. Sans analyse, impossible de savoir quels autres postes sont infectés ni comment l'attaquant opère. On réinstalle après avoir collecté les preuves."
          }
        ]
      },

      eradication: {
        phase: "Éradication",
        title: "La persistance de l'attaquant",
        text: [
          "L'analyse montre la chaîne complète : la macro télécharge upd.exe, qui vole les identifiants en mémoire (dont ceux de svc_backup), puis s'installe durablement.",
          "Une tâche planifiée relance le malware à chaque démarrage."
        ],
        artifacts: [
          {
            label: "Recherche d'indicateurs sur le parc",
            content:
`Tâche planifiée : "OneDriveSync"  ->  C:\\Users\\Public\\upd.exe
SHA-256         : 3b7e1f0c9a4d6e2b...c41a
Trouvée sur     : PC-COMPTA-03, PC-RH-01, PC-DIRECTION-02, PC-LOGISTIQUE-07`
          }
        ],
        question: "Comment éradiquez-vous la menace ?",
        choices: [
          {
            label: "Réinstaller entièrement les 4 postes touchés et chercher le hash sur tout le parc",
            next: "recuperation",
            effects: { time: 90, score: 25, encrypted: 0, evidence: 1 },
            verdict: "good",
            feedback:
              "C'est la bonne approche. Un poste compromis par un attaquant avec des droits admin ne peut plus être considéré comme fiable : on réinstalle. Vous avez aussi trouvé PC-LOGISTIQUE-07, absent des premiers journaux !"
          },
          {
            label: "Supprimer la tâche planifiée et le fichier upd.exe sur les postes",
            next: "recuperation",
            effects: { time: 30, score: -5, encrypted: 0, evidence: 0 },
            verdict: "mixed",
            feedback:
              "Risqué : l'attaquant a pu laisser d'autres portes dérobées que vous n'avez pas vues. Nettoyer à la main un poste compromis ne garantit jamais qu'il soit sain."
          }
        ]
      },

      recuperation: {
        phase: "Récupération",
        title: "Remettre l'entreprise en route",
        text: [
          "L'attaquant est chassé. Il faut maintenant restaurer les données du serveur de fichiers.",
          "Mauvaise surprise : le NAS de sauvegarde, connecté au domaine, a lui aussi été chiffré."
        ],
        artifacts: [
          {
            label: "État des sauvegardes",
            content:
`NAS-SAUVEGARDE (joint au domaine)     état : CHIFFRÉ (.mdnght)
Sauvegarde hors ligne (bande, J-2)    état : intacte — dernier test : 25/11
Sauvegarde cloud immuable (J-1)       état : intacte`
          }
        ],
        question: "Comment restaurez-vous ?",
        choices: [
          {
            label: "Restaurer depuis la sauvegarde immuable J-1 sur des serveurs réinstallés, après vérification",
            next: "communication",
            effects: { time: 240, score: 20, encrypted: 0, evidence: 0 },
            verdict: "good",
            feedback:
              "Parfait. Les sauvegardes hors ligne ou immuables sont justement là pour ça : un attaquant admin du domaine ne peut pas les toucher. Vérifier qu'elles ne contiennent pas le malware avant de restaurer est essentiel."
          },
          {
            label: "Payer la rançon pour récupérer les données plus vite",
            next: "rancon",
            effects: { time: 180, score: -40, encrypted: 0, evidence: 0 },
            verdict: "bad",
            feedback:
              "Vous aviez des sauvegardes saines ! Payer était inutile, en plus d'être déconseillé par l'ANSSI : aucune garantie, financement du crime organisé, et vous devenez une cible connue pour payer."
          }
        ]
      },

      rancon: {
        phase: "Récupération",
        title: "Le déchiffreur… à moitié",
        text: [
          "Après le paiement, les attaquants envoient un outil de déchiffrement. Il est lent et plante sur les gros fichiers : environ 60 % des données sont récupérées.",
          "Et rien ne garantit qu'ils supprimeront les données volées."
        ],
        artifacts: [],
        question: "Il reste une dernière étape.",
        choices: [
          {
            label: "Passer à la gestion des obligations légales et de la communication",
            next: "communication",
            effects: { time: 60, score: 0, encrypted: 0, evidence: 0 },
            verdict: "mixed",
            feedback:
              "Retenez : payer ne règle ni la faille d'origine, ni la fuite de données. Les sauvegardes hors ligne et testées sont la vraie protection contre les ransomwares."
          }
        ]
      },

      communication: {
        phase: "Post-incident",
        title: "Des données clients ont fui",
        text: [
          "Les journaux du proxy montrent 2,3 Go envoyés vers cdn-update[.]xyz depuis le serveur de fichiers, qui contient la base clients (noms, adresses, IBAN).",
          "Le directeur hésite : « Si ça se sait, on perd nos clients. »"
        ],
        artifacts: [
          {
            label: "Journal du proxy — exfiltration",
            content:
`28/11 01:52  SRV-FICHIERS-01  POST hxxps://cdn-update[.]xyz/up   2.3 Go
Fichiers concernés : \\\\SRV-FICHIERS-01\\Clients\\base_clients_2026.xlsx, ...`
          }
        ],
        question: "Que recommandez-vous ?",
        choices: [
          {
            label: "Notifier la CNIL sous 72 h, porter plainte et prévenir les clients concernés",
            next: "fin",
            effects: { time: 60, score: 20, encrypted: 0, evidence: 0 },
            verdict: "good",
            feedback:
              "C'est une obligation : le RGPD impose de notifier la CNIL dans les 72 heures en cas de violation de données personnelles à risque. La plainte et l'information des clients (qui peuvent être visés par du phishing) sont aussi indispensables."
          },
          {
            label: "Ne rien dire pour protéger l'image de l'entreprise",
            next: "fin",
            effects: { time: 0, score: -30, encrypted: 0, evidence: 0 },
            verdict: "bad",
            feedback:
              "C'est illégal : l'absence de notification d'une violation de données personnelles peut être sanctionnée par la CNIL. Et si les attaquants publient les données, la perte de confiance sera bien pire."
          }
        ]
      },

      fin: {
        end: true,
        phase: "Post-incident",
        title: "Incident clôturé",
        lessons: [
          "Une alerte critique se traite immédiatement, même la nuit.",
          "Confiner en gardant les preuves : isoler plutôt qu'éteindre.",
          "Respecter l'ordre : confinement → éradication → récupération.",
          "Les comptes de service ne doivent pas être admins du domaine (principe du moindre privilège).",
          "Des sauvegardes hors ligne ou immuables, testées régulièrement.",
          "Sensibiliser les utilisateurs aux pièces jointes avec macro et aux domaines sosies.",
          "Violation de données personnelles = notification CNIL sous 72 h."
        ]
      }
    }
  }
];
