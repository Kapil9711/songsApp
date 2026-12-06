package expo.modules.audioeffects

import android.media.audiofx.DynamicsProcessing
import android.media.audiofx.EnvironmentalReverb
import android.media.audiofx.Equalizer
import android.media.audiofx.PresetReverb
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt

class AudioEffectsModule : Module() {
  private val mainHandler = Handler(Looper.getMainLooper())

  // Equalizer engines (DynamicsProcessing preferred on Android 9+/16; legacy Equalizer fallback)
  private var dynamicsProcessing: DynamicsProcessing? = null
  private var equalizer: Equalizer? = null
  private var attachedEqSessionId: Int = -1

  // Auxiliary reverb engines (must be on session 0 + attached via ExoPlayer.setAuxEffectInfo)
  private var envReverb: EnvironmentalReverb? = null
  private var presetReverb: PresetReverb? = null
  private var reverbSessionId: Int = -1

  private fun <T> runOnMainSync(block: () -> T): T? {
    if (Looper.myLooper() == Looper.getMainLooper()) {
      return try {
        block()
      } catch (_: Throwable) {
        null
      }
    }
    var result: T? = null
    val latch = CountDownLatch(1)
    mainHandler.post {
      try {
        result = block()
      } catch (_: Throwable) {
      } finally {
        latch.countDown()
      }
    }
    latch.await(500, TimeUnit.MILLISECONDS)
    return result
  }

  private fun getActiveExoPlayer(): Any? {
    return try {
      val reactContext: Any = appContext.reactContext ?: return null
      val getCatalyst = reactContext.javaClass.getMethod("getCatalystInstance")
      val catalyst = getCatalyst.invoke(reactContext) ?: return null
      val getNativeModule = catalyst.javaClass.getMethod("getNativeModule", String::class.java)
      val trackPlayerModule: Any = getNativeModule.invoke(catalyst, "TrackPlayer") ?: return null

      val remoteCommandsField = trackPlayerModule.javaClass.getDeclaredField("remoteCommands")
      remoteCommandsField.isAccessible = true
      val remoteCommands: Any = remoteCommandsField.get(trackPlayerModule) ?: return null

      val targetField = remoteCommands.javaClass.getDeclaredField("target")
      targetField.isAccessible = true
      val target: Any = targetField.get(remoteCommands) ?: return null

      val serviceField = target.javaClass.getDeclaredField("service")
      serviceField.isAccessible = true
      val service: Any = serviceField.get(target) ?: return null

      val exoPlayerField = service.javaClass.getDeclaredField("exoPlayer")
      exoPlayerField.isAccessible = true
      exoPlayerField.get(service)
    } catch (_: Throwable) {
      null
    }
  }

  private fun getActiveAudioSessionId(): Int {
    // 1. Try TrackPlayerPlaybackService.Companion.currentAudioSessionId
    val companionSessionId = try {
      val serviceClass = Class.forName(
        "com.doublesymmetry.trackplayer.TrackPlayerPlaybackService",
      )
      val companionField = serviceClass.getDeclaredField("Companion")
      val companion = companionField.get(null)
      val getter = companion.javaClass.getMethod("getCurrentAudioSessionId")
      getter.invoke(companion) as? Int ?: 0
    } catch (_: Throwable) {
      0
    }

    if (companionSessionId > 0) return companionSessionId

    // 2. Fallback: read exoPlayer.audioSessionId directly on main thread
    return runOnMainSync {
      val exo = getActiveExoPlayer() ?: return@runOnMainSync 0
      val getSession = exo.javaClass.getMethod("getAudioSessionId")
      (getSession.invoke(exo) as? Int) ?: 0
    } ?: 0
  }

  private fun setExoPlayerAuxEffect(effectId: Int, sendLevel: Float): Boolean {
    // 1. Direct call via TrackPlayerPlaybackService.Companion (works in RN Bridgeless Mode)
    val directOk = try {
      val serviceClass = Class.forName(
        "com.doublesymmetry.trackplayer.TrackPlayerPlaybackService",
      )
      val companionField = serviceClass.getDeclaredField("Companion")
      val companion = companionField.get(null)
      val setter = companion.javaClass.getMethod(
        "setAuxEffectInfo",
        Int::class.javaPrimitiveType,
        Float::class.javaPrimitiveType,
      )
      (setter.invoke(companion, effectId, sendLevel) as? Boolean) == true
    } catch (e: Throwable) {
      Log.w("AudioEffects", "Companion.setAuxEffectInfo failed: ${e.message}")
      false
    }

    if (directOk) {
      Log.d("AudioEffects", "setAuxEffectInfo applied (effectId=$effectId, sendLevel=$sendLevel)")
      return true
    }

    // 2. Fallback via catalystInstance
    return runOnMainSync {
      val exo = getActiveExoPlayer() ?: return@runOnMainSync false
      val auxClass = Class.forName("androidx.media3.common.AuxEffectInfo")
      val ctor = auxClass.getConstructor(Int::class.javaPrimitiveType, Float::class.javaPrimitiveType)
      val auxInfo = ctor.newInstance(effectId, sendLevel)
      val setAux = exo.javaClass.getMethod("setAuxEffectInfo", auxClass)
      setAux.invoke(exo, auxInfo)
      true
    } ?: false
  }

  private fun releaseEq() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      try {
        dynamicsProcessing?.release()
      } catch (_: Throwable) {
      } finally {
        dynamicsProcessing = null
      }
    }
    try {
      equalizer?.release()
    } catch (_: Throwable) {
    } finally {
      equalizer = null
    }
    attachedEqSessionId = -1
  }

  private fun ensureDynamicsProcessing(sessionId: Int): DynamicsProcessing? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return null
    if (dynamicsProcessing != null && attachedEqSessionId == sessionId) {
      return dynamicsProcessing
    }
    releaseEq()

    return try {
      val cutoffFreqs = floatArrayOf(115f, 450f, 1800f, 7000f, 20000f)
      val builder = DynamicsProcessing.Config.Builder(
        DynamicsProcessing.VARIANT_FAVOR_FREQUENCY_RESOLUTION,
        2,
        true,
        cutoffFreqs.size,
        false,
        0,
        false,
        0,
        false,
      )
      val eqConfig = DynamicsProcessing.Eq(true, true, cutoffFreqs.size)
      for (i in cutoffFreqs.indices) {
        val band = DynamicsProcessing.EqBand(true, cutoffFreqs[i], 0f)
        eqConfig.setBand(i, band)
      }
      builder.setPreEqAllChannelsTo(eqConfig)
      val config = builder.build()

      DynamicsProcessing(1000, sessionId, config).also {
        dynamicsProcessing = it
        attachedEqSessionId = sessionId
        Log.d("AudioEffects", "DynamicsProcessing attached (session=$sessionId)")
      }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "DynamicsProcessing init failed (session=$sessionId): ${e.message}")
      null
    }
  }

  private fun ensureEqualizer(sessionId: Int): Equalizer? {
    if (equalizer != null && attachedEqSessionId == sessionId) {
      return equalizer
    }
    releaseEq()

    return try {
      Equalizer(1000, sessionId).also {
        equalizer = it
        attachedEqSessionId = sessionId
        Log.d("AudioEffects", "Legacy Equalizer attached (session=$sessionId)")
      }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "Equalizer init failed (session=$sessionId): ${e.message}")
      null
    }
  }

  private fun ensurePresetReverb(): PresetReverb? {
    if (presetReverb != null && reverbSessionId == 0) {
      return presetReverb
    }
    try {
      presetReverb?.release()
    } catch (_: Throwable) {
    } finally {
      presetReverb = null
    }

    // Auxiliary effects MUST be created on session 0 and routed via ExoPlayer.setAuxEffectInfo
    return try {
      PresetReverb(1000, 0).also {
        presetReverb = it
        reverbSessionId = 0
        Log.d("AudioEffects", "PresetReverb attached on session=0 (id=${it.id})")
      }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "PresetReverb init failed: ${e.message}")
      null
    }
  }

  private fun ensureEnvReverb(): EnvironmentalReverb? {
    if (envReverb != null && reverbSessionId == 0) {
      return envReverb
    }
    try {
      envReverb?.release()
    } catch (_: Throwable) {
    } finally {
      envReverb = null
    }

    return try {
      EnvironmentalReverb(1000, 0).also {
        envReverb = it
        reverbSessionId = 0
        Log.d("AudioEffects", "EnvironmentalReverb attached on session=0 (id=${it.id})")
      }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "EnvironmentalReverb init failed: ${e.message}")
      null
    }
  }

  private fun releaseEffects() {
    releaseEq()

    try {
      envReverb?.release()
    } catch (_: Throwable) {
    } finally {
      envReverb = null
    }

    try {
      presetReverb?.release()
    } catch (_: Throwable) {
    } finally {
      presetReverb = null
      reverbSessionId = -1
    }
  }

  override fun definition() = ModuleDefinition {
    Name("AudioEffects")

    AsyncFunction("setEqualizer") { enabled: Boolean, bandsDb: List<Double> ->
      val sessionId = getActiveAudioSessionId()
      if (sessionId <= 0) {
        Log.d("AudioEffects", "setEqualizer skipped: no active audioSessionId")
        return@AsyncFunction false
      }

      // Prefer DynamicsProcessing on Android 9+ (works reliably on Android 16 / Moto Edge 50 Neo)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        val dp = ensureDynamicsProcessing(sessionId)
        if (dp != null) {
          try {
            dp.enabled = enabled
            if (enabled && bandsDb.isNotEmpty()) {
              val cutoffFreqs = floatArrayOf(115f, 450f, 1800f, 7000f, 20000f)
              val eqConfig = DynamicsProcessing.Eq(true, true, cutoffFreqs.size)
              for (i in cutoffFreqs.indices) {
                val db = bandsDb.getOrElse(i) { bandsDb.last() }.toFloat().coerceIn(-15f, 15f)
                eqConfig.setBand(i, DynamicsProcessing.EqBand(true, cutoffFreqs[i], db))
              }
              dp.setPreEqAllChannelsTo(eqConfig)
            }
            return@AsyncFunction true
          } catch (e: Throwable) {
            Log.w("AudioEffects", "DynamicsProcessing apply failed, falling back: ${e.message}")
            releaseEq()
          }
        }
      }

      // Fallback to legacy Equalizer
      val eq = ensureEqualizer(sessionId) ?: return@AsyncFunction false
      return@AsyncFunction try {
        eq.enabled = enabled
        if (enabled && bandsDb.isNotEmpty()) {
          val numBands = eq.numberOfBands.toInt()
          val levelRange = eq.bandLevelRange
          val minLevel = levelRange[0].toInt()
          val maxLevel = levelRange[1].toInt()

          for (i in 0 until numBands) {
            val db = bandsDb.getOrElse(i) { bandsDb.last() }
            val millibels = (db * 100.0).roundToInt().coerceIn(minLevel, maxLevel)
            eq.setBandLevel(i.toShort(), millibels.toShort())
          }
        }
        true
      } catch (e: Throwable) {
        Log.w("AudioEffects", "setEqualizer failed: ${e.message}")
        false
      }
    }

    AsyncFunction("setReverb") { percent: Int ->
      val clamped = percent.coerceIn(0, 100)

      // 1. Prefer ExoPlayer PCM ReverbAudioProcessor (HAL-independent, works on Android 16 / Moto Edge 50 Neo)
      val pcmOk = try {
        val serviceClass = Class.forName(
          "com.doublesymmetry.trackplayer.TrackPlayerPlaybackService",
        )
        val companionField = serviceClass.getDeclaredField("Companion")
        val companion = companionField.get(null)
        val setter = companion.javaClass.getMethod(
          "setReverbPercent",
          Int::class.javaPrimitiveType,
        )
        (setter.invoke(companion, clamped) as? Boolean) == true
      } catch (e: Throwable) {
        Log.w("AudioEffects", "PCM reverb failed, falling back to Android AudioEffect: ${e.message}")
        false
      }
      if (pcmOk) {
        return@AsyncFunction true
      }

      if (clamped == 0) {
        setExoPlayerAuxEffect(0, 0f)
        try {
          presetReverb?.enabled = false
          envReverb?.enabled = false
        } catch (_: Throwable) {
        }
        return@AsyncFunction true
      }

      val sendLevel = (clamped / 100f).coerceIn(0f, 1f)

      // Prefer PresetReverb on session 0 + ExoPlayer.setAuxEffectInfo (most reliable across OEM HALs)
      val presetRev = ensurePresetReverb()
      if (presetRev != null) {
        try {
          val preset = when {
            clamped <= 20 -> PresetReverb.PRESET_SMALLROOM
            clamped <= 40 -> PresetReverb.PRESET_MEDIUMROOM
            clamped <= 60 -> PresetReverb.PRESET_LARGEROOM
            clamped <= 80 -> PresetReverb.PRESET_MEDIUMHALL
            else -> PresetReverb.PRESET_LARGEHALL
          }
          presetRev.preset = preset
          presetRev.enabled = true
          if (setExoPlayerAuxEffect(presetRev.id, sendLevel)) {
            return@AsyncFunction true
          }
        } catch (e: Throwable) {
          Log.w("AudioEffects", "PresetReverb apply failed: ${e.message}")
        }
      }

      // Fallback to EnvironmentalReverb on session 0 + ExoPlayer.setAuxEffectInfo
      val env = ensureEnvReverb() ?: return@AsyncFunction false
      return@AsyncFunction try {
        env.roomLevel = (-1800 + clamped * 16).coerceIn(-9000, 0).toShort()
        env.roomHFLevel = (-1000 + clamped * 8).coerceIn(-9000, 0).toShort()
        env.decayTime = 450 + clamped * 25
        env.reverbLevel = (-1500 + clamped * 15).coerceIn(-9000, 2000).toShort()
        env.reverbDelay = 12 + (clamped / 4)
        env.diffusion = (500 + clamped * 5).coerceIn(0, 1000).toShort()
        env.density = (500 + clamped * 5).coerceIn(0, 1000).toShort()
        env.enabled = true
        setExoPlayerAuxEffect(env.id, sendLevel)
      } catch (e: Throwable) {
        Log.w("AudioEffects", "EnvironmentalReverb apply failed: ${e.message}")
        false
      }
    }

    OnDestroy {
      releaseEffects()
    }
  }
}
