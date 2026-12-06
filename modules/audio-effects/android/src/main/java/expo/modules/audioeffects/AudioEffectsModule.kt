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

  private fun ensureEqualizer(): Equalizer? {
    if (equalizer != null) return equalizer
    return try {
      Equalizer(0, 0).also { equalizer = it }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "Equalizer init failed: ${e.message}")
      null
    }
  }

  private fun ensureEnvReverb(): EnvironmentalReverb? {
    if (envReverb != null) return envReverb
    return try {
      EnvironmentalReverb(0, 0).also { envReverb = it }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "EnvironmentalReverb init failed: ${e.message}")
      null
    }
  }

  private fun ensurePresetReverb(): PresetReverb? {
    if (presetReverb != null) return presetReverb
    return try {
      PresetReverb(0, 0).also { presetReverb = it }
    } catch (e: Throwable) {
      Log.w("AudioEffects", "PresetReverb init failed: ${e.message}")
      null
    }
  }

  private fun releaseEffects() {
    try {
      equalizer?.release()
    } catch (_: Throwable) {
    } finally {
      equalizer = null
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
    }
  }

  override fun definition() = ModuleDefinition {
    Name("AudioEffects")

    AsyncFunction("setEqualizer") { enabled: Boolean, bandsDb: List<Double> ->
      val eq = ensureEqualizer() ?: return@AsyncFunction false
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

      // Prefer EnvironmentalReverb on session 0 (PresetReverb is aux-only on many devices).
      val env = ensureEnvReverb()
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

      val presetRev = ensurePresetReverb() ?: return@AsyncFunction false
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
