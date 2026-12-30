package com.unrollloop.genie.wear

/**
 * Shared phone <-> Wear OS message contract (version 1).
 * Mirrors mobile/src/wearContract.ts.
 * Zero secrets, zero OAuth tokens, and zero SQLCipher DB live on the watch.
 */
object WearContract {
    const val ASK = "/genie/ask"
    const val ASK_REPLY = "/genie/ask/reply"
    const val CONFIRM = "/genie/confirm"
    const val CHECKLIST = "/genie/checklist"
    const val CHECKLIST_TOGGLE = "/genie/checklist/toggle"
    const val CAPTURE = "/genie/capture"
    const val STATUS = "/genie/status"
}

data class WearStatus(
    val lowPantryCount: Int = 0,
    val expiringWarrantyCount: Int = 0,
    val activeTripName: String = "",
    val activeTripPacked: Int = 0,
    val activeTripTotal: Int = 0,
)

data class WearAskReply(
    val id: String,
    val item: String,
    val location: String,
    val confirmed: Boolean,
)

data class WearChecklistItem(
    val id: String,
    val label: String,
    val kind: String,
    val done: Boolean,
)
