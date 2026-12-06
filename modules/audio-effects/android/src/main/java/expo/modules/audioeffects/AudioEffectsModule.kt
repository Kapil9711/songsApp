package expo.modules.audioeffects

import android.media.audiofx.EnvironmentalReverb
import android.media.audiofx.Equalizer
import android.media.audiofx.PresetReverb
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.roundToInt

class AudioEffectsModule : Module() {
  private var equalizer: Equalizer? = null
  private var envReverb: EnvironmentalReverb? = null
  private var presetReverb: PresetReverb? = null
  private var attachedEqSessionId: Int = -1
  private var attachedReverbSessionId: Int = -1

  private fun getActiveAudioSessionId(): Int {
    return try {
      val serviceClass = Class.forName(
        "com.doublesymmetry.trackplayer.TrackPlayerPlaybackService",
      )
      val companionField = serviceClass.getDeclaredField("Companion")
      val companion = companionField.get(null)
      val getter = companion.javaClass.getMethod("getCurrentAudioSessionId")
      val sessionId = getter.invoke(companion) as? Int ?: 0
      sessionId
    } catch (_: Throwable) {
      0
    }
  }

  private fun ensureEqualizer(sessionId: Int): Equalizer? {
    if (equalizer != null && attachedEqSessionId == sessionId) {
      return equalizer
    }
    try {
      equalizer?.release()
    } catch (_: Throwable) {
    } finally {
      equalizer = null
      attachedEqSessionId = -1
    }

    return try {
      Equalizer(0, sessionId).also {
        equalizer = it
        attachedEqSessionId = sessionId
      }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "Equalizer init failed (session=$sessionId): ${e.message}")
      null
    }
  }

  private fun ensureEnvReverb(sessionId: Int): EnvironmentalReverb? {
    if (envReverb != null && attachedReverbSessionId == sessionId) {
      return envReverb
    }
    try {
      envReverb?.release()
    } catch (_: Throwable) {
    } finally {
      envReverb = null
    }

    return try {
      EnvironmentalReverb(0, sessionId).also {
        envReverb = it
        attachedReverbSessionId = sessionId
      }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "EnvironmentalReverb init failed (session=$sessionId): ${e.message}")
      null
    }
  }

  private fun ensurePresetReverb(sessionId: Int): PresetReverb? {
    if (presetReverb != null && attachedReverbSessionId == sessionId) {
      return presetReverb
    }
    try {
      presetReverb?.release()
    } catch (_: Throwable) {
    } finally {
      presetReverb = null
    }

    return try {
      PresetReverb(0, sessionId).also {
        presetReverb = it
        attachedReverbSessionId = sessionId
      }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "PresetReverb init failed (session=$sessionId): ${e.message}")
      null
    }
  }

  private fun releaseEffects() {
    try {
      equalizer?.release()
    } catch (_: Throwable) {
    } finally {
      equalizer = null
      attachedEqSessionId = -1
    }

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
      attachedReverbSessionId = -1
    }
  }

  override fun definition() = ModuleDefinition {
    Name("AudioEffects")

    AsyncFunction("setEqualizer") { enabled: Boolean, bandsDb: List<Double> ->
      val sessionId = getActiveAudioSessionId()
      if (sessionId <= 0) return@AsyncFunction false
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
      val sessionId = getActiveAudioSessionId()
      if (sessionId <= 0) return@AsyncFunction false
      val clamped = percent.coerceIn(0, 100)

      val env = ensureEnvReverb(sessionId)
      if (env != null) {
        return@AsyncFunction try {
          if (clamped == 0) {
            env.enabled = false
          } else {
            env.roomLevel = (-1800 + clamped * 16).coerceIn(-9000, 0).toShort()
            env.roomHFLevel = (-1000 + clamped * 8).coerceIn(-9000, 0).toShort()
            env.decayTime = 450 + clamped * 25
            env.reverbLevel = (-1500 + clamped * 15).coerceIn(-9000, 2000).toShort()
            env.reverbDelay = 12 + (clamped / 4)
            env.diffusion = (500 + clamped * 5).coerceIn(0, 1000).toShort()
            env.density = (500 + clamped * 5).coerceIn(0, 1000).toShort()
            env.enabled = true
          }
          true
        } catch (e: Throwable) {
          Log.w("AudioEffects", "EnvironmentalReverb apply failed: ${e.message}")
          false
        }
      }

      val presetRev = ensurePresetReverb(sessionId) ?: return@AsyncFunction false
      return@AsyncFunction try {
        if (clamped == 0) {
          presetRev.preset = PresetReverb.PRESET_NONE
          presetRev.enabled = false
        } else {
          val preset = when {
            clamped <= 20 -> PresetReverb.PRESET_SMALLROOM
            clamped <= 40 -> PresetReverb.PRESET_MEDIUMROOM
            clamped <= 60 -> PresetReverb.PRESET_LARGEROOM
            clamped <= 80 -> PresetReverb.PRESET_MEDIUMHALL
            else -> PresetReverb.PRESET_LARGEHALL
          }
          presetRev.preset = preset
          presetRev.enabled = true
        }
        true
      } catch (e: Throwable) {
        Log.w("AudioEffects", "PresetReverb apply failed: ${e.message}")
        false
      }
    }

    OnDestroy {
      releaseEffects()
    }
  }
}
