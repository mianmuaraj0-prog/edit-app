package com.example.model

enum class TargetPlatform(
    val displayName: String,
    val shortLabel: String,
    val ratioLabel: String,
    val aspectRatio: Float,
    val widthHd: Int,
    val heightHd: Int,
    val widthFast: Int,
    val heightFast: Int,
    val recommendedMaxSeconds: Int,
    val platformHint: String
) {
    REELS(
        displayName = "Instagram Reels",
        shortLabel = "Reels",
        ratioLabel = "9:16",
        aspectRatio = 9f / 16f,
        widthHd = 1080,
        heightHd = 1920,
        widthFast = 720,
        heightFast = 1280,
        recommendedMaxSeconds = 60,
        platformHint = "Vertical full-screen, snappy 1.5-3s cuts & strong 2s hook"
    ),
    YOUTUBE(
        displayName = "YouTube Video",
        shortLabel = "YouTube",
        ratioLabel = "16:9",
        aspectRatio = 16f / 9f,
        widthHd = 1920,
        heightHd = 1080,
        widthFast = 1280,
        heightFast = 720,
        recommendedMaxSeconds = 600,
        platformHint = "Widescreen landscape, balanced pacing & clean story arc"
    ),
    SHORTS(
        displayName = "YouTube Shorts",
        shortLabel = "Shorts",
        ratioLabel = "9:16",
        aspectRatio = 9f / 16f,
        widthHd = 1080,
        heightHd = 1920,
        widthFast = 720,
        heightFast = 1280,
        recommendedMaxSeconds = 58,
        platformHint = "Under 60s vertical loop with punchy pacing & clear audio"
    ),
    SQUARE(
        displayName = "Feed Square",
        shortLabel = "Square",
        ratioLabel = "1:1",
        aspectRatio = 1f,
        widthHd = 1080,
        heightHd = 1080,
        widthFast = 720,
        heightFast = 720,
        recommendedMaxSeconds = 90,
        platformHint = "Balanced 1:1 framing for feeds & cross-posting"
    );

    fun targetWidth(highQuality: Boolean): Int = if (highQuality) widthHd else widthFast
    fun targetHeight(highQuality: Boolean): Int = if (highQuality) heightHd else heightFast
}

enum class EditVibe(
    val displayName: String,
    val description: String
) {
    VIRAL_PACE("Viral Pace", "Fast hooks, tight cuts, dynamic punch"),
    CINEMATIC("Cinematic", "Smooth holds, warm tones, visual flow"),
    CLEAN_VLOG("Clean Vlog", "Natural rhythm, clear speech, minimal cuts"),
    HIGHLIGHT("Montage", "Best moments stitched tightly in sequence")
}

enum class ColorPreset(val displayName: String) {
    NATURAL("Natural"),
    VIBRANT("Vibrant"),
    CINEMA_WARM("Cinema Warm"),
    CRISP_COOL("Crisp Cool"),
    HIGH_CONTRAST("Punchy")
}

enum class CopyrightRiskLevel(val label: String) {
    SAFE("Safe"),
    CAUTION("Caution"),
    HIGH_RISK("High Risk")
}

data class VideoClipItem(
    val id: String,
    val uriString: String,
    val displayName: String,
    val durationMs: Long,
    val width: Int,
    val height: Int,
    val rotationDegrees: Int,
    val hasAudio: Boolean,
    val bitrateBps: Long,
    val fileSizeBytes: Long,
    val thumbnailPath: String?,
    val trimStartMs: Long = 0L,
    val trimEndMs: Long = durationMs,
    val speedMultiplier: Float = 1.0f,
    val muteAudio: Boolean = false,
    val colorPreset: ColorPreset = ColorPreset.NATURAL,
    val aiNote: String? = null
) {
    val effectiveDurationMs: Long
        get() = ((trimEndMs - trimStartMs).coerceAtLeast(300L) / speedMultiplier).toLong()

    val effectiveResolutionLabel: String
        get() {
            val isRotated = rotationDegrees == 90 || rotationDegrees == 270
            val w = if (isRotated) height else width
            val h = if (isRotated) width else height
            return "${w}×${h}"
        }
}

data class ClipEditDirective(
    val clipIndex: Int,
    val trimStartMs: Long,
    val trimEndMs: Long,
    val speedMultiplier: Float,
    val colorPreset: ColorPreset,
    val muteAudio: Boolean,
    val reason: String
)

data class AiAutoEditPlan(
    val suggestedTitle: String,
    val hookLine: String,
    val captionText: String,
    val hashtags: List<String>,
    val pacingSummary: String,
    val framingRecommendation: String,
    val recommendedCropMode: Boolean,
    val clipDirectives: List<ClipEditDirective>
)

data class ClipCopyrightFinding(
    val clipIndex: Int,
    val clipName: String,
    val riskLevel: CopyrightRiskLevel,
    val audioObservation: String,
    val visualObservation: String,
    val detectedContentHint: String,
    val recommendation: String,
    val shouldMuteAudio: Boolean
)

data class CopyrightReport(
    val overallRiskLevel: CopyrightRiskLevel,
    val riskScore: Int,
    val summary: String,
    val audioRiskSummary: String,
    val visualRiskSummary: String,
    val reelsStatus: String,
    val youtubeStatus: String,
    val clipFindings: List<ClipCopyrightFinding>,
    val disclaimer: String,
    val scannedAtMs: Long = System.currentTimeMillis()
)

sealed interface AiTaskState<out T> {
    data object Idle : AiTaskState<Nothing>
    data class Loading(val statusMessage: String) : AiTaskState<Nothing>
    data class Success<T>(val data: T) : AiTaskState<T>
    data class Error(val message: String) : AiTaskState<Nothing>
}

sealed interface ExportProgressState {
    data object Idle : ExportProgressState
    data class Exporting(
        val progressPercent: Int,
        val stageLabel: String
    ) : ExportProgressState
    data class Completed(
        val outputFilePath: String,
        val mediaStoreUri: String?,
        val fileSizeBytes: Long,
        val durationMs: Long,
        val width: Int,
        val height: Int
    ) : ExportProgressState
    data class Failed(val message: String) : ExportProgressState
}
