package com.example.kabogfaa

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.example.kabogfaa.ui.theme.KaboGFAATheme
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        FichesRepository.initialiser(this)
        enableEdgeToEdge()
        setContent {
            KaboGFAATheme {
                AgentPedagogiqueApp()
            }
        }
    }
}

private fun routeFiche(id: String?) = "fiche/${Uri.encode(id ?: "")}"

@Composable
fun AgentPedagogiqueApp(modifier: Modifier = Modifier) {
    val nav = rememberNavController()
    NavHost(navController = nav, startDestination = "accueil", modifier = modifier) {
        composable("accueil") { AccueilScreen(nav) }
        composable("generer") { GenererScreen(nav) }
        composable("bibliotheque") {
            ListeFichesScreen(nav, "Bibliothèque", FichesRepository.bibliotheque, "La bibliothèque est vide.")
        }
        composable("mes_fiches") {
            ListeFichesScreen(
                nav, "Mes fiches", FichesRepository.mesFiches,
                "Aucune fiche enregistrée. Générez une fiche ou adaptez une fiche de la bibliothèque."
            )
        }
        composable("parametres") { ParametresScreen(nav) }
        composable("fiche/{id}", arguments = listOf(navArgument("id") { type = NavType.StringType })) { entree ->
            FicheScreen(nav, entree.arguments?.getString("id") ?: "")
        }
    }
}

// ------------------------------------------------------------------ commun

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Ecran(
    titre: String,
    nav: NavController?,
    contenu: @Composable (PaddingValues) -> Unit
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(titre) },
                navigationIcon = {
                    if (nav != null) {
                        IconButton(onClick = { nav.popBackStack() }) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Retour")
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = Color.White,
                    navigationIconContentColor = Color.White
                )
            )
        },
        modifier = Modifier.fillMaxSize()
    ) { padding -> contenu(padding) }
}

@Composable
private fun ChampListe(
    label: String,
    valeur: String,
    options: List<String>,
    onChoix: (String) -> Unit,
    enabled: Boolean = true,
    vide: String = ""
) {
    var ouvert by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxWidth()) {
        Text(label, style = MaterialTheme.typography.labelLarge)
        Box {
            OutlinedButton(onClick = { ouvert = true }, enabled = enabled, modifier = Modifier.fillMaxWidth()) {
                Text(valeur.ifEmpty { vide }, modifier = Modifier.weight(1f))
                Text("▾")
            }
            DropdownMenu(expanded = ouvert, onDismissRequest = { ouvert = false }) {
                options.forEach { o ->
                    DropdownMenuItem(text = { Text(o.ifEmpty { vide }) }, onClick = { onChoix(o); ouvert = false })
                }
            }
        }
    }
}

@Composable
private fun Message(texte: String, couleur: Color) {
    Card(
        colors = CardDefaults.cardColors(containerColor = couleur),
        modifier = Modifier.fillMaxWidth()
    ) { Text(texte, modifier = Modifier.padding(12.dp)) }
}

private val FondInfo = Color(0xFFEEF7F0)
private val FondAvertissement = Color(0xFFFFFBE0)
private val FondErreur = Color(0xFFFFEDED)

// ------------------------------------------------------------------ accueil

@Composable
fun AccueilScreen(nav: NavController) {
    Ecran("Kabo GFAA", null) { padding ->
        Column(
            modifier = Modifier.padding(padding).fillMaxSize().padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp, Alignment.CenterVertically),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text("Agent pédagogique sénégalais", style = MaterialTheme.typography.headlineSmall)
            Text("Fiches de leçon APC · Élémentaire CEB (CI → CM2)", style = MaterialTheme.typography.bodyMedium)
            Text("La bibliothèque fonctionne sans internet.", style = MaterialTheme.typography.bodySmall)
            Spacer(Modifier.height(12.dp))
            Button(onClick = { nav.navigate("generer") }, modifier = Modifier.fillMaxWidth()) { Text("Générer une fiche avec l'IA") }
            OutlinedButton(onClick = { nav.navigate("bibliotheque") }, modifier = Modifier.fillMaxWidth()) {
                Text("Bibliothèque (${FichesRepository.bibliotheque.size} fiches)")
            }
            OutlinedButton(onClick = { nav.navigate("mes_fiches") }, modifier = Modifier.fillMaxWidth()) {
                Text("Mes fiches (${FichesRepository.mesFiches.size})")
            }
            TextButton(onClick = { nav.navigate("parametres") }) { Text("Paramètres") }
        }
    }
}

// ------------------------------------------------------------------ génération

@Composable
fun GenererScreen(nav: NavController) {
    var classe by remember { mutableStateOf("CE1") }
    var discipline by remember { mutableStateOf("Français") }
    var sousDomaine by remember { mutableStateOf("") }
    var theme by remember { mutableStateOf("") }
    var duree by remember { mutableStateOf(dureeParDefaut("CE1")) }
    var effectif by remember { mutableStateOf(FichesRepository.effectif) }
    var semaine by remember { mutableStateOf("") }
    var consignes by remember { mutableStateOf("") }
    var fournisseur by remember { mutableStateOf(FichesRepository.fournisseur) }
    var enCours by remember { mutableStateOf(false) }
    var erreur by remember { mutableStateOf("") }
    var tache by remember { mutableStateOf<Job?>(null) }
    val portee = rememberCoroutineScope()

    val disciplines = disciplinesDuNiveau(classe)
    val info = DISCIPLINES.firstOrNull { it.nom == discipline }

    Ecran("Nouvelle fiche", nav) { padding ->
        Column(
            modifier = Modifier.padding(padding).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            ChampListe("Classe", classe, NIVEAUX, { n ->
                classe = n
                duree = dureeParDefaut(n)
                if (disciplinesDuNiveau(n).none { it.nom == discipline }) { discipline = "Français"; sousDomaine = "" }
            }, enabled = !enCours)
            ChampListe("Discipline", discipline, disciplines.map { it.nom }, { discipline = it; sousDomaine = "" }, enabled = !enCours)
            ChampListe(
                "Sous-domaine / activité", sousDomaine, listOf("") + (info?.sousDomaines ?: emptyList()),
                { sousDomaine = it }, enabled = !enCours, vide = "(laisser l'IA choisir)"
            )
            OutlinedTextField(theme, { theme = it }, label = { Text("Thème / titre de la leçon *") }, enabled = !enCours, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(duree, { duree = it }, label = { Text("Durée") }, enabled = !enCours, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(effectif, { effectif = it }, label = { Text("Effectif (ex. : 52 élèves)") }, enabled = !enCours, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(semaine, { semaine = it }, label = { Text("Semaine / séance") }, enabled = !enCours, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(
                consignes, { consignes = it }, label = { Text("Consignes particulières (facultatif)") },
                enabled = !enCours, minLines = 2, modifier = Modifier.fillMaxWidth()
            )

            Text("Moteur d'IA", style = MaterialTheme.typography.labelLarge)
            listOf("gemini" to "Google Gemini", "claude" to "Claude (Anthropic)").forEach { (code, nom) ->
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth().selectable(
                        selected = fournisseur == code, enabled = !enCours, role = Role.RadioButton,
                        onClick = { fournisseur = code }
                    )
                ) {
                    RadioButton(selected = fournisseur == code, onClick = null, enabled = !enCours)
                    Text(nom, modifier = Modifier.padding(start = 8.dp))
                }
            }

            if (erreur.isNotEmpty()) Message(erreur, FondErreur)

            if (enCours) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    CircularProgressIndicator(modifier = Modifier.size(24.dp))
                    Text("Rédaction de la fiche en cours…", modifier = Modifier.weight(1f))
                    TextButton(onClick = { tache?.cancel(); enCours = false }) { Text("Annuler") }
                }
            } else {
                Button(
                    onClick = {
                        if (theme.isBlank()) { erreur = "Indiquez le thème ou le titre de la leçon."; return@Button }
                        erreur = ""
                        enCours = true
                        FichesRepository.fournisseur = fournisseur
                        FichesRepository.effectif = effectif
                        val demande = DemandeFiche(
                            classe = classe, discipline = discipline, domaine = info?.domaine ?: "",
                            sousDomaine = sousDomaine, theme = theme.trim(), duree = duree, effectif = effectif,
                            semaine = semaine, langue = info?.langue ?: "fr", consignes = consignes.trim(),
                            fournisseur = fournisseur
                        )
                        tache = portee.launch {
                            try {
                                val fiche = GenerateurApi.generer(FichesRepository.adresseServeur, FichesRepository.codeAcces, demande)
                                val sauvee = FichesRepository.enregistrer(fiche)
                                if (sauvee == null) {
                                    erreur = "La fiche a été générée mais n'a pas pu être enregistrée sur le téléphone (espace plein ?)."
                                } else {
                                    nav.navigate(routeFiche(sauvee.id)) { popUpTo("generer") { inclusive = true } }
                                }
                            } catch (e: ErreurGeneration) {
                                erreur = e.message ?: "Erreur inconnue."
                            } finally {
                                enCours = false
                            }
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Générer la fiche") }
            }

            val deja = if (theme.trim().length > 2) rechercherFiches(FichesRepository.bibliotheque, discipline, classe, theme).take(5) else emptyList()
            if (deja.isNotEmpty() && !enCours) {
                HorizontalDivider()
                Text("Déjà dans la bibliothèque (sans internet)", style = MaterialTheme.typography.titleSmall)
                deja.forEach { f -> CarteFiche(f) { nav.navigate(routeFiche(f.id)) } }
            }
        }
    }
}

// ------------------------------------------------------------------ listes

@Composable
@OptIn(ExperimentalMaterial3Api::class)
private fun CarteFiche(fiche: FichePedagogique, onClick: () -> Unit) {
    Card(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                "${fiche.enTete.classe} · ${fiche.enTete.discipline}" + (fiche.generePar?.let { " · IA $it" } ?: ""),
                style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary
            )
            Text(fiche.titre, style = MaterialTheme.typography.titleMedium)
            Text("${fiche.enTete.duree} · ${fiche.enTete.semaine}", style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
fun ListeFichesScreen(nav: NavController, titre: String, fiches: List<FichePedagogique>, vide: String) {
    var recherche by remember { mutableStateOf("") }
    var classe by remember { mutableStateOf("") }
    var discipline by remember { mutableStateOf("") }
    val classes = remember(fiches.size) { listOf("") + trierFiches(fiches).map { it.enTete.classe }.distinct() }
    val disciplines = remember(fiches.size) { listOf("") + fiches.map { it.enTete.discipline }.distinct().sorted() }
    val resultats = remember(fiches.size, classe, discipline, recherche) {
        trierFiches(rechercherFiches(fiches, discipline = discipline, classe = classe, theme = recherche))
    }

    Ecran(titre, nav) { padding ->
        LazyColumn(
            modifier = Modifier.padding(padding).fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (fiches.isEmpty()) {
                item { Message(vide, FondInfo) }
            } else {
                if (titre == "Bibliothèque" && !FichesRepository.referentielCharge) {
                    item { Message("Chargement du référentiel CEB (≈ 2 000 fiches)…", FondInfo) }
                }
                item { ChampListe("Classe", classe, classes, { classe = it }, vide = "Toutes les classes") }
                item { ChampListe("Discipline", discipline, disciplines, { discipline = it }, vide = "Toutes les disciplines") }
                item {
                    OutlinedTextField(
                        recherche, { recherche = it }, label = { Text("Mot du thème (ex. : fractions)") },
                        singleLine = true, modifier = Modifier.fillMaxWidth()
                    )
                }
                item { Text("${resultats.size} fiche(s)", style = MaterialTheme.typography.labelLarge) }
                items(resultats, key = { it.id ?: it.titre }) { f -> CarteFiche(f) { nav.navigate(routeFiche(f.id)) } }
            }
        }
    }
}

// ------------------------------------------------------------------ fiche

@Composable
fun FicheScreen(nav: NavController, id: String) {
    val contexte = LocalContext.current
    val fiche = FichesRepository.trouver(id)
    var confirmer by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }

    Ecran("Fiche", nav) { padding ->
        if (fiche == null) {
            Column(Modifier.padding(padding).padding(16.dp)) { Message("Cette fiche n'existe plus sur ce téléphone.", FondErreur) }
            return@Ecran
        }
        Column(
            modifier = Modifier.padding(padding).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = {
                    val envoi = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_SUBJECT, fiche.titre)
                        putExtra(Intent.EXTRA_TEXT, ficheEnTexte(fiche))
                    }
                    contexte.startActivity(Intent.createChooser(envoi, "Partager la fiche"))
                }) { Text("Partager") }
                if (fiche.source == "base") {
                    OutlinedButton(onClick = {
                        val copie = FichesRepository.enregistrer(fiche)
                        message = if (copie != null) "Copie enregistrée dans « Mes fiches »." else "Enregistrement impossible."
                    }) { Text("Copier dans Mes fiches") }
                } else {
                    OutlinedButton(onClick = { confirmer = true }) { Text("Supprimer") }
                }
            }
            if (message.isNotEmpty()) Message(message, FondInfo)
            fiche.generePar?.let {
                Message("Fiche proposée par l'IA ($it). Relisez-la et adaptez-la à votre classe avant de l'utiliser.", FondAvertissement)
            }
            Text(
                "FICHE PÉDAGOGIQUE · ${fiche.enTete.classe} · ${fiche.enTete.discipline}",
                style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary
            )
            val direction = if (fiche.estArabe) LayoutDirection.Rtl else LayoutDirection.Ltr
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(fiche.titre, style = MaterialTheme.typography.headlineSmall)
                    HorizontalDivider(color = MaterialTheme.colorScheme.primary)
                    Text(text = rendreGras(formatFiche(fiche)))
                }
            }
            Text(
                "Pour modifier la fiche ou la télécharger en Word, ouvrez Kabo GFAA sur le site web.",
                style = MaterialTheme.typography.bodySmall
            )
        }
    }

    if (confirmer && fiche != null) {
        AlertDialog(
            onDismissRequest = { confirmer = false },
            title = { Text("Supprimer la fiche ?") },
            text = { Text("« ${fiche.titre} » sera retirée de Mes fiches sur ce téléphone.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmer = false
                    if (FichesRepository.supprimer(fiche.id ?: "")) nav.popBackStack()
                    else message = "Suppression impossible."
                }) { Text("Supprimer") }
            },
            dismissButton = { TextButton(onClick = { confirmer = false }) { Text("Annuler") } }
        )
    }
}

// ------------------------------------------------------------------ paramètres

@Composable
fun ParametresScreen(nav: NavController) {
    var adresse by remember { mutableStateOf(FichesRepository.adresseServeur) }
    var code by remember { mutableStateOf(FichesRepository.codeAcces) }
    var enregistre by remember { mutableStateOf(false) }

    Ecran("Paramètres", nav) { padding ->
        Column(
            modifier = Modifier.padding(padding).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("La génération passe par votre site Kabo GFAA en ligne (Netlify ou Vercel). Les clés d'IA restent sur le serveur, jamais sur le téléphone.")
            OutlinedTextField(
                adresse, { adresse = it; enregistre = false }, label = { Text("Adresse du site (ex. : kabo-gfaa.netlify.app)") },
                singleLine = true, modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                code, { code = it; enregistre = false }, label = { Text("Code d'accès (si l'école en a défini un)") },
                singleLine = true, visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth()
            )
            Button(onClick = {
                FichesRepository.adresseServeur = adresse
                FichesRepository.codeAcces = code
                enregistre = true
            }, modifier = Modifier.fillMaxWidth()) { Text("Enregistrer") }
            if (enregistre) Message("Paramètres enregistrés.", FondInfo)
        }
    }
}

/**
 * Convertit les segments **texte** en gras ; sans cela, Text affiche les astérisques.
 */
fun rendreGras(texte: String): AnnotatedString = buildAnnotatedString {
    val morceaux = texte.split("**")
    morceaux.forEachIndexed { index, morceau ->
        if (index % 2 == 1) {
            withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { append(morceau) }
        } else {
            append(morceau)
        }
    }
}
