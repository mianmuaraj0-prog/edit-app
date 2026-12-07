package com.example.viewmodel

import android.app.Application
import android.net.Uri
import android.util.Log
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.ai.ClipCraftAiRepository
import com.example.data.ClipCraftDatabase
import com.example.data.ProjectEntity
import com.example.data.ProjectRepository
import com.example.media.MediaEngine
import com.example.model.AiAutoEditPlan
import com.example.model.AiTaskState
import com.example.model.ColorPreset
import com.example.model.CopyrightReport
import com.example.model.CopyrightRiskLevel
import com.example.model.EditVibe
import com.example.model.ExportProgressState
import com.example.model.TargetPlatform
import com.example.model.VideoClipItem
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.File

private const val TAG = "ClipCraftViewModel"

data class StudioUiState(
    val clips: List<VideoClipItem> = emptyList(),
    val selectedClipId: String? = null,
    val targetPlatform: TargetPlatform = TargetPlatform.REELS,
    val editVibe: EditVibe = EditVibe.VIRAL_PACE,
    val highQuality: Boolean = true,
    val cropToFill: Boolean = true,
    val isImportingClips: Boolean = false,
    val aiEditState: AiTaskState<AiAutoEditPlan> = AiTaskState.Idle,
    val copyrightState: AiTaskState<CopyrightReport> = AiTaskState.Idle,
    val exportState: ExportProgressState = ExportProgressState.Idle,
    val statusMessage: String? = null
) {
    val totalOutputDurationMs: Long
        get() = clips.sumOf { it.effectiveDurationMs }

    val selectedClip: VideoClipItem?
        get() = clips.firstOrNull { it.id == selectedClipId } ?: clips.firstOrNull()
}

class ClipCraftViewModel(application: Application) : AndroidViewModel(application) {

    private val mediaEngine = MediaEngine(application.applicationContext)
    private val aiRepository = ClipCraftAiRepository()
    private val projectRepository = ProjectRepository(
        ClipCraftDatabase.getInstance(application.applicationContext).projectDao()
    )

    private val _uiState = MutableStateFlow(StudioUiState())
    val uiState: StateFlow<StudioUiState> = _uiState.asStateFlow()

    val savedProjects: StateFlow<List<ProjectEntity>> = projectRepository.allProjects
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = emptyList()
        )

    fun onVideosPicked(uris: List<Uri>) {
        if (uris.isEmpty()) return
        viewModelScope.launch {
            _uiState.update { it.copy(isImportingClips = true, statusMessage = null) }
            try {
                val imported = uris.map { uri -> mediaEngine.inspectPickedVideo(uri) }
                _uiState.update { state ->
                    val updated = state.clips + imported
                    state.copy(
                        clips = updated,
                        selectedClipId = state.selectedClipId ?: updated.firstOrNull()?.id,
                        isImportingClips = false,
                        copyrightState = AiTaskState.Idle,
                        aiEditState = AiTaskState.Idle,
                        statusMessage = "${imported.size} clip(s) added to timeline"
                    )
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Failed to import clips", e)
                _uiState.update {
                    it.copy(
                        isImportingClips = false,
                        statusMessage = "Could not load selected clip: ${e.localizedMessage ?: "Unknown error"}"
                    )
                }
            }
        }
    }

    fun selectPlatform(platform: TargetPlatform) {
        _uiState.update { it.copy(targetPlatform = platform) }
    }

    fun selectVibe(vibe: EditVibe) {
        _uiState.update { it.copy(editVibe = vibe) }
    }

    fun toggleQuality() {
        _uiState.update { it.copy(highQuality = !it.highQuality) }
    }

    fun toggleCropMode() {
        _uiState.update { it.copy(cropToFill = !it.cropToFill) }
    }

    fun selectClip(clipId: String) {
        _uiState.update { it.copy(selectedClipId = clipId) }
    }

    fun moveClip(clipId: String, delta: Int) {
        _uiState.update { state ->
            val index = state.clips.indexOfFirst { it.id == clipId }
            val targetIndex = index + delta
            if (index < 0 || targetIndex !in state.clips.indices) return@update state
            val mutable = state.clips.toMutableList()
            val item = mutable.removeAt(index)
            mutable.add(targetIndex, item)
            state.copy(clips = mutable)
        }
    }

    fun removeClip(clipId: String) {
        _uiState.update { state ->
            val updated = state.clips.filterNot { it.id == clipId }
            val nextSelected = if (state.selectedClipId == clipId) updated.firstOrNull()?.id else state.selectedClipId
            state.copy(
                clips = updated,
                selectedClipId = nextSelected,
                aiEditState = if (updated.isEmpty()) AiTaskState.Idle else state.aiEditState,
                copyrightState = if (updated.isEmpty()) AiTaskState.Idle else state.copyrightState
            )
        }
    }

    fun clearAllClips() {
        _uiState.update {
            it.copy(
                clips = emptyList(),
                selectedClipId = null,
                aiEditState = AiTaskState.Idle,
                copyrightState = AiTaskState.Idle,
                exportState = ExportProgressState.Idle,
                statusMessage = null
            )
        }
    }

    fun updateClipTrim(clipId: String, startMs: Long, endMs: Long) {
        _uiState.update { state ->
            val updated = state.clips.map { clip ->
                if (clip.id == clipId) {
                    val safeStart = startMs.coerceIn(0L, (clip.durationMs - 400L).coerceAtLeast(0L))
                    val safeEnd = endMs.coerceIn((safeStart + 400L).coerceAtMost(clip.durationMs), clip.durationMs)
                    clip.copy(trimStartMs = safeStart, trimEndMs = safeEnd)
                } else clip
            }
            state.copy(clips = updated)
        }
    }

    fun updateClipSpeed(clipId: String, speed: Float) {
        _uiState.update { state ->
            state.copy(
                clips = state.clips.map { if (it.id == clipId) it.copy(speedMultiplier = speed) else it }
            )
        }
    }

    fun updateClipColor(clipId: String, preset: ColorPreset) {
        _uiState.update { state ->
            state.copy(
                clips = state.clips.map { if (it.id == clipId) it.copy(colorPreset = preset) else it }
            )
        }
    }

    fun toggleClipMute(clipId: String) {
        _uiState.update { state ->
            state.copy(
                clips = state.clips.map { if (it.id == clipId) it.copy(muteAudio = !it.muteAudio) else it }
            )
        }
    }

    fun runAiAutoEdit() {
        val currentClips = _uiState.value.clips
        if (currentClips.isEmpty()) {
            _uiState.update { it.copy(statusMessage = "Add at least one video clip first.") }
            return
        }

        val platform = _uiState.value.targetPlatform
        val vibe = _uiState.value.editVibe

        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    aiEditState = AiTaskState.Loading("Inspecting keyframes & building ${platform.shortLabel} cut plan..."),
                    statusMessage = null
                )
            }
            try {
                val payloads = mediaEngine.extractAiPayloads(currentClips, includeAudioSample = false)
                val plan = aiRepository.generateAutoEditPlan(payloads, platform, vibe)

                // Reorder & update clips according to AI directives
                val updatedClips = plan.clipDirectives.mapNotNull { directive ->
                    val clip = currentClips.getOrNull(directive.clipIndex) ?: return@mapNotNull null
                    clip.copy(
                        trimStartMs = directive.trimStartMs,
                        trimEndMs = directive.trimEndMs,
                        speedMultiplier = directive.speedMultiplier,
                        colorPreset = directive.colorPreset,
                        muteAudio = directive.muteAudio,
                        aiNote = directive.reason
                    )
                }

                _uiState.update { state ->
                    state.copy(
                        clips = if (updatedClips.isNotEmpty()) updatedClips else state.clips,
                        selectedClipId = updatedClips.firstOrNull()?.id ?: state.selectedClipId,
                        cropToFill = plan.recommendedCropMode,
                        aiEditState = AiTaskState.Success(plan),
                        statusMessage = "AI Auto-Edit applied for ${platform.displayName} (${platform.ratioLabel})"
                    )
                }
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "AI Auto-Edit timed out", e)
                _uiState.update {
                    it.copy(aiEditState = AiTaskState.Error("AI Auto-Edit timed out. Please try again."))
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "AI Auto-Edit failed", e)
                _uiState.update {
                    it.copy(
                        aiEditState = AiTaskState.Error(
                            e.localizedMessage ?: "AI Auto-Edit failed. Check connection and try again."
                        )
                    )
                }
            }
        }
    }

    fun runCopyrightCheck() {
        val currentClips = _uiState.value.clips
        if (currentClips.isEmpty()) {
            _uiState.update { it.copy(statusMessage = "Add clips first to run Copyright Shield.") }
            return
        }

        val platform = _uiState.value.targetPlatform

        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    copyrightState = AiTaskState.Loading("Scanning audio tracks, watermarks & visual frames..."),
                    statusMessage = null
                )
            }
            try {
                val payloads = mediaEngine.extractAiPayloads(currentClips, includeAudioSample = true)
                val report = aiRepository.analyzeCopyrightRisk(payloads, platform)
                _uiState.update {
                    it.copy(
                        copyrightState = AiTaskState.Success(report),
                        statusMessage = "Copyright scan complete: ${report.overallRiskLevel.label} (${report.riskScore}/100)"
                    )
                }
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "Copyright check timed out", e)
                _uiState.update {
                    it.copy(copyrightState = AiTaskState.Error("Copyright scan timed out. Please try again."))
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Copyright check failed", e)
                _uiState.update {
                    it.copy(
                        copyrightState = AiTaskState.Error(
                            e.localizedMessage ?: "Copyright scan failed. Please try again."
                        )
                    )
                }
            }
        }
    }

    fun muteFlaggedClipsFromReport() {
        val report = (_uiState.value.copyrightState as? AiTaskState.Success)?.data ?: return
        val flaggedNames = report.clipFindings.filter { it.shouldMuteAudio }.map { it.clipIndex }.toSet()
        if (flaggedNames.isEmpty()) return

        _uiState.update { state ->
            val updatedClips = state.clips.mapIndexed { idx, clip ->
                if (idx in flaggedNames) clip.copy(muteAudio = true) else clip
            }
            val updatedFindings = report.clipFindings.map { finding ->
                if (finding.clipIndex in flaggedNames) {
                    finding.copy(
                        riskLevel = if (finding.riskLevel == CopyrightRiskLevel.HIGH_RISK) {
                            CopyrightRiskLevel.CAUTION
                        } else {
                            CopyrightRiskLevel.SAFE
                        },
                        shouldMuteAudio = false,
                        recommendation = "Audio muted in ClipCraft. Visual risk only remaining (if any)."
                    )
                } else finding
            }
            val newScore = (report.riskScore - 35).coerceAtLeast(10)
            val newLevel = when {
                updatedFindings.any { it.riskLevel == CopyrightRiskLevel.HIGH_RISK } -> CopyrightRiskLevel.HIGH_RISK
                updatedFindings.any { it.riskLevel == CopyrightRiskLevel.CAUTION } -> CopyrightRiskLevel.CAUTION
                else -> CopyrightRiskLevel.SAFE
            }
            val updatedReport = report.copy(
                overallRiskLevel = newLevel,
                riskScore = newScore,
                audioRiskSummary = "Flagged clip audio muted. Safe to pair with platform royalty-free music.",
                clipFindings = updatedFindings
            )
            state.copy(
                clips = updatedClips,
                copyrightState = AiTaskState.Success(updatedReport),
                statusMessage = "Muted ${flaggedNames.size} flagged audio track(s)"
            )
        }
    }

    fun exportVideo() {
        val state = _uiState.value
        if (state.clips.isEmpty()) {
            _uiState.update { it.copy(statusMessage = "Add at least one clip to export.") }
            return
        }

        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    exportState = ExportProgressState.Exporting(
                        progressPercent = 0,
                        stageLabel = "Rendering ${state.targetPlatform.ratioLabel} (${state.targetPlatform.targetWidth(state.highQuality)}×${state.targetPlatform.targetHeight(state.highQuality)})"
                    ),
                    statusMessage = null
                )
            }
            try {
                val outcome = mediaEngine.exportComposition(
                    clips = state.clips,
                    platform = state.targetPlatform,
                    highQuality = state.highQuality,
                    cropToFill = state.cropToFill,
                    onProgress = { pct ->
                        _uiState.update { current ->
                            if (current.exportState is ExportProgressState.Exporting) {
                                current.copy(
                                    exportState = ExportProgressState.Exporting(
                                        progressPercent = pct,
                                        stageLabel = "Encoding ${state.targetPlatform.shortLabel} MP4 ($pct%)"
                                    )
                                )
                            } else current
                        }
                    }
                )

                val aiPlan = (state.aiEditState as? AiTaskState.Success)?.data
                val copyrightReport = (state.copyrightState as? AiTaskState.Success)?.data

                projectRepository.saveProject(
                    ProjectEntity(
                        title = aiPlan?.suggestedTitle ?: "${state.targetPlatform.shortLabel} Edit",
                        platformName = state.targetPlatform.displayName,
                        aspectRatioLabel = state.targetPlatform.ratioLabel,
                        resolutionLabel = "${outcome.width}×${outcome.height}",
                        durationMs = outcome.durationMs,
                        fileSizeBytes = outcome.fileSizeBytes,
                        outputFilePath = outcome.outputFilePath,
                        mediaStoreUri = outcome.mediaStoreUri,
                        thumbnailPath = state.clips.firstOrNull()?.thumbnailPath,
                        copyrightRiskLabel = copyrightReport?.overallRiskLevel?.name ?: "NOT_SCANNED",
                        copyrightScore = copyrightReport?.riskScore ?: -1,
                        copyrightSummary = copyrightReport?.summary ?: "Not scanned before export",
                        captionText = aiPlan?.let {
                            "${it.captionText}\n\n${it.hashtags.joinToString(" ")}"
                        } ?: ""
                    )
                )

                _uiState.update {
                    it.copy(
                        exportState = ExportProgressState.Completed(
                            outputFilePath = outcome.outputFilePath,
                            mediaStoreUri = outcome.mediaStoreUri,
                            fileSizeBytes = outcome.fileSizeBytes,
                            durationMs = outcome.durationMs,
                            width = outcome.width,
                            height = outcome.height
                        ),
                        statusMessage = "Saved to Movies/ClipCraft/${state.targetPlatform.shortLabel}"
                    )
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Export failed", e)
                _uiState.update {
                    it.copy(
                        exportState = ExportProgressState.Failed(
                            e.localizedMessage ?: "Video export failed on this device."
                        )
                    )
                }
            }
        }
    }

    fun cancelExport() {
        mediaEngine.cancelActiveExport()
        _uiState.update { it.copy(exportState = ExportProgressState.Idle) }
    }

    fun resetExportState() {
        _uiState.update { it.copy(exportState = ExportProgressState.Idle) }
    }

    fun dismissStatusMessage() {
        _uiState.update { it.copy(statusMessage = null) }
    }

    fun getShareUri(filePath: String): Uri? = mediaEngine.getShareUri(filePath)

    fun deleteProject(project: ProjectEntity) {
        viewModelScope.launch {
            runCatching { File(project.outputFilePath).delete() }
            projectRepository.deleteProject(project.id)
        }
    }
}
