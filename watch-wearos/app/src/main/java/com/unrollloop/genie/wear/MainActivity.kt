package com.unrollloop.genie.wear

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.speech.RecognizerIntent
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.items
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Text
import androidx.wear.compose.material.ToggleChip
import kotlinx.coroutines.launch
import org.json.JSONObject

private val GenieIris = Color(0xFF5037DC)
private val GenieMango = Color(0xFFFFD15C)
private val GenieInk = Color(0xFF1B1731)
private val GenieWatchBg = Color(0xFF0D0B1A)
private val GenieCard = Color(0xFF1A1633)
private val GenieMuted = Color(0xFFC6C1DE)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            GenieWearApp(context = this)
        }
    }
}

@Composable
private fun GenieWearApp(context: MainActivity) {
    val scope = rememberCoroutineScope()
    var screen by remember { mutableStateOf("home") }
    var status by remember { mutableStateOf(WearStatus()) }
    var reply by remember { mutableStateOf<WearAskReply?>(null) }
    var checklist by remember { mutableStateOf<List<WearChecklistItem>>(emptyList()) }
    var notice by remember { mutableStateOf("") }

    val bridge = remember {
        WearBridge(
            context = context,
            onStatus = { status = it },
            onAskReply = {
                reply = it
                screen = "reply"
            },
            onChecklist = { checklist = it },
            onNotice = { notice = it },
        )
    }

    DisposableEffect(Unit) {
        bridge.start()
        onDispose { bridge.stop() }
    }

    LaunchedEffect(Unit) {
        bridge.send(WearContract.STATUS)
        bridge.send(WearContract.CHECKLIST)
    }

    val voiceAsk = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { res ->
        if (res.resultCode == Activity.RESULT_OK) {
            val spoken = res.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
            if (!spoken.isNullOrBlank()) {
                notice = "Searching…"
                scope.launch {
                    bridge.send(WearContract.ASK, JSONObject().put("q", spoken))
                }
            }
        }
    }

    val voiceCapture = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { res ->
        if (res.resultCode == Activity.RESULT_OK) {
            val spoken = res.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
            if (!spoken.isNullOrBlank()) {
                scope.launch {
                    bridge.send(WearContract.CAPTURE, JSONObject().put("text", spoken))
                }
            }
        }
    }

    fun launchSpeech(prompt: String, onStart: (Intent) -> Unit) {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
        }
        runCatching { onStart(intent) }.onFailure { notice = "Voice unavailable" }
    }

    MaterialTheme {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(GenieWatchBg),
        ) {
            when (screen) {
                "reply" -> ReplyScreen(
                    reply = reply,
                    onConfirm = { id ->
                        scope.launch { bridge.send(WearContract.CONFIRM, JSONObject().put("id", id)) }
                    },
                    onBack = { screen = "home" },
                )

                "checklist" -> ChecklistScreen(
                    items = checklist,
                    onToggle = { id, done ->
                        checklist = checklist.map { if (it.id == id) it.copy(done = done) else it }
                        scope.launch {
                            bridge.send(
                                WearContract.CHECKLIST_TOGGLE,
                                JSONObject().put("id", id).put("done", done),
                            )
                        }
                    },
                    onBack = { screen = "home" },
                )

                else -> HomeScreen(
                    status = status,
                    notice = notice,
                    onAsk = { launchSpeech("Ask Genie…") { voiceAsk.launch(it) } },
                    onCapture = { launchSpeech("Save a note…") { voiceCapture.launch(it) } },
                    onOpenChecklist = {
                        scope.launch { bridge.send(WearContract.CHECKLIST) }
                        screen = "checklist"
                    },
                )
            }
        }
    }
}

@Composable
private fun HomeScreen(
    status: WearStatus,
    notice: String,
    onAsk: () -> Unit,
    onCapture: () -> Unit,
    onOpenChecklist: () -> Unit,
) {
    ScalingLazyColumn(
        modifier = Modifier.fillMaxSize(),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        item {
            Text(
                text = "Genie",
                color = Color.White,
                fontSize = 18.sp,
                fontWeight = FontWeight.ExtraBold,
                textAlign = TextAlign.Center,
            )
        }
        if (notice.isNotEmpty()) {
            item {
                Text(
                    text = notice,
                    color = GenieMango,
                    fontSize = 11.sp,
                    textAlign = TextAlign.Center,
                )
            }
        }
        item {
            Chip(
                onClick = onAsk,
                label = { Text("Ask Genie", color = GenieInk, fontWeight = FontWeight.Bold) },
                secondaryLabel = { Text("Voice lookup", color = GenieInk.copy(alpha = 0.78f)) },
                colors = ChipDefaults.primaryChipColors(backgroundColor = GenieMango),
                modifier = Modifier.fillMaxWidth(0.92f),
            )
        }
        item {
            val sub = if (status.activeTripTotal > 0) {
                "${status.activeTripName}: ${status.activeTripPacked}/${status.activeTripTotal}"
            } else {
                "Low pantry: ${status.lowPantryCount}"
            }
            Chip(
                onClick = onOpenChecklist,
                label = { Text("Checklists", color = Color.White) },
                secondaryLabel = { Text(sub, color = GenieMuted) },
                colors = ChipDefaults.primaryChipColors(backgroundColor = GenieIris),
                modifier = Modifier.fillMaxWidth(0.92f),
            )
        }
        item {
            Chip(
                onClick = onCapture,
                label = { Text("Quick note", color = Color.White) },
                secondaryLabel = { Text("Review on phone", color = GenieMuted) },
                colors = ChipDefaults.primaryChipColors(backgroundColor = GenieCard),
                modifier = Modifier.fillMaxWidth(0.92f),
            )
        }
    }
}

@Composable
private fun ReplyScreen(
    reply: WearAskReply?,
    onConfirm: (String) -> Unit,
    onBack: () -> Unit,
) {
    ScalingLazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (reply == null) {
            item {
                Text("Not found locally", color = Color.White, textAlign = TextAlign.Center)
            }
        } else {
            item {
                Text(
                    text = reply.item,
                    color = GenieMango,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                )
            }
            item {
                Text(
                    text = reply.location,
                    color = Color.White,
                    fontSize = 13.sp,
                    textAlign = TextAlign.Center,
                )
            }
            item {
                Text(
                    text = if (reply.confirmed) "Confirmed" else "Suggested",
                    color = GenieMuted,
                    fontSize = 11.sp,
                )
            }
            item {
                Chip(
                    onClick = { onConfirm(reply.id) },
                    label = { Text("Found it", color = GenieInk, fontWeight = FontWeight.Bold) },
                    colors = ChipDefaults.primaryChipColors(backgroundColor = GenieMango),
                    modifier = Modifier.fillMaxWidth(0.9f),
                )
            }
        }
        item {
            Spacer(modifier = Modifier.height(2.dp))
            Chip(
                onClick = onBack,
                label = { Text("Back", color = Color.White) },
                colors = ChipDefaults.primaryChipColors(backgroundColor = GenieCard),
                modifier = Modifier.fillMaxWidth(0.9f),
            )
        }
    }
}

@Composable
private fun ChecklistScreen(
    items: List<WearChecklistItem>,
    onToggle: (String, Boolean) -> Unit,
    onBack: () -> Unit,
) {
    ScalingLazyColumn(
        modifier = Modifier.fillMaxSize(),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (items.isEmpty()) {
            item {
                Text("All caught up!", color = GenieMango, fontWeight = FontWeight.Bold)
            }
        } else {
            items(items, key = { it.id }) { item ->
                ToggleChip(
                    checked = item.done,
                    onCheckedChange = { onToggle(item.id, it) },
                    label = { Text(item.label, color = Color.White) },
                    secondaryLabel = { Text(item.kind.uppercase(), color = GenieMuted) },
                    toggleControl = { Text(if (item.done) "✓" else "○", color = GenieMango) },
                    modifier = Modifier.fillMaxWidth(0.92f),
                )
            }
        }
        item {
            Chip(
                onClick = onBack,
                label = { Text("Back", color = Color.White) },
                colors = ChipDefaults.primaryChipColors(backgroundColor = GenieCard),
                modifier = Modifier.fillMaxWidth(0.9f),
            )
        }
    }
}
