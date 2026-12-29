package expo.modules.genievault

import android.content.Context
import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import java.io.File

// Only read the resized, temporary copy made by the app. Receipt columns often
// become separate ML Kit blocks, so return geometry for row alignment in JS.
internal fun scanBill(context: Context, uri: String, hindi: Boolean, promise: Promise) {
  val source = Uri.parse(uri)
  require(source.scheme == "file")
  val file = File(requireNotNull(source.path)).canonicalFile
  require(file.startsWith(context.cacheDir.canonicalFile) && file.length() in 1L..12000000L)
  val image = InputImage.fromFilePath(context, source)
  val reader = if (hindi) TextRecognition.getClient(DevanagariTextRecognizerOptions.Builder().build())
    else TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
  try {
    reader.process(image)
      .addOnSuccessListener { result ->
        val lines = result.textBlocks.flatMap { it.lines }.take(1200).mapNotNull { line ->
          line.boundingBox?.let { box ->
            mapOf("text" to line.text.take(500), "x" to box.left, "y" to box.centerY(), "height" to box.height())
          }
        }
        promise.resolve(lines)
      }
      .addOnFailureListener { promise.reject("BILL_OCR", "Could not read this bill", it) }
      .addOnCompleteListener { reader.close() }
  } catch (e: Exception) {
    reader.close()
    throw e
  }
}
