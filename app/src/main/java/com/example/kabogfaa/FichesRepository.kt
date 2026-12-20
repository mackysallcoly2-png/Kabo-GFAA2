package com.example.kabogfaa

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import android.os.Handler
import android.os.Looper
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

/**
 * Accès aux fiches :
 *  - la bibliothèque (assets/fiches.json, identique à web/src/data/fiches.json) ;
 *  - « Mes fiches » (fiches générées ou enregistrées), dans un fichier privé de l'application.
 */
object FichesRepository {
    private const val FICHIER_MES_FICHES = "mes_fiches.json"
    private const val PREFS = "kabo_gfaa"

    private var dossier: File? = null
    private var prefs: android.content.SharedPreferences? = null

    /** Bibliothèque complète : fiches rédigées + référentiel CEB/MOHEBS (observable par Compose). */
    var bibliotheque: List<FichePedagogique> by mutableStateOf(emptyList())
        private set

    /** Faux tant que le référentiel CEB (≈ 2 000 fiches) est en cours de lecture. */
    var referentielCharge: Boolean by mutableStateOf(false)
        private set

    /** Liste observable par Compose : l'écran se met à jour tout seul. */
    val mesFiches = mutableStateListOf<FichePedagogique>()

    fun initialiser(context: Context) {
        if (dossier != null) return
        val app = context.applicationContext
        dossier = app.filesDir
        prefs = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val redigees = try {
            app.assets.open("fiches.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
                .let { FicheJson.lireListe(it) }
                .map { it.copy(id = FicheJson.identifiant(it), source = "base") }
        } catch (e: Exception) {
            emptyList()
        }
        bibliotheque = redigees
        mesFiches.clear()
        mesFiches.addAll(lireMesFiches())

        // Le référentiel est volumineux : lecture en arrière-plan pour ne pas bloquer le démarrage.
        Thread {
            val referentiel = try {
                app.assets.open("referentiel-ceb.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
                    .let { FicheJson.lireReferentiel(it) }
                    .map { it.copy(source = "base") }
            } catch (e: Exception) {
                emptyList()
            }
            Handler(Looper.getMainLooper()).post {
                bibliotheque = redigees + referentiel
                referentielCharge = true
            }
        }.start()
    }

    private fun fichier(): File? = dossier?.let { File(it, FICHIER_MES_FICHES) }

    private fun lireMesFiches(): List<FichePedagogique> = try {
        fichier()?.takeIf { it.exists() }?.readText(Charsets.UTF_8)?.let { FicheJson.lireListe(it) } ?: emptyList()
    } catch (e: Exception) {
        emptyList()
    }

    private fun sauvegarder(liste: List<FichePedagogique>): Boolean = try {
        val f = fichier() ?: return false
        // Écriture dans un fichier temporaire puis renommage : pas de fichier à moitié écrit.
        val tmp = File(f.parentFile, "$FICHIER_MES_FICHES.tmp")
        tmp.writeText(FicheJson.ecrireListe(liste), Charsets.UTF_8)
        if (f.exists()) f.delete()
        tmp.renameTo(f)
    } catch (e: Exception) {
        false
    }

    /** Date ISO 8601 en UTC (compatible Android 7, sans java.time). */
    private fun maintenantIso(): String =
        SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }.format(Date())

    fun trouver(id: String): FichePedagogique? =
        mesFiches.firstOrNull { it.id == id } ?: bibliotheque.firstOrNull { it.id == id }

    /**
     * Ajoute ou met à jour une fiche. Une fiche de la bibliothèque devient une copie personnelle.
     * Renvoie la fiche enregistrée, ou null en cas d'échec d'écriture.
     */
    fun enregistrer(fiche: FichePedagogique): FichePedagogique? {
        val existe = fiche.id != null && fiche.source != "base" && mesFiches.any { it.id == fiche.id }
        val aEnregistrer = fiche.copy(
            id = if (existe) fiche.id else "perso-${System.currentTimeMillis().toString(36)}-${UUID.randomUUID().toString().take(8)}",
            source = if (fiche.source == "ia") "ia" else "perso",
            creeLe = if (existe) fiche.creeLe ?: maintenantIso() else maintenantIso()
        )
        val liste = if (existe) mesFiches.map { if (it.id == aEnregistrer.id) aEnregistrer else it }
        else listOf(aEnregistrer) + mesFiches
        if (!sauvegarder(liste)) return null
        mesFiches.clear()
        mesFiches.addAll(liste)
        return aEnregistrer
    }

    fun supprimer(id: String): Boolean {
        val liste = mesFiches.filter { it.id != id }
        if (!sauvegarder(liste)) return false
        mesFiches.clear()
        mesFiches.addAll(liste)
        return true
    }

    // ---- Paramètres ----

    var adresseServeur: String
        get() = prefs?.getString("adresse_serveur", null) ?: BuildConfig.API_BASE_URL
        set(v) { prefs?.edit()?.putString("adresse_serveur", v.trim().trimEnd('/'))?.apply() }

    var codeAcces: String
        get() = prefs?.getString("code_acces", "") ?: ""
        set(v) { prefs?.edit()?.putString("code_acces", v.trim())?.apply() }

    var fournisseur: String
        get() = prefs?.getString("fournisseur", "gemini") ?: "gemini"
        set(v) { prefs?.edit()?.putString("fournisseur", v)?.apply() }

    var effectif: String
        get() = prefs?.getString("effectif", "") ?: ""
        set(v) { prefs?.edit()?.putString("effectif", v.trim())?.apply() }
}
