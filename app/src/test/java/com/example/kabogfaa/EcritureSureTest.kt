package com.example.kabogfaa

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.nio.file.Files

class EcritureSureTest {

    private fun dossier(): File = Files.createTempDirectory("kabo-ecriture").toFile()

    @Test
    fun remplace_le_contenu_sans_laisser_de_fichiers_annexes() {
        val d = dossier()
        val f = File(d, "mes_fiches.json")
        assertTrue(EcritureSure.remplacer(f, "[1]"))
        assertTrue(EcritureSure.remplacer(f, "[1,2]"))
        assertEquals("[1,2]", EcritureSure.lire(f))
        assertEquals(listOf("mes_fiches.json"), d.list()!!.toList())
    }

    @Test
    fun garde_les_anciennes_fiches_si_le_remplacement_echoue() {
        val d = dossier()
        val f = File(d, "mes_fiches.json")
        f.writeText("[\"ancienne\"]")
        // Un dossier à la place du fichier temporaire fait échouer l'écriture.
        File(d, "mes_fiches.json.tmp").mkdir()
        assertFalse(EcritureSure.remplacer(f, "[\"nouvelle\"]"))
        assertEquals("[\"ancienne\"]", EcritureSure.lire(f))
    }

    @Test
    fun retrouve_la_copie_de_secours_apres_un_arret_en_plein_remplacement() {
        val d = dossier()
        val f = File(d, "mes_fiches.json")
        File(d, "mes_fiches.json.bak").writeText("[\"sauvee\"]")
        assertEquals("[\"sauvee\"]", EcritureSure.lire(f))
        // L'enregistrement suivant repart de là et nettoie la copie.
        assertTrue(EcritureSure.remplacer(f, "[\"sauvee\",\"nouvelle\"]"))
        assertFalse(File(d, "mes_fiches.json.bak").exists())
    }

    @Test
    fun rien_a_lire_au_premier_lancement() {
        assertNull(EcritureSure.lire(File(dossier(), "mes_fiches.json")))
    }
}
