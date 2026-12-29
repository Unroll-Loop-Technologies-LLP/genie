package expo.modules.genievault

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.jose4j.jwe.JsonWebEncryption
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.PrivateKey
import java.security.SecureRandom
import java.security.Signature
import java.security.spec.MGF1ParameterSpec
import java.security.spec.X509EncodedKeySpec
import java.util.UUID
import java.util.zip.GZIPInputStream
import java.util.zip.GZIPOutputStream
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.OAEPParameterSpec
import javax.crypto.spec.PSource
import javax.crypto.spec.SecretKeySpec

class GenieVaultModule : Module() {
  private val store by lazy { KeyStore.getInstance("AndroidKeyStore").apply { load(null) } }
  private val rng = SecureRandom()
  private val signAlias = "genie-sign-v1"
  private val wrapAlias = "genie-wrap-v1"
  private fun b64(data: ByteArray) = Base64.encodeToString(data,Base64.NO_WRAP)
  private fun bytes(data:String) = Base64.decode(data,Base64.DEFAULT)
  private fun id() = UUID.randomUUID().toString()

  private fun create(alias:String, signing:Boolean) {
    if (store.containsAlias(alias)) return
    val spec=KeyGenParameterSpec.Builder(alias,
      if(signing) KeyProperties.PURPOSE_SIGN else KeyProperties.PURPOSE_DECRYPT)
      .setKeySize(3072)
    if(signing){
      spec.setDigests(KeyProperties.DIGEST_SHA512)
        .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PSS)
    }else{
      spec.setDigests(KeyProperties.DIGEST_SHA256,KeyProperties.DIGEST_SHA1)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_RSA_OAEP)
    }
    KeyPairGenerator.getInstance("RSA","AndroidKeyStore").apply {
      initialize(spec.build())
      generateKeyPair()
    }
  }

  // Android Keystore uses MGF1-SHA1 for device-only OAEP on older releases.
  // The server JWE is separate and uses RSA-OAEP-256 with MGF1-SHA256.
  private fun wrap(input:ByteArray, encrypt:Boolean):ByteArray {
    val cipher=Cipher.getInstance("RSA/ECB/OAEPPadding")
    val spec=OAEPParameterSpec("SHA-256","MGF1",MGF1ParameterSpec.SHA1,PSource.PSpecified.DEFAULT)
    if(encrypt) cipher.init(Cipher.ENCRYPT_MODE,store.getCertificate(wrapAlias).publicKey,spec)
    else cipher.init(Cipher.DECRYPT_MODE,store.getKey(wrapAlias,null),spec)
    return cipher.doFinal(input)
  }

  override fun definition() = ModuleDefinition {
    Name("GenieVault")
    AsyncFunction("receiptLines") { uri: String, hindi: Boolean, promise: expo.modules.kotlin.Promise ->
      scanBill(requireNotNull(appContext.reactContext), uri, hindi, promise)
    }
    Function("uuid") { id() }
    AsyncFunction("keys") {
      create(signAlias,true)
      create(wrapAlias,false)
      mapOf("verifyKey" to b64(store.getCertificate(signAlias).publicKey.encoded),
        "wrapKey" to b64(store.getCertificate(wrapAlias).publicKey.encoded))
    }
    AsyncFunction("envelope") { server:String, xray:String, action:String, body:String ->
      val der = bytes(String(bytes(server),Charsets.UTF_8).replace("-----BEGIN PUBLIC KEY-----","")
        .replace("-----END PUBLIC KEY-----","").trim())
      val jwe=JsonWebEncryption()
      jwe.algorithmHeaderValue="RSA-OAEP-256"
      jwe.encryptionMethodHeaderParameter="A256GCM"
      jwe.setHeader("typ","genie-command-v1")
      jwe.key=KeyFactory.getInstance("RSA").generatePublic(X509EncodedKeySpec(der))
      jwe.payload=body
      val payload=b64(jwe.compactSerialization.toByteArray())
      val nonce=id()
      val timestamp=System.currentTimeMillis()
      val encoded=b64(action.toByteArray())
      // IDs are UUIDs and the last two fields use only the Base64 alphabet.
      val message="""["genie-v1","POST","/api/","$xray","$nonce",$timestamp,"$encoded","$payload"]"""
      val signature=Signature.getInstance("SHA512withRSA/PSS").apply {
        initSign(store.getKey(signAlias,null) as PrivateKey)
        update(message.toByteArray())
      }.sign()
      JSONObject().put("v",1).put("xray",xray).put("requestId",nonce).put("timestamp",timestamp)
        .put("action",encoded).put("payload",payload).put("signature",b64(signature)).toString()
    }
    // Wrap only the account recovery key for the public key confirmed on both phones.
    AsyncFunction("wrapRecovery") { publicKey: String, code: String ->
      val target = KeyFactory.getInstance("RSA").generatePublic(
        X509EncodedKeySpec(bytes(publicKey))) as java.security.interfaces.RSAPublicKey
      require(target.modulus.bitLength() == 3072 && target.publicExponent == java.security.spec.RSAKeyGenParameterSpec.F4)
      val raw = bytes(code)
      require(raw.size == 32)
      try {
        val cipher = Cipher.getInstance("RSA/ECB/OAEPPadding")
        cipher.init(Cipher.ENCRYPT_MODE, target,
          OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA1, PSource.PSpecified.DEFAULT))
        b64(cipher.doFinal(raw))
      } finally { raw.fill(0) }
    }
    AsyncFunction("unwrapRecovery") { wrapped: String ->
      val raw = wrap(bytes(wrapped), false)
      try {
        require(raw.size == 32)
        b64(raw)
      } finally { raw.fill(0) }
    }
    AsyncFunction("seal") { aad:String, value:String ->
      val key=ByteArray(32).also { rng.nextBytes(it) }
      val iv=ByteArray(12).also { rng.nextBytes(it) }
      val cipher=Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.ENCRYPT_MODE,SecretKeySpec(key,"AES"),GCMParameterSpec(128,iv))
      cipher.updateAAD(aad.toByteArray())
      mapOf("iv" to b64(iv),"wrappedKey" to b64(wrap(key,true)),
        "ciphertext" to b64(cipher.doFinal(value.toByteArray())))
    }
    AsyncFunction("open") { aad:String, box:String ->
      val json=JSONObject(box)
      val key=wrap(bytes(json.getString("wrappedKey")),false)
      val cipher=Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.DECRYPT_MODE,SecretKeySpec(key,"AES"),GCMParameterSpec(128,bytes(json.getString("iv"))))
      cipher.updateAAD(aad.toByteArray())
      String(cipher.doFinal(bytes(json.getString("ciphertext"))),Charsets.UTF_8)
    }
    AsyncFunction("pack") { value:String ->
      val buffer=ByteArrayOutputStream()
      val raw=value.toByteArray()
      require(raw.size<=8000000)
      GZIPOutputStream(buffer).use { it.write(raw) }
      b64(buffer.toByteArray())
    }
    AsyncFunction("unpack") { value:String ->
      val buffer=ByteArrayOutputStream()
      GZIPInputStream(bytes(value).inputStream()).use { stream->
        val chunk=ByteArray(8192)
        while(true){
          val n=stream.read(chunk)
          if(n<0)break
          require(buffer.size()+n<=8000000)
          buffer.write(chunk,0,n)
        }
      }
      buffer.toString("UTF-8")
    }
  }
}
