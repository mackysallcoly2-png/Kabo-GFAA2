package com.example.kabogfaa

import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.example.kabogfaa.ui.theme.KaboGFAATheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            KaboGFAATheme {
                AgentPedagogiqueApp()
            }
        }
    }
}

@Composable
fun AgentPedagogiqueApp(modifier: Modifier = Modifier) {
    val navController = rememberNavController()
    NavHost(navController = navController, startDestination = "home", modifier = modifier) {
        composable("home") {
            HomeScreen(navController = navController)
        }
        composable("fiche") {
            FicheScreen(navController = navController)
        }
        composable(
            "displayFiche/{discipline}/{classe}/{theme}",
            arguments = listOf(
                navArgument("discipline") { type = NavType.StringType },
                navArgument("classe") { type = NavType.StringType },
                navArgument("theme") { type = NavType.StringType }
            )
        ) { backStackEntry ->
            val discipline = backStackEntry.arguments?.getString("discipline") ?: ""
            val classe = backStackEntry.arguments?.getString("classe") ?: ""
            val theme = backStackEntry.arguments?.getString("theme") ?: ""
            DisplayFicheScreen(navController, discipline, classe, theme)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(navController: NavController, modifier: Modifier = Modifier) {
    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Accueil") })
        },
        modifier = modifier.fillMaxSize()
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .padding(innerPadding)
                .fillMaxSize()
                .padding(16.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Agent Pédagogique Sénégalais",
                modifier = Modifier.padding(bottom = 16.dp)
            )
            Button(onClick = { navController.navigate("fiche") }) {
                Text("Générer une fiche")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FicheScreen(navController: NavController, modifier: Modifier = Modifier) {
    var discipline by remember { mutableStateOf("") }
    var classe by remember { mutableStateOf("") }
    var theme by remember { mutableStateOf("") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Nouvelle Fiche") },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Retour")
                    }
                }
            )
        },
        modifier = modifier.fillMaxSize()
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .padding(innerPadding)
                .fillMaxSize()
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            TextField(
                value = discipline,
                onValueChange = { discipline = it },
                label = { Text("Discipline (ex. : Mathématiques)") },
                singleLine = true,
                modifier = Modifier.padding(bottom = 8.dp)
            )
            TextField(
                value = classe,
                onValueChange = { classe = it },
                label = { Text("Classe (ex. : 4ème)") },
                singleLine = true,
                modifier = Modifier.padding(bottom = 8.dp)
            )
            TextField(
                value = theme,
                onValueChange = { theme = it },
                label = { Text("Thème (ex. : Pythagore)") },
                singleLine = true,
                modifier = Modifier.padding(bottom = 16.dp)
            )
            val champsRemplis = discipline.isNotBlank() && classe.isNotBlank() && theme.isNotBlank()
            Button(
                enabled = champsRemplis,
                onClick = {
                    // Uri.encode évite le plantage de la navigation quand la saisie
                    // contient "/", "?", "#", "%" ou des espaces (ex. "CM1/CM2").
                    val route = "displayFiche/" +
                        "${Uri.encode(discipline.trim())}/" +
                        "${Uri.encode(classe.trim())}/" +
                        Uri.encode(theme.trim())
                    navController.navigate(route)
                }
            ) {
                Text("Générer")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DisplayFicheScreen(
    navController: NavController,
    discipline: String,
    classe: String,
    theme: String,
    modifier: Modifier = Modifier
) {
    val ficheContent = findAndFormatFiche(discipline, classe, theme)

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Fiche Générée") },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Retour")
                    }
                }
            )
        },
        modifier = modifier.fillMaxSize()
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .padding(innerPadding)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()) // Make content scrollable
        ) {
            Text(text = rendreGras(ficheContent))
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

@Preview(showBackground = true)
@Composable
fun AgentPedagogiqueAppPreview() {
    KaboGFAATheme {
        AgentPedagogiqueApp()
    }
}
