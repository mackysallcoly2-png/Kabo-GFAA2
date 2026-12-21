package com.example.kabogfaa

import java.io.File

/**
 * Remplacement d'un fichier sans jamais perdre l'ancienne version.
 *
 * 1. Le nouveau contenu est écrit dans « nom.tmp ».
 * 2. L'ancien fichier est mis de côté sous « nom.bak » (renommé, pas supprimé).
 * 3. « nom.tmp » prend la place du fichier.
 * 4. La copie « nom.bak » n'est effacée qu'une fois le remplacement réussi.
 *
 * Si une étape échoue, l'ancien fichier est remis en place. Si l'application s'arrête
 * entre les étapes 2 et 3, [lire] retrouve les fiches dans « nom.bak ».
 */
object EcritureSure {

    fun remplacer(f: File, contenu: String): Boolean {
        val dossier = f.absoluteFile.parentFile ?: return false
        val tmp = File(dossier, "${f.name}.tmp")
        val bak = File(dossier, "${f.name}.bak")
        return try {
            tmp.writeText(contenu, Charsets.UTF_8)
            // Une copie de secours plus ancienne que le fichier actuel n'est plus utile.
            if (f.exists() && bak.exists() && !bak.delete()) {
                tmp.delete(); return false
            }
            if (f.exists() && !f.renameTo(bak)) {
                tmp.delete(); return false
            }
            if (!tmp.renameTo(f)) {
                // Échec : on remet l'ancienne version en place.
                if (bak.exists() && !f.exists()) bak.renameTo(f)
                tmp.delete()
                return false
            }
            bak.delete()
            true
        } catch (e: Exception) {
            if (!f.exists() && bak.exists()) bak.renameTo(f)
            tmp.delete()
            false
        }
    }

    /** Contenu du fichier, ou de sa copie de secours si l'application s'est arrêtée en plein remplacement. */
    fun lire(f: File): String? {
        val bak = File(f.absoluteFile.parentFile, "${f.name}.bak")
        return when {
            f.exists() -> f.readText(Charsets.UTF_8)
            bak.exists() -> bak.readText(Charsets.UTF_8)
            else -> null
        }
    }
}
