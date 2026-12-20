package com.example.kabogfaa

import org.json.JSONArray
import org.json.JSONObject

/**
 * Lecture/écriture des fiches au format JSON partagé avec l'application web
 * (web/src/data/fiches.json, copié dans app/src/main/assets/fiches.json).
 */
object FicheJson {

    private fun JSONObject.texte(cle: String, defaut: String = ""): String =
        if (has(cle) && !isNull(cle)) optString(cle, defaut).trim() else defaut

    private fun JSONObject.texteOuNull(cle: String): String? =
        texte(cle).takeIf { it.isNotEmpty() }

    fun lireFiche(o: JSONObject): FichePedagogique {
        val e = o.optJSONObject("enTete") ?: JSONObject()
        val el = o.optJSONObject("elements") ?: JSONObject()
        val sf = o.optJSONObject("sectionsFinales") ?: JSONObject()
        val phases = o.optJSONArray("deroulement") ?: JSONArray()
        return FichePedagogique(
            enTete = EnTete(
                discipline = e.texte("discipline"),
                domaine = e.texte("domaine"),
                sousDomaine = e.texteOuNull("sousDomaine"),
                activite = e.texteOuNull("activite"),
                classe = e.texte("classe"),
                duree = e.texte("duree"),
                effectif = e.texte("effectif"),
                semaine = e.texte("semaine"),
                langue = e.texte("langue", "fr").ifEmpty { "fr" }
            ),
            elements = ElementsPedagogiques(
                competenceDeBase = el.texte("competenceDeBase"),
                palierDeCompetence = el.texte("palierDeCompetence"),
                objectifApprentissage = el.texte("objectifApprentissage"),
                objectifSeance = el.texte("objectifSeance"),
                contenus = el.texteOuNull("contenus"),
                prerequis = el.texte("prerequis"),
                materiel = el.texte("materiel"),
                documentation = el.texte("documentation")
            ),
            deroulement = (0 until phases.length()).mapNotNull { i ->
                phases.optJSONObject(i)?.let {
                    PhaseDeroulement(it.texte("nom"), it.texte("duree"), it.texte("description"))
                }
            },
            sectionsFinales = SectionsFinales(
                remediation = sf.texte("remediation"),
                prolongement = sf.texte("prolongement"),
                bilan = sf.texte("bilan")
            ),
            situationDepart = o.texteOuNull("situationDepart"),
            synthese = o.texteOuNull("synthese"),
            exercices = (o.optJSONArray("exercices") ?: JSONArray()).let { t ->
                (0 until t.length()).mapNotNull { i ->
                    t.optJSONObject(i)?.let { Exercice(it.texte("enonce"), it.texte("corrige")) }
                }.filter { it.enonce.isNotEmpty() }
            },
            vocabulaire = (o.optJSONArray("vocabulaire") ?: JSONArray()).let { t ->
                (0 until t.length()).map { t.optString(it, "").trim() }.filter { it.isNotEmpty() }
            },
            id = o.texteOuNull("id"),
            source = o.texte("source", "base").ifEmpty { "base" },
            generePar = o.texteOuNull("generePar"),
            creeLe = o.texteOuNull("creeLe")
        )
    }

    /** Lit une liste de fiches ; les entrées illisibles ou incomplètes sont ignorées. */
    fun lireListe(json: String): List<FichePedagogique> {
        val tableau = try { JSONArray(json) } catch (e: Exception) { return emptyList() }
        return lireTableau(tableau)
    }

    /** Lit le référentiel CEB : { "version": "…", "fiches": [ … ] }. */
    fun lireReferentiel(json: String): List<FichePedagogique> {
        val o = try { JSONObject(json) } catch (e: Exception) { return emptyList() }
        return lireTableau(o.optJSONArray("fiches") ?: JSONArray())
    }

    private fun lireTableau(tableau: JSONArray): List<FichePedagogique> {
        return (0 until tableau.length()).mapNotNull { i ->
            tableau.optJSONObject(i)?.let { runCatching { lireFiche(it) }.getOrNull() }
        }.filter { it.enTete.discipline.isNotEmpty() && it.elements.objectifApprentissage.isNotEmpty() }
    }

    fun ecrireFiche(f: FichePedagogique): JSONObject = JSONObject().apply {
        f.id?.let { put("id", it) }
        put("source", f.source)
        f.generePar?.let { put("generePar", it) }
        f.creeLe?.let { put("creeLe", it) }
        put("enTete", JSONObject().apply {
            put("discipline", f.enTete.discipline)
            put("domaine", f.enTete.domaine)
            f.enTete.sousDomaine?.let { put("sousDomaine", it) }
            f.enTete.activite?.let { put("activite", it) }
            put("classe", f.enTete.classe)
            put("duree", f.enTete.duree)
            put("effectif", f.enTete.effectif)
            put("semaine", f.enTete.semaine)
            put("langue", f.enTete.langue)
        })
        put("elements", JSONObject().apply {
            put("competenceDeBase", f.elements.competenceDeBase)
            put("palierDeCompetence", f.elements.palierDeCompetence)
            put("objectifApprentissage", f.elements.objectifApprentissage)
            put("objectifSeance", f.elements.objectifSeance)
            f.elements.contenus?.let { put("contenus", it) }
            put("prerequis", f.elements.prerequis)
            put("materiel", f.elements.materiel)
            put("documentation", f.elements.documentation)
        })
        put("deroulement", JSONArray().apply {
            f.deroulement.forEach { p ->
                put(JSONObject().put("nom", p.nom).put("duree", p.duree).put("description", p.description))
            }
        })
        f.situationDepart?.let { put("situationDepart", it) }
        f.synthese?.let { put("synthese", it) }
        if (f.exercices.isNotEmpty()) put("exercices", JSONArray().apply {
            f.exercices.forEach { put(JSONObject().put("enonce", it.enonce).put("corrige", it.corrige)) }
        })
        if (f.vocabulaire.isNotEmpty()) put("vocabulaire", JSONArray().apply { f.vocabulaire.forEach { put(it) } })
        put("sectionsFinales", JSONObject().apply {
            put("remediation", f.sectionsFinales.remediation)
            put("prolongement", f.sectionsFinales.prolongement)
            put("bilan", f.sectionsFinales.bilan)
        })
    }

    fun ecrireListe(fiches: List<FichePedagogique>): String =
        JSONArray().apply { fiches.forEach { put(ecrireFiche(it)) } }.toString()

    /** Même identifiant que identifiant() dans web/src/fiches.ts (liens partagés compatibles). */
    fun identifiant(f: FichePedagogique): String =
        f.id ?: normaliser("${f.enTete.discipline}-${f.enTete.classe}-${f.enTete.semaine}")
            .replace(Regex("[^a-z0-9]+"), "-")
}
