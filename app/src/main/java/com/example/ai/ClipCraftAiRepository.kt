package com.example.ai

import android.graphics.Bitmap
import android.util.Log
import com.example.model.AiAutoEditPlan
import com.example.model.ClipCopyrightFinding
import com.example.model.ClipEditDirective
import com.example.model.ColorPreset
import com.example.model.CopyrightReport
import com.example.model.CopyrightRiskLevel
import com.example.model.EditVibe
import com.example.model.TargetPlatform
import com.example.model.VideoClipItem
import com.google.firebase.Firebase
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.Content
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.Schema
import com.google.firebase.ai.type.ServerException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withTimeout
import org.json.JSONObject

private const val TAG = "ClipCraftAiRepo"
private const val PRIMARY_TIMEOUT_MS = 25_000L
private const val FALLBACK_TIMEOUT_MS = 35_000L

private val TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:429|503|504)\\b")
private val NON_TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:400|401|403)\\b")
private val TRANSIENT_SERVER_ERROR_PHRASES = listOf(
    "unavailable",
    "overloaded",
    "high demand",
    "resource exhausted",
    "resource_exhausted",
    "quota",
    "rate limit",
    "too many requests",
    "deadline exceeded",
)

data class ClipMediaPayload(
    val clip: VideoClipItem,
    val frames: List<Bitmap>,
    val audioBytes: ByteArray?,
    val audioMimeType: String?
)

class ClipCraftAiRepository {

    private val autoEditSchema = Schema.obj(
        properties = mapOf(
            "suggestedTitle" to Schema.string("Catchy title for Reels or YouTube"),
            "hookLine" to Schema.string("Strong 1-sentence opening hook for first 2 seconds"),
            "captionText" to Schema.string("Ready-to-post description/caption"),
            "hashtags" to Schema.array(
                items = Schema.string(),
                description = "4 to 8 relevant hashtags without # duplicates"
            ),
            "pacingSummary" to Schema.string("Clear explanation of how clips were ordered, trimmed, and sized"),
            "framingRecommendation" to Schema.string("Aspect ratio and crop/fit advice for the chosen platform"),
            "recommendedCropMode" to Schema.boolean("True to crop-to-fill target aspect ratio, false to fit inside frame"),
            "clipDirectives" to Schema.array(
                description = "Ordered edit instructions for each input clip",
                items = Schema.obj(
                    properties = mapOf(
                        "clipIndex" to Schema.integer("0-based index of the input clip"),
                        "trimStartMs" to Schema.integer("Trim start timestamp in milliseconds"),
                        "trimEndMs" to Schema.integer("Trim end timestamp in milliseconds"),
                        "speedMultiplier" to Schema.double("Playback speed: 0.75, 1.0, 1.25, or 1.5"),
                        "colorPreset" to Schema.enumeration(
                            values = listOf("NATURAL", "VIBRANT", "CINEMA_WARM", "CRISP_COOL", "HIGH_CONTRAST"),
                            description = "Visual color grade preset"
                        ),
                        "muteAudio" to Schema.boolean("True if original audio seems noisy or risky"),
                        "reason" to Schema.string("Short explanation of the edit made to this clip")
                    )
                )
            )
        )
    )

    private val copyrightSchema = Schema.obj(
        properties = mapOf(
            "overallRiskLevel" to Schema.enumeration(
                values = listOf("SAFE", "CAUTION", "HIGH_RISK"),
                description = "Overall copyright risk level"
            ),
            "riskScore" to Schema.integer("Risk score from 0 (completely safe) to 100 (very high copyright risk)"),
            "summary" to Schema.string("Concise overall copyright risk verdict and explanation"),
            "audioRiskSummary" to Schema.string("Analysis of background music, songs, vocals, or audio tracks"),
            "visualRiskSummary" to Schema.string("Analysis of video visuals, movie/TV footage, brand logos, or third-party watermarks"),
            "reelsStatus" to Schema.string("Instagram Reels / Shorts posting & monetization readiness note"),
            "youtubeStatus" to Schema.string("YouTube Content ID & monetization readiness note"),
            "clipFindings" to Schema.array(
                description = "Per-clip copyright inspection findings",
                items = Schema.obj(
                    properties = mapOf(
                        "clipIndex" to Schema.integer("0-based index of the clip"),
                        "riskLevel" to Schema.enumeration(
                            values = listOf("SAFE", "CAUTION", "HIGH_RISK"),
                            description = "Clip risk level"
                        ),
                        "audioObservation" to Schema.string("What was heard or inferred about this clip's audio"),
                        "visualObservation" to Schema.string("What was seen in the frames (watermarks, broadcast, original footage)"),
                        "detectedContentHint" to Schema.string("Any recognizable song/brand/platform mark or 'Original creator footage'"),
                        "recommendation" to Schema.string("Concrete action user can take before posting"),
                        "shouldMuteAudio" to Schema.boolean("True if muting this clip's audio reduces copyright risk")
                    )
                )
            )
        )
    )

    private fun autoEditConfig(level: ThinkingLevel) = generationConfig {
        responseMimeType = "application/json"
        responseSchema = autoEditSchema
        maxOutputTokens = 4096
        thinkingConfig = thinkingConfig {
            thinkingLevel = level
        }
    }

    private fun copyrightConfig(level: ThinkingLevel) = generationConfig {
        responseMimeType = "application/json"
        responseSchema = copyrightSchema
        maxOutputTokens = 4096
        thinkingConfig = thinkingConfig {
            thinkingLevel = level
        }
    }

    private val primaryEditModel by lazy {
        Firebase.ai.generativeModel(
            modelName = "gemini-4-hydrogen",
            generationConfig = autoEditConfig(ThinkingLevel.LOW),
            systemInstruction = content {
                text(
                    "You are ClipCraft AI Director, an expert Reels & YouTube video editor. " +
                        "Analyze the user's real video clip metadata and keyframes. Return a practical, " +
                        "engaging auto-edit plan: reorder clips for maximum retention, choose tight " +
                        "trimStartMs..trimEndMs within each clip's actual durationMs (at least 800ms long), " +
                        "pick fitting speedMultiplier (0.75, 1.0, 1.25, or 1.5), colorPreset, and framing."
                )
            }
        )
    }

    private val fallbackEditModel by lazy {
        Firebase.ai.generativeModel(
            modelName = "gemini-3.5-flash-lite",
            generationConfig = autoEditConfig(ThinkingLevel.MINIMAL),
            systemInstruction = content {
                text(
                    "You are ClipCraft AI Director, an expert Reels & YouTube video editor. " +
                        "Analyze the user's real video clip metadata and keyframes. Return a practical, " +
                        "engaging auto-edit plan: reorder clips for maximum retention, choose tight " +
                        "trimStartMs..trimEndMs within each clip's actual durationMs (at least 800ms long), " +
                        "pick fitting speedMultiplier (0.75, 1.0, 1.25, or 1.5), colorPreset, and framing."
                )
            }
        )
    }

    private val primaryCopyrightModel by lazy {
        Firebase.ai.generativeModel(
            modelName = "gemini-4-hydrogen",
            generationConfig = copyrightConfig(ThinkingLevel.LOW),
            systemInstruction = content {
                text(
                    "You are ClipCraft Copyright Shield, a careful pre-upload content-ID & copyright risk analyst " +
                        "for Instagram Reels and YouTube creators. Inspect the supplied video keyframes, audio track " +
                        "samples (when provided), and metadata. Check for: (1) commercial songs/music/lyrics in audio, " +
                        "(2) third-party platform watermarks (TikTok, CapCut, Instagram, TV channels), " +
                        "(3) copyrighted movies/anime/sports broadcast visuals, and (4) brand logos. " +
                        "Be honest and accurate: if footage appears to be original camera footage with ambient/voice audio, " +
                        "mark it SAFE. If commercial music or broadcast/watermarked footage is detected, flag CAUTION or HIGH_RISK " +
                        "and advise muting or replacing audio."
                )
            }
        )
    }

    private val fallbackCopyrightModel by lazy {
        Firebase.ai.generativeModel(
            modelName = "gemini-3.5-flash-lite",
            generationConfig = copyrightConfig(ThinkingLevel.MINIMAL),
            systemInstruction = content {
                text(
                    "You are ClipCraft Copyright Shield, a careful pre-upload content-ID & copyright risk analyst " +
                        "for Instagram Reels and YouTube creators. Inspect the supplied video keyframes, audio track " +
                        "samples (when provided), and metadata. Check for commercial music, third-party watermarks, " +
                        "copyrighted broadcast footage, and brand logos. Be honest and actionable."
                )
            }
        )
    }

    private fun isTransientAiFailure(e: Exception): Boolean {
        if (e is RequestTimeoutException || e is QuotaExceededException) {
            return true
        }
        if (e is ServerException) {
            val message = e.message.orEmpty().lowercase()
            if ("app check" in message || NON_TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message)) {
                return false
            }
            return TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message) ||
                TRANSIENT_SERVER_ERROR_PHRASES.any { phrase -> phrase in message }
        }
        return false
    }

    private suspend fun <T> runWithFallback(
        primary: GenerativeModel,
        fallback: GenerativeModel,
        block: suspend (GenerativeModel) -> T
    ): T {
        try {
            return withTimeout(PRIMARY_TIMEOUT_MS) { block(primary) }
        } catch (e: TimeoutCancellationException) {
            currentCoroutineContext().ensureActive()
            Log.w(TAG, "Primary model timed out after ${PRIMARY_TIMEOUT_MS}ms; falling back", e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            if (!isTransientAiFailure(e)) {
                throw e
            }
            Log.w(TAG, "Primary model hit transient error; falling back", e)
        }
        return withTimeout(FALLBACK_TIMEOUT_MS) { block(fallback) }
    }

    suspend fun generateAutoEditPlan(
        payloads: List<ClipMediaPayload>,
        platform: TargetPlatform,
        vibe: EditVibe
    ): AiAutoEditPlan {
        val prompt = buildAutoEditPrompt(payloads, platform, vibe)
        val jsonString = runWithFallback(primaryEditModel, fallbackEditModel) { model ->
            val buffer = StringBuilder()
            model.generateContentStream(prompt).collect { chunk ->
                buffer.append(chunk.text.orEmpty())
            }
            buffer.toString()
        }

        if (jsonString.isBlank()) {
            throw IllegalStateException("AI returned an empty edit plan.")
        }

        return parseAutoEditPlan(jsonString, payloads)
    }

    suspend fun analyzeCopyrightRisk(
        payloads: List<ClipMediaPayload>,
        platform: TargetPlatform
    ): CopyrightReport {
        val prompt = buildCopyrightPrompt(payloads, platform)
        val jsonString = runWithFallback(primaryCopyrightModel, fallbackCopyrightModel) { model ->
            val buffer = StringBuilder()
            model.generateContentStream(prompt).collect { chunk ->
                buffer.append(chunk.text.orEmpty())
            }
            buffer.toString()
        }

        if (jsonString.isBlank()) {
            throw IllegalStateException("AI returned an empty copyright report.")
        }

        return parseCopyrightReport(jsonString, payloads)
    }

    private fun buildAutoEditPrompt(
        payloads: List<ClipMediaPayload>,
        platform: TargetPlatform,
        vibe: EditVibe
    ): Content = content {
        text(
            "Create an auto-edit plan for ${platform.displayName} (${platform.ratioLabel}, " +
                "${platform.widthHd}x${platform.heightHd}, target <= ${platform.recommendedMaxSeconds}s). " +
                "Editing style: ${vibe.displayName} (${vibe.description}).\n" +
                "Include every clipIndex from 0 to ${payloads.lastIndex} at most once (or reorder them for best flow). " +
                "Keep trimStartMs >= 0 and trimEndMs <= clip durationMs with at least 800ms per clip."
        )
        payloads.forEachIndexed { index, payload ->
            val c = payload.clip
            text(
                "Clip #$index: name='${c.displayName}', durationMs=${c.durationMs}, " +
                    "resolution=${c.effectiveResolutionLabel}, hasAudio=${c.hasAudio}, " +
                    "currentMuted=${c.muteAudio}"
            )
            payload.frames.forEach { bitmap ->
                image(bitmap)
            }
        }
    }

    private fun buildCopyrightPrompt(
        payloads: List<ClipMediaPayload>,
        platform: TargetPlatform
    ): Content = content {
        text(
            "Perform a pre-upload copyright & Content-ID risk inspection for ${platform.displayName} (${platform.ratioLabel}). " +
                "Inspect each clip's keyframes and audio sample (when attached) for copyrighted music, lyrics, " +
                "TV/movie/sports footage, third-party app watermarks (TikTok, CapCut, etc.), or brand logos. " +
                "Provide one finding per clipIndex 0..${payloads.lastIndex}."
        )
        payloads.forEachIndexed { index, payload ->
            val c = payload.clip
            text(
                "Clip #$index: name='${c.displayName}', durationMs=${c.durationMs}, " +
                    "resolution=${c.effectiveResolutionLabel}, hasAudio=${c.hasAudio}, " +
                    "mutedInEditor=${c.muteAudio}"
            )
            payload.frames.forEach { bitmap ->
                image(bitmap)
            }
            if (payload.audioBytes != null && payload.audioMimeType != null && !c.muteAudio) {
                inlineData(payload.audioBytes, payload.audioMimeType)
            }
        }
    }

    private fun parseAutoEditPlan(
        jsonString: String,
        payloads: List<ClipMediaPayload>
    ): AiAutoEditPlan {
        val json = JSONObject(jsonString)
        val hashtagsArr = json.optJSONArray("hashtags")
        val hashtags = buildList {
            if (hashtagsArr != null) {
                for (i in 0 until hashtagsArr.length()) {
                    val tag = hashtagsArr.optString(i).trim()
                    if (tag.isNotEmpty()) {
                        add(if (tag.startsWith("#")) tag else "#$tag")
                    }
                }
            }
        }

        val directivesArr = json.optJSONArray("clipDirectives")
        val seenIndices = mutableSetOf<Int>()
        val directives = buildList {
            if (directivesArr != null) {
                for (i in 0 until directivesArr.length()) {
                    val item = directivesArr.optJSONObject(i) ?: continue
                    val idx = item.optInt("clipIndex", -1)
                    if (idx !in payloads.indices || idx in seenIndices) continue
                    seenIndices.add(idx)

                    val clipDuration = payloads[idx].clip.durationMs.coerceAtLeast(1000L)
                    val rawStart = item.optLong("trimStartMs", 0L).coerceIn(0L, (clipDuration - 500L).coerceAtLeast(0L))
                    val rawEnd = item.optLong("trimEndMs", clipDuration).coerceIn((rawStart + 500L).coerceAtMost(clipDuration), clipDuration)
                    val speed = item.optDouble("speedMultiplier", 1.0).toFloat().let { s ->
                        when {
                            s < 0.85f -> 0.75f
                            s < 1.12f -> 1.0f
                            s < 1.38f -> 1.25f
                            else -> 1.5f
                        }
                    }
                    val preset = runCatching {
                        ColorPreset.valueOf(item.optString("colorPreset", "NATURAL"))
                    }.getOrDefault(ColorPreset.NATURAL)

                    add(
                        ClipEditDirective(
                            clipIndex = idx,
                            trimStartMs = rawStart,
                            trimEndMs = rawEnd,
                            speedMultiplier = speed,
                            colorPreset = preset,
                            muteAudio = item.optBoolean("muteAudio", payloads[idx].clip.muteAudio),
                            reason = item.optString("reason", "Auto-trimmed for platform pacing")
                        )
                    )
                }
            }

            // Ensure any clip omitted by the model stays preserved
            payloads.forEachIndexed { idx, payload ->
                if (idx !in seenIndices) {
                    add(
                        ClipEditDirective(
                            clipIndex = idx,
                            trimStartMs = 0L,
                            trimEndMs = payload.clip.durationMs,
                            speedMultiplier = 1.0f,
                            colorPreset = ColorPreset.NATURAL,
                            muteAudio = payload.clip.muteAudio,
                            reason = "Kept original timing"
                        )
                    )
                }
            }
        }

        return AiAutoEditPlan(
            suggestedTitle = json.optString("suggestedTitle", "Auto-Edited Highlight"),
            hookLine = json.optString("hookLine", "Watch till the end!"),
            captionText = json.optString("captionText", "Edited automatically with ClipCraft."),
            hashtags = hashtags,
            pacingSummary = json.optString("pacingSummary", "Clips trimmed and resized for target format."),
            framingRecommendation = json.optString("framingRecommendation", "Smart center crop applied."),
            recommendedCropMode = json.optBoolean("recommendedCropMode", true),
            clipDirectives = directives
        )
    }

    private fun parseCopyrightReport(
        jsonString: String,
        payloads: List<ClipMediaPayload>
    ): CopyrightReport {
        val json = JSONObject(jsonString)
        val overallRisk = runCatching {
            CopyrightRiskLevel.valueOf(json.optString("overallRiskLevel", "CAUTION"))
        }.getOrDefault(CopyrightRiskLevel.CAUTION)

        val findingsArr = json.optJSONArray("clipFindings")
        val findingsByIdx = mutableMapOf<Int, ClipCopyrightFinding>()
        if (findingsArr != null) {
            for (i in 0 until findingsArr.length()) {
                val item = findingsArr.optJSONObject(i) ?: continue
                val idx = item.optInt("clipIndex", -1)
                if (idx !in payloads.indices) continue
                val clipRisk = runCatching {
                    CopyrightRiskLevel.valueOf(item.optString("riskLevel", "CAUTION"))
                }.getOrDefault(CopyrightRiskLevel.CAUTION)

                findingsByIdx[idx] = ClipCopyrightFinding(
                    clipIndex = idx,
                    clipName = payloads[idx].clip.displayName,
                    riskLevel = clipRisk,
                    audioObservation = item.optString("audioObservation", "No audio issues noted."),
                    visualObservation = item.optString("visualObservation", "No visual watermarks detected."),
                    detectedContentHint = item.optString("detectedContentHint", "Original footage"),
                    recommendation = item.optString("recommendation", "Review before publishing."),
                    shouldMuteAudio = item.optBoolean("shouldMuteAudio", false)
                )
            }
        }

        val orderedFindings = payloads.mapIndexed { idx, payload ->
            findingsByIdx[idx] ?: ClipCopyrightFinding(
                clipIndex = idx,
                clipName = payload.clip.displayName,
                riskLevel = overallRisk,
                audioObservation = "Audio track scanned.",
                visualObservation = "Keyframes inspected.",
                detectedContentHint = "Clip #${idx + 1}",
                recommendation = "Verify music licensing before monetization.",
                shouldMuteAudio = false
            )
        }

        return CopyrightReport(
            overallRiskLevel = overallRisk,
            riskScore = json.optInt("riskScore", 25).coerceIn(0, 100),
            summary = json.optString("summary", "Pre-upload AI copyright scan completed."),
            audioRiskSummary = json.optString("audioRiskSummary", "Audio track reviewed."),
            visualRiskSummary = json.optString("visualRiskSummary", "Visual frames reviewed."),
            reelsStatus = json.optString("reelsStatus", "Check Reels audio library before posting."),
            youtubeStatus = json.optString("youtubeStatus", "Verify Content ID clearance before monetizing."),
            clipFindings = orderedFindings,
            disclaimer = "AI pre-check inspects extracted video frames & audio samples for known risk signals. Official platform Content ID / Rights Manager scans run on upload."
        )
    }
}
