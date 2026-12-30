package com.unrollloop.genie.wear

import android.content.Context
import com.google.android.gms.wearable.MessageClient
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.tasks.await
import org.json.JSONArray
import org.json.JSONObject

/**
 * Lightweight Wearable Data Layer bridge for Genie Wear OS.
 * Sends and receives bounded JSON payloads directly with the paired phone app.
 */
class WearBridge(
    context: Context,
    private val onStatus: (WearStatus) -> Unit,
    private val onAskReply: (WearAskReply?) -> Unit,
    private val onChecklist: (List<WearChecklistItem>) -> Unit,
    private val onNotice: (String) -> Unit,
) : MessageClient.OnMessageReceivedListener {

    private val messageClient = Wearable.getMessageClient(context)
    private val nodeClient = Wearable.getNodeClient(context)

    fun start() {
        messageClient.addListener(this)
    }

    fun stop() {
        messageClient.removeListener(this)
    }

    suspend fun send(path: String, payload: JSONObject = JSONObject()): Boolean {
        return try {
            val nodes = nodeClient.connectedNodes.await()
            val phone = nodes.firstOrNull { it.isNearby } ?: nodes.firstOrNull()
            if (phone == null) {
                onNotice("Phone not connected")
                return false
            }
            val bytes = payload.toString().toByteArray(Charsets.UTF_8)
            messageClient.sendMessage(phone.id, path, bytes).await()
            true
        } catch (_: Exception) {
            onNotice("Could not reach Genie")
            false
        }
    }

    override fun onMessageReceived(event: MessageEvent) {
        val raw = runCatching { event.data.toString(Charsets.UTF_8) }.getOrNull() ?: return
        val json = runCatching { JSONObject(raw) }.getOrNull() ?: return

        when (event.path) {
            WearContract.STATUS -> {
                onStatus(
                    WearStatus(
                        lowPantryCount = json.optInt("lowPantryCount", 0),
                        expiringWarrantyCount = json.optInt("expiringWarrantyCount", 0),
                        activeTripName = json.optString("activeTripName", "").take(40),
                        activeTripPacked = json.optInt("activeTripPacked", 0),
                        activeTripTotal = json.optInt("activeTripTotal", 0),
                    ),
                )
            }

            WearContract.ASK_REPLY -> {
                val id = json.optString("id", "")
                if (id.isEmpty()) {
                    onAskReply(null)
                } else {
                    onAskReply(
                        WearAskReply(
                            id = id,
                            item = json.optString("item", "").take(60),
                            location = json.optString("location", "").take(80),
                            confirmed = json.optBoolean("confirmed", false),
                        ),
                    )
                }
            }

            WearContract.CHECKLIST -> {
                val arr: JSONArray = json.optJSONArray("items") ?: JSONArray()
                val items = buildList {
                    for (i in 0 until minOf(arr.length(), 12)) {
                        val obj = arr.optJSONObject(i) ?: continue
                        val id = obj.optString("id", "")
                        if (id.isEmpty()) continue
                        add(
                            WearChecklistItem(
                                id = id,
                                label = obj.optString("label", "").take(48),
                                kind = obj.optString("kind", "trip"),
                                done = obj.optBoolean("done", false),
                            ),
                        )
                    }
                }
                onChecklist(items)
            }

            WearContract.CONFIRM -> {
                if (json.optBoolean("ok", false)) onNotice("Confirmed")
            }

            WearContract.CAPTURE -> {
                if (json.optBoolean("queued", false)) onNotice("Saved for review")
            }
        }
    }
}
