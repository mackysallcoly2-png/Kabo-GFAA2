package com.example.kabogfaa

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URL

class ErreurGeneration(message: String) : Exception(message)

/** Demande envoyée à /api/generer (mêmes champs que côté web). */
data class DemandeFiche(
    val classe: String,
    val discipline: String,
    val domaine: String,
    val sousDomaine: String,
    val theme: String,
    val duree: String,
    val effectif: String,
    val semaine: String,
    val langue: String,
    val consignes: String,
    val fournisseur: String
) {
    fun versJson(): JSONObject = JSONObject()
        .put("classe", classe).put("discipline", discipline).put("domaine", domaine)
        .put("sousDomaine", sousDomaine).put("theme", theme).put("duree", duree)
        .put("effectif", effectif).put("semaine", semaine).put("langue", langue)
        .put("consignes", consignes).put("fournisseur", fournisseur)
}

/**
 * Appelle la fonction serveur /api/generer déployée sur Vercel.
 * L'application ne contient aucune clé d'IA : elles restent sur le serveur.
 */
object GenerateurApi {

    /** Construit l'adresse complète à partir de l'adresse du site (avec ou sans https://, avec ou sans /). */
    fun adresseApi(adresseServeur: String): String {
        val a = adresseServeur.trim().trimEnd('/')
        val avecSchema = if (a.startsWith("http://") || a.startsWith("https://")) a else "https://$a"
        return "$avecSchema/api/generer"
    }

    /** Interprète la réponse JSON du serveur (séparé pour être testé sans réseau). */
    fun lireReponse(statut: Int, corps: String): FichePedagogique {
        val json = try { JSONObject(corps) } catch (e: Exception) { null }
        if (statut !in 200..299 || json == null) {
            val message = json?.optString("erreur")?.takeIf { it.isNotBlank() }
                ?: when (statut) {
                    404 -> "Service de génération introuvable à cette adresse. Vérifiez l'adresse du serveur dans les paramètres."
                    else -> "Le serveur a répondu avec une erreur ($statut)."
                }
            throw ErreurGeneration(message)
        }
        val o = json.optJSONObject("fiche") ?: throw ErreurGeneration("La fiche reçue est incomplète. Réessayez.")
        val fiche = FicheJson.lireFiche(o)
        if (fiche.elements.objectifApprentissage.isBlank() || fiche.deroulement.isEmpty()) {
            throw ErreurGeneration("La fiche reçue est incomplète. Réessayez.")
        }
        val nomIa = when (json.optString("fournisseur")) {
            "claude" -> "Claude"
            "gemini" -> "Gemini"
            else -> "IA"
        }
        return fiche.copy(id = null, source = "ia", generePar = nomIa)
    }

    suspend fun generer(adresseServeur: String, codeAcces: String, demande: DemandeFiche): FichePedagogique =
        withContext(Dispatchers.IO) {
            if (adresseServeur.isBlank()) {
                throw ErreurGeneration("Indiquez l'adresse du serveur Kabo GFAA dans les paramètres.")
            }
            val connexion = try {
                URL(adresseApi(adresseServeur)).openConnection() as HttpURLConnection
            } catch (e: Exception) {
                throw ErreurGeneration("Adresse du serveur invalide. Vérifiez les paramètres.")
            }
            try {
                connexion.requestMethod = "POST"
                connexion.connectTimeout = 15_000
                connexion.readTimeout = 75_000
                connexion.doOutput = true
                connexion.setRequestProperty("Content-Type", "application/json; charset=utf-8")
                connexion.setRequestProperty("Accept", "application/json")
                if (codeAcces.isNotBlank()) connexion.setRequestProperty("x-kabo-code", codeAcces)
                connexion.outputStream.use { it.write(demande.versJson().toString().toByteArray(Charsets.UTF_8)) }
                val statut = connexion.responseCode
                val flux = if (statut in 200..299) connexion.inputStream else connexion.errorStream
                val corps = flux?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
                lireReponse(statut, corps)
            } catch (e: ErreurGeneration) {
                throw e
            } catch (e: SocketTimeoutException) {
                throw ErreurGeneration("Le serveur a mis trop de temps à répondre. Réessayez.")
            } catch (e: IOException) {
                throw ErreurGeneration("Connexion impossible. Vérifiez votre accès à Internet.")
            } finally {
                connexion.disconnect()
            }
        }
}
