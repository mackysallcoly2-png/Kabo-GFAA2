package com.example.kabogfaa

val fichesDatabase = listOf(
    // ... (fiches existantes) ...

    // --- FICHE 18: MATHS 4ÈME - THÉORÈME DE PYTHAGORE ---
    FichePedagogique(
        enTete = EnTete(
            discipline = "Mathématiques",
            domaine = "Géométrie",
            classe = "4ème",
            duree = "55 minutes",
            effectif = "45 élèves",
            semaine = "N°17"
        ),
        elements = ElementsPedagogiques(
            competenceDeBase = "Utiliser les propriétés des figures géométriques pour résoudre des problèmes.",
            palierDeCompetence = "Appliquer le théorème de Pythagore et sa réciproque.",
            objectifApprentissage = "Découvrir et appliquer le théorème de Pythagore.",
            objectifSeance = "À la fin de la séance, l'élève sera capable de calculer la longueur d'un côté d'un triangle rectangle en utilisant le théorème de Pythagore.",
            prerequis = "Triangle rectangle, carré d'un nombre.",
            materiel = "Équerre, règle, tableau, figures de triangles rectangles.",
            documentation = "Manuel de Mathématiques 4ème."
        ),
        deroulement = listOf(
            PhaseDeroulement("Situation de découverte", "15 min", "**Enseignant** : Dessine un triangle rectangle avec les côtés de l'angle droit mesurant 3 cm et 4 cm. Il demande aux élèves de mesurer le troisième côté (l'hypoténuse). Il pose la question : \"Y a-t-il une relation entre les longueurs 3, 4 et 5 ?\". Il les invite à calculer 3², 4² et 5².\n**Élèves** : Mesurent l'hypoténuse (5 cm). Calculent les carrés (9, 16, 25) et constatent que 9 + 16 = 25."),
            PhaseDeroulement("Institutionnalisation", "15 min", "**Enseignant** : Énonce le théorème de Pythagore : \"Dans un triangle rectangle, le carré de la longueur de l'hypoténuse est égal à la somme des carrés des longueurs des deux autres côtés.\" (a² + b² = c²). Il montre comment l'utiliser pour trouver une longueur inconnue.\n**Trace écrite**: Leçon avec l'énoncé du théorème et un exemple.\n**Élèves** : Recopient la leçon."),
            PhaseDeroulement("Exercice d'application", "20 min", "**Enseignant** : Propose un exercice. \"Un triangle ABC est rectangle en A. AB = 6 cm, AC = 8 cm. Calculez la longueur de l'hypoténuse BC.\"\n**Élèves** : Appliquent le théorème pour trouver BC = 10 cm."),
            PhaseDeroulement("Correction", "5 min", "**Enseignant** : Corrige l'exercice au tableau.\n**Élèves** : Corrigent leurs erreurs.")
        ),
        sectionsFinales = SectionsFinales(
            remediation = "Revenir à la manipulation avec des carrés construits sur chaque côté d'un triangle rectangle pour visualiser l'égalité des aires.",
            prolongement = "Introduire la réciproque du théorème de Pythagore pour prouver qu'un triangle est rectangle.",
            bilan = "(Vérifier que la formule est bien appliquée et que l'hypoténuse est correctement identifiée.)"
        )
    ),

    // --- FICHE 19: FRANÇAIS 3ÈME - PROPOSITIONS SUBORDONNÉES COMPLÉTIVES ---
    FichePedagogique(
        enTete = EnTete(
            discipline = "Français",
            domaine = "Grammaire",
            classe = "3ème",
            duree = "50 minutes",
            effectif = "40 élèves",
            semaine = "N°18"
        ),
        elements = ElementsPedagogiques(
            competenceDeBase = "Analyser la phrase complexe.",
            palierDeCompetence = "Identifier les différentes natures de propositions subordonnées.",
            objectifApprentissage = "Identifier et analyser la proposition subordonnée complétive conjonctive.",
            objectifSeance = "À la fin de la séance, l'élève sera capable d'identifier la proposition subordonnée complétive introduite par 'que' et de donner sa fonction (COD du verbe principal).",
            prerequis = "La phrase complexe, le verbe, le COD.",
            materiel = "Tableau, corpus de phrases.",
            documentation = "Manuel de Français 3ème."
        ),
        deroulement = listOf(
            PhaseDeroulement("Observation", "15 min", "**Enseignant** : Écrit deux phrases au tableau : 1. \"Je pense **à mon voyage**.\" 2. \"Je pense **que je vais voyager**.\". Il demande : \"Quelle est la fonction de 'à mon voyage' dans la phrase 1 ?\" (COI). \"Par quoi ce groupe de mots est-il remplacé dans la phrase 2 ?\" (une proposition). \"Quel est le petit mot qui introduit cette proposition ?\" ('que').\n**Élèves** : Analysent les phrases et identifient la proposition subordonnée."),
            PhaseDeroulement("Analyse et structuration", "20 min", "**Enseignant** : Explique que cette proposition, introduite par 'que' et qui complète le verbe, est une **proposition subordonnée complétive**. Sa fonction est le plus souvent **COD du verbe de la principale**. Il donne d'autres exemples avec des verbes de pensée ou de déclaration (je crois que, j'affirme que, je souhaite que...).\n**Trace écrite**: Leçon sur la complétive avec sa nature et sa fonction.\n**Élèves** : Notent la leçon."),
            PhaseDeroulement("Exercice", "15 min", "**Enseignant** : Propose des phrases. Les élèves doivent souligner la proposition subordonnée complétive et donner sa fonction.\n**Élèves** : Font l'exercice sur leur cahier.")
        ),
        sectionsFinales = SectionsFinales(
            remediation = "Utiliser la manipulation : remplacer la proposition complétive par \"cela\" ou \"quelque chose\" pour prouver sa fonction de COD (Je pense cela).",
            prolongement = "Étudier les complétives introduites par 'à ce que' ou 'de ce que'.",
            bilan = "(Vérifier que la distinction avec la proposition relative (introduite aussi par 'que') est comprise.)"
        )
    ),

    // --- FICHE 20: ANGLAIS 5ÈME - GIVING DIRECTIONS ---
    FichePedagogique(
        enTete = EnTete(
            discipline = "Anglais",
            domaine = "Communication orale",
            classe = "5ème",
            duree = "50 minutes",
            effectif = "40 élèves",
            semaine = "N°19"
        ),
        elements = ElementsPedagogiques(
            competenceDeBase = "Interagir dans des situations de la vie quotidienne.",
            palierDeCompetence = "Demander et donner des informations pratiques (direction, etc.).",
            objectifApprentissage = "Savoir demander et indiquer un chemin simple.",
            objectifSeance = "À la fin de la séance, l'élève sera capable de jouer un court dialogue pour demander son chemin (Excuse me, where is the...?) et indiquer une direction simple en utilisant 'go straight on', 'turn left', 'turn right'.",
            prerequis = "Vocabulaire de base (school, market, hospital), salutations.",
            materiel = "Plan simple d'un quartier dessiné au tableau, flashcards (images des lieux).",
            documentation = "Programme d'Anglais 5ème."
        ),
        deroulement = listOf(
            PhaseDeroulement("Warm-up / Présentation", "15 min", "**Enseignant** : Dessine un plan simple au tableau avec des lieux (school, market, bank...). Il présente le vocabulaire : 'Go straight on', 'Turn left', 'Turn right' en mimant les gestes. Il modélise un dialogue simple : \"Excuse me, where is the market, please?\" - \"Go straight on and turn right.\"\n**Élèves** : Répètent le vocabulaire et le dialogue."),
            PhaseDeroulement("Pratique guidée", "15 min", "**Enseignant** : Pose des questions aux élèves en utilisant le plan. \"I am at the school. How can I go to the bank?\" Les élèves répondent en utilisant les expressions apprises.\n**Élèves** : En binômes, ils se posent des questions et répondent en s'aidant du plan."),
            PhaseDeroulement("Jeu de rôle (Production)", "20 min", "**Enseignant** : Demande à des binômes de venir jouer la scène sans regarder le tableau. L'un est un touriste perdu, l'autre un habitant qui l'aide.\n**Élèves** : Jouent le dialogue devant la classe.")
        ),
        sectionsFinales = SectionsFinales(
            remediation = "Se concentrer uniquement sur deux directions (gauche/droite) pour les élèves en difficulté. Le mime est essentiel.",
            prolongement = "Créer leur propre plan de quartier et préparer un dialogue à présenter.",
            bilan = "(Observer la fluidité de la communication et l'utilisation correcte du vocabulaire de direction.)"
        )
    )
)
