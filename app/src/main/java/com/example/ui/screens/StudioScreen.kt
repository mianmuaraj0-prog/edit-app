package com.example.ui.screens

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.AspectRatio
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.FileDownload
import androidx.compose.material.icons.filled.HighQuality
import androidx.compose.material.icons.filled.MovieCreation
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Speed
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RangeSlider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.example.R
import com.example.model.AiAutoEditPlan
import com.example.model.AiTaskState
import com.example.model.ColorPreset
import com.example.model.CopyrightReport
import com.example.model.EditVibe
import com.example.model.ExportProgressState
import com.example.model.TargetPlatform
import com.example.model.VideoClipItem
import com.example.ui.components.CopyrightStatusPill
import com.example.ui.components.SpecChip
import com.example.ui.components.VideoPreviewStage
import com.example.ui.components.formatDurationMs
import com.example.ui.components.formatFileSize
import com.example.ui.theme.SafeEmerald
import com.example.viewmodel.StudioUiState
import java.io.File

@Composable
fun StudioScreen(
    uiState: StudioUiState,
    onVideosPicked: (List<Uri>) -> Unit,
    onSelectPlatform: (TargetPlatform) -> Unit,
    onSelectVibe: (EditVibe) -> Unit,
    onToggleQuality: () -> Unit,
    onToggleCropMode: () -> Unit,
    onSelectClip: (String) -> Unit,
    onMoveClip: (String, Int) -> Unit,
    onRemoveClip: (String) -> Unit,
    onUpdateTrim: (String, Long, Long) -> Unit,
    onUpdateSpeed: (String, Float) -> Unit,
    onUpdateColor: (String, ColorPreset) -> Unit,
    onToggleMute: (String) -> Unit,
    onRunAiAutoEdit: () -> Unit,
    onRunCopyrightCheck: () -> Unit,
    onNavigateToCopyright: () -> Unit,
    onExportVideo: () -> Unit,
    onCancelExport: () -> Unit,
    onResetExportState: () -> Unit,
    getShareUri: (String) -> Uri?,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val pickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickMultipleVisualMedia(maxItems = 10)
    ) { uris ->
        if (uris.isNotEmpty()) {
            onVideosPicked(uris)
        }
    }

    val launchPicker = {
        pickerLauncher.launch(
            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.VideoOnly)
        )
    }

    // Export Progress & Completion Dialogs
    when (val exportState = uiState.exportState) {
        is ExportProgressState.Exporting -> {
            AlertDialog(
                onDismissRequest = {},
                title = { Text("Exporting ${uiState.targetPlatform.shortLabel}") },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(
                            text = exportState.stageLabel,
                            style = MaterialTheme.typography.bodyMedium
                        )
                        LinearProgressIndicator(
                            progress = { exportState.progressPercent / 100f },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(8.dp)
                                .clip(RoundedCornerShape(999.dp))
                        )
                        Text(
                            text = "${exportState.progressPercent}% complete · Rendering on device",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                },
                confirmButton = {
                    TextButton(
                        onClick = onCancelExport,
                        modifier = Modifier.testTag("cancel_export_button")
                    ) {
                        Text("Cancel")
                    }
                }
            )
        }

        is ExportProgressState.Completed -> {
            AlertDialog(
                onDismissRequest = onResetExportState,
                icon = {
                    Icon(
                        imageVector = Icons.Default.CheckCircle,
                        contentDescription = "Export Complete",
                        tint = SafeEmerald,
                        modifier = Modifier.size(36.dp)
                    )
                },
                title = { Text("Video Ready!") },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = "Saved to Gallery (Movies/ClipCraft/${uiState.targetPlatform.shortLabel})",
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            SpecChip(text = "${exportState.width}×${exportState.height}")
                            SpecChip(text = formatDurationMs(exportState.durationMs))
                            SpecChip(text = formatFileSize(exportState.fileSizeBytes))
                        }
                    }
                },
                confirmButton = {
                    Button(
                        onClick = {
                            val shareUri = getShareUri(exportState.outputFilePath)
                            if (shareUri != null) {
                                val intent = Intent(Intent.ACTION_SEND).apply {
                                    type = "video/mp4"
                                    putExtra(Intent.EXTRA_STREAM, shareUri)
                                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                                }
                                context.startActivity(Intent.createChooser(intent, "Share Video"))
                            }
                        },
                        modifier = Modifier.testTag("share_exported_video_button")
                    ) {
                        Icon(Icons.Default.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Share")
                    }
                },
                dismissButton = {
                    TextButton(
                        onClick = onResetExportState,
                        modifier = Modifier.testTag("dismiss_export_dialog_button")
                    ) {
                        Text("Done")
                    }
                }
            )
        }

        is ExportProgressState.Failed -> {
            AlertDialog(
                onDismissRequest = onResetExportState,
                title = { Text("Export Failed") },
                text = { Text(exportState.message) },
                confirmButton = {
                    TextButton(onClick = onResetExportState) {
                        Text("OK")
                    }
                }
            )
        }

        ExportProgressState.Idle -> Unit
    }

    BoxWithConstraints(modifier = modifier.fillMaxSize()) {
        val isWide = maxWidth >= 760.dp

        if (uiState.clips.isEmpty()) {
            StudioEmptyLanding(
                isImporting = uiState.isImportingClips,
                selectedPlatform = uiState.targetPlatform,
                onSelectPlatform = onSelectPlatform,
                onPickClips = launchPicker
            )
        } else if (isWide) {
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Column(
                    modifier = Modifier
                        .weight(0.45f)
                        .padding(vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    VideoPreviewStage(
                        clip = uiState.selectedClip,
                        platform = uiState.targetPlatform,
                        cropToFill = uiState.cropToFill,
                        highQuality = uiState.highQuality,
                        totalDurationMs = uiState.totalOutputDurationMs,
                        onToggleMute = uiState.selectedClip?.let { clip -> { onToggleMute(clip.id) } }
                    )
                    ExportAndCopyrightDock(
                        uiState = uiState,
                        onRunCopyrightCheck = onRunCopyrightCheck,
                        onNavigateToCopyright = onNavigateToCopyright,
                        onExportVideo = onExportVideo
                    )
                }

                LazyColumn(
                    modifier = Modifier.weight(0.55f),
                    contentPadding = PaddingValues(vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        FormatAndSizePanel(
                            uiState = uiState,
                            onSelectPlatform = onSelectPlatform,
                            onToggleQuality = onToggleQuality,
                            onToggleCropMode = onToggleCropMode
                        )
                    }
                    item {
                        AiDirectorCard(
                            uiState = uiState,
                            onSelectVibe = onSelectVibe,
                            onRunAiAutoEdit = onRunAiAutoEdit
                        )
                    }
                    item {
                        TimelineHeaderRow(
                            clipCount = uiState.clips.size,
                            isImporting = uiState.isImportingClips,
                            onAddMore = launchPicker
                        )
                    }
                    itemsIndexed(uiState.clips, key = { _, clip -> clip.id }) { index, clip ->
                        TimelineClipCard(
                            index = index,
                            totalCount = uiState.clips.size,
                            clip = clip,
                            isSelected = clip.id == uiState.selectedClip?.id,
                            onSelect = { onSelectClip(clip.id) },
                            onMoveUp = { onMoveClip(clip.id, -1) },
                            onMoveDown = { onMoveClip(clip.id, 1) },
                            onRemove = { onRemoveClip(clip.id) },
                            onUpdateTrim = { s, e -> onUpdateTrim(clip.id, s, e) },
                            onUpdateSpeed = { spd -> onUpdateSpeed(clip.id, spd) },
                            onUpdateColor = { clr -> onUpdateColor(clip.id, clr) },
                            onToggleMute = { onToggleMute(clip.id) }
                        )
                    }
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                item {
                    VideoPreviewStage(
                        clip = uiState.selectedClip,
                        platform = uiState.targetPlatform,
                        cropToFill = uiState.cropToFill,
                        highQuality = uiState.highQuality,
                        totalDurationMs = uiState.totalOutputDurationMs,
                        onToggleMute = uiState.selectedClip?.let { clip -> { onToggleMute(clip.id) } }
                    )
                }
                item {
                    FormatAndSizePanel(
                        uiState = uiState,
                        onSelectPlatform = onSelectPlatform,
                        onToggleQuality = onToggleQuality,
                        onToggleCropMode = onToggleCropMode
                    )
                }
                item {
                    AiDirectorCard(
                        uiState = uiState,
                        onSelectVibe = onSelectVibe,
                        onRunAiAutoEdit = onRunAiAutoEdit
                    )
                }
                item {
                    ExportAndCopyrightDock(
                        uiState = uiState,
                        onRunCopyrightCheck = onRunCopyrightCheck,
                        onNavigateToCopyright = onNavigateToCopyright,
                        onExportVideo = onExportVideo
                    )
                }
                item {
                    TimelineHeaderRow(
                        clipCount = uiState.clips.size,
                        isImporting = uiState.isImportingClips,
                        onAddMore = launchPicker
                    )
                }
                itemsIndexed(uiState.clips, key = { _, clip -> clip.id }) { index, clip ->
                    TimelineClipCard(
                        index = index,
                        totalCount = uiState.clips.size,
                        clip = clip,
                        isSelected = clip.id == uiState.selectedClip?.id,
                        onSelect = { onSelectClip(clip.id) },
                        onMoveUp = { onMoveClip(clip.id, -1) },
                        onMoveDown = { onMoveClip(clip.id, 1) },
                        onRemove = { onRemoveClip(clip.id) },
                        onUpdateTrim = { s, e -> onUpdateTrim(clip.id, s, e) },
                        onUpdateSpeed = { spd -> onUpdateSpeed(clip.id, spd) },
                        onUpdateColor = { clr -> onUpdateColor(clip.id, clr) },
                        onToggleMute = { onToggleMute(clip.id) }
                    )
                }
            }
        }
    }
}

@Composable
private fun StudioEmptyLanding(
    isImporting: Boolean,
    selectedPlatform: TargetPlatform,
    onSelectPlatform: (TargetPlatform) -> Unit,
    onPickClips: () -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 620.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(MaterialTheme.colorScheme.surfaceContainer)
            ) {
                Image(
                    painter = painterResource(id = R.drawable.img_studio_hero_1796635499141),
                    contentDescription = "ClipCraft studio banner",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(210.dp)
                )
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(210.dp)
                        .background(
                            Brush.verticalGradient(
                                listOf(
                                    Color.Black.copy(alpha = 0.15f),
                                    Color(0xFF0B0D12).copy(alpha = 0.92f)
                                )
                            )
                        )
                )
                Column(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = stringResource(R.string.hero_title),
                        style = MaterialTheme.typography.headlineMedium,
                        color = Color.White
                    )
                    Text(
                        text = stringResource(R.string.hero_subtitle),
                        style = MaterialTheme.typography.bodyMedium,
                        color = Color.White.copy(alpha = 0.85f)
                    )
                }
            }
        }

        item {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                shape = RoundedCornerShape(20.dp),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 620.dp)
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = "Choose Target Video Size",
                        style = MaterialTheme.typography.titleMedium
                    )
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        TargetPlatform.entries.forEach { platform ->
                            val selected = platform == selectedPlatform
                            FilterChip(
                                selected = selected,
                                onClick = { onSelectPlatform(platform) },
                                label = {
                                    Text("${platform.shortLabel} (${platform.ratioLabel})")
                                },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                                    selectedLabelColor = MaterialTheme.colorScheme.onPrimaryContainer
                                ),
                                modifier = Modifier.testTag("landing_platform_${platform.name.lowercase()}")
                            )
                        }
                    }
                    Text(
                        text = selectedPlatform.platformHint,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    Button(
                        onClick = onPickClips,
                        enabled = !isImporting,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(54.dp)
                            .testTag("add_clips_button"),
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        if (isImporting) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                strokeWidth = 2.dp,
                                color = MaterialTheme.colorScheme.onPrimary
                            )
                            Spacer(Modifier.width(10.dp))
                            Text("Reading clips...")
                        } else {
                            Icon(Icons.Default.VideoLibrary, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text(stringResource(R.string.action_add_clips))
                        }
                    }
                }
            }
        }

        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 620.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                FeatureStepCard(
                    step = "01",
                    title = "Auto Reels & YouTube Sizing",
                    desc = "Automatically crops & exports crisp 9:16 Reels, 16:9 YouTube, Shorts, or 1:1 MP4s.",
                    icon = Icons.Default.AspectRatio
                )
                FeatureStepCard(
                    step = "02",
                    title = "AI Director Smart Cuts",
                    desc = "Gemini inspects your clips to trim dead air, boost color, adjust speed & write hooks.",
                    icon = Icons.Default.AutoAwesome
                )
                FeatureStepCard(
                    step = "03",
                    title = "Pre-Upload Copyright Shield",
                    desc = "Scans audio & visual frames for commercial music, watermarks, or Content ID risks.",
                    icon = Icons.Default.Shield
                )
            }
        }
    }
}

@Composable
private fun FeatureStepCard(
    step: String,
    title: String,
    desc: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector
) {
    Surface(
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.7f)),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                color = MaterialTheme.colorScheme.secondaryContainer,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.size(44.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSecondaryContainer
                    )
                }
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = step,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleSmall
                    )
                }
                Text(
                    text = desc,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun FormatAndSizePanel(
    uiState: StudioUiState,
    onSelectPlatform: (TargetPlatform) -> Unit,
    onToggleQuality: () -> Unit,
    onToggleCropMode: () -> Unit
) {
    Surface(
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = stringResource(R.string.label_target_format),
                style = MaterialTheme.typography.titleSmall
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                TargetPlatform.entries.forEach { platform ->
                    FilterChip(
                        selected = uiState.targetPlatform == platform,
                        onClick = { onSelectPlatform(platform) },
                        label = { Text("${platform.shortLabel} ${platform.ratioLabel}") },
                        modifier = Modifier.testTag("platform_chip_${platform.name.lowercase()}")
                    )
                }
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                FilterChip(
                    selected = uiState.highQuality,
                    onClick = onToggleQuality,
                    leadingIcon = {
                        Icon(Icons.Default.HighQuality, contentDescription = null, modifier = Modifier.size(16.dp))
                    },
                    label = { Text(if (uiState.highQuality) "1080p Full HD" else "720p Fast") },
                    modifier = Modifier.testTag("quality_toggle_chip")
                )
                FilterChip(
                    selected = uiState.cropToFill,
                    onClick = onToggleCropMode,
                    leadingIcon = {
                        Icon(Icons.Default.AspectRatio, contentDescription = null, modifier = Modifier.size(16.dp))
                    },
                    label = { Text(if (uiState.cropToFill) "Smart Crop Fill" else "Fit Whole Frame") },
                    modifier = Modifier.testTag("crop_mode_toggle_chip")
                )
            }
        }
    }
}

@Composable
private fun AiDirectorCard(
    uiState: StudioUiState,
    onSelectVibe: (EditVibe) -> Unit,
    onRunAiAutoEdit: () -> Unit
) {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val isLoading = uiState.aiEditState is AiTaskState.Loading

    Surface(
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.secondary.copy(alpha = 0.45f)),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.AutoAwesome,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.secondary
                    )
                    Text(
                        text = "AI Auto-Edit Director",
                        style = MaterialTheme.typography.titleMedium
                    )
                }
                SpecChip(text = uiState.targetPlatform.ratioLabel)
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                EditVibe.entries.forEach { vibe ->
                    FilterChip(
                        selected = uiState.editVibe == vibe,
                        onClick = { onSelectVibe(vibe) },
                        label = { Text(vibe.displayName) },
                        modifier = Modifier.testTag("vibe_chip_${vibe.name.lowercase()}")
                    )
                }
            }

            Button(
                onClick = onRunAiAutoEdit,
                enabled = !isLoading,
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.secondary,
                    contentColor = MaterialTheme.colorScheme.onSecondary
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("ai_auto_edit_button")
            ) {
                if (isLoading) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(18.dp),
                        strokeWidth = 2.dp,
                        color = MaterialTheme.colorScheme.onSecondary
                    )
                    Spacer(Modifier.width(8.dp))
                    Text((uiState.aiEditState as AiTaskState.Loading).statusMessage, maxLines = 1, overflow = TextOverflow.Ellipsis)
                } else {
                    Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(stringResource(R.string.action_ai_auto_edit))
                }
            }

            when (val aiState = uiState.aiEditState) {
                is AiTaskState.Error -> {
                    Surface(
                        color = MaterialTheme.colorScheme.errorContainer,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = aiState.message,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onErrorContainer,
                            modifier = Modifier.padding(10.dp)
                        )
                    }
                }

                is AiTaskState.Success -> {
                    val plan = aiState.data
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = plan.suggestedTitle,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Text(
                                text = "Hook: \"${plan.hookLine}\"",
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text(
                                text = plan.pacingSummary,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = "${plan.captionText}\n${plan.hashtags.joinToString(" ")}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            TextButton(
                                onClick = {
                                    clipboard.setText(
                                        AnnotatedString("${plan.suggestedTitle}\n\n${plan.captionText}\n${plan.hashtags.joinToString(" ")}")
                                    )
                                    Toast.makeText(context, "Caption & hashtags copied", Toast.LENGTH_SHORT).show()
                                },
                                modifier = Modifier.testTag("copy_ai_caption_button")
                            ) {
                                Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Copy Title & Hashtags")
                            }
                        }
                    }
                }

                else -> Unit
            }
        }
    }
}

@Composable
private fun ExportAndCopyrightDock(
    uiState: StudioUiState,
    onRunCopyrightCheck: () -> Unit,
    onNavigateToCopyright: () -> Unit,
    onExportVideo: () -> Unit
) {
    val copyrightReport = (uiState.copyrightState as? AiTaskState.Success)?.data
    val isScanningCopyright = uiState.copyrightState is AiTaskState.Loading

    Surface(
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Pre-Upload Copyright Check",
                    style = MaterialTheme.typography.titleSmall
                )
                CopyrightStatusPill(
                    riskLevel = copyrightReport?.overallRiskLevel,
                    score = copyrightReport?.riskScore
                )
            }

            if (copyrightReport != null) {
                Text(
                    text = copyrightReport.summary,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedButton(
                    onClick = {
                        if (copyrightReport != null) onNavigateToCopyright() else onRunCopyrightCheck()
                    },
                    enabled = !isScanningCopyright,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .testTag("studio_copyright_button")
                ) {
                    if (isScanningCopyright) {
                        CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                        Spacer(Modifier.width(6.dp))
                        Text("Scanning...")
                    } else {
                        Icon(Icons.Default.Shield, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(if (copyrightReport != null) "View Report" else "Check Copyright")
                    }
                }

                Button(
                    onClick = onExportVideo,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .testTag("export_video_button")
                ) {
                    Icon(Icons.Default.FileDownload, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Export MP4")
                }
            }
        }
    }
}

@Composable
private fun TimelineHeaderRow(
    clipCount: Int,
    isImporting: Boolean,
    onAddMore: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = Icons.Default.MovieCreation,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary
            )
            Text(
                text = "${stringResource(R.string.label_timeline)} ($clipCount)",
                style = MaterialTheme.typography.titleMedium
            )
        }

        FilledTonalButton(
            onClick = onAddMore,
            enabled = !isImporting,
            modifier = Modifier
                .height(40.dp)
                .testTag("add_more_clips_button")
        ) {
            Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(4.dp))
            Text(stringResource(R.string.action_add_more))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TimelineClipCard(
    index: Int,
    totalCount: Int,
    clip: VideoClipItem,
    isSelected: Boolean,
    onSelect: () -> Unit,
    onMoveUp: () -> Unit,
    onMoveDown: () -> Unit,
    onRemove: () -> Unit,
    onUpdateTrim: (Long, Long) -> Unit,
    onUpdateSpeed: (Float) -> Unit,
    onUpdateColor: (ColorPreset) -> Unit,
    onToggleMute: () -> Unit
) {
    var expanded by remember(clip.id) { mutableStateOf(isSelected) }

    Surface(
        color = if (isSelected) MaterialTheme.colorScheme.surfaceContainer else MaterialTheme.colorScheme.surfaceContainerLow,
        shape = RoundedCornerShape(18.dp),
        border = BorderStroke(
            width = if (isSelected) 1.5.dp else 1.dp,
            color = if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
        ),
        modifier = Modifier
            .fillMaxWidth()
            .clickable {
                onSelect()
                expanded = !expanded
            }
            .testTag("timeline_clip_card_$index")
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(width = 64.dp, height = 64.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.surfaceContainerHighest)
                ) {
                    if (clip.thumbnailPath != null) {
                        AsyncImage(
                            model = File(clip.thumbnailPath),
                            contentDescription = "Thumbnail for ${clip.displayName}",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                    Surface(
                        color = Color.Black.copy(alpha = 0.7f),
                        shape = RoundedCornerShape(6.dp),
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .padding(4.dp)
                    ) {
                        Text(
                            text = "#${index + 1}",
                            style = MaterialTheme.typography.labelSmall,
                            color = Color.White,
                            modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp)
                        )
                    }
                }

                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        text = clip.displayName,
                        style = MaterialTheme.typography.titleSmall,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        SpecChip(text = formatDurationMs(clip.effectiveDurationMs), highlighted = true)
                        SpecChip(text = clip.effectiveResolutionLabel)
                        if (clip.speedMultiplier != 1.0f) {
                            SpecChip(text = "${clip.speedMultiplier}x")
                        }
                    }
                    if (!clip.aiNote.isNullOrBlank()) {
                        Text(
                            text = clip.aiNote,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.secondary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                Row {
                    IconButton(
                        onClick = onToggleMute,
                        modifier = Modifier.size(48.dp)
                    ) {
                        Icon(
                            imageVector = if (clip.muteAudio) {
                                Icons.AutoMirrored.Filled.VolumeOff
                            } else {
                                Icons.AutoMirrored.Filled.VolumeUp
                            },
                            contentDescription = if (clip.muteAudio) "Unmute clip" else "Mute clip",
                            tint = if (clip.muteAudio) {
                                MaterialTheme.colorScheme.error
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            }
                        )
                    }
                    IconButton(
                        onClick = onRemove,
                        modifier = Modifier.size(48.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.DeleteOutline,
                            contentDescription = "Remove clip",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            AnimatedVisibility(visible = expanded) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    // Trim Range Slider
                    val maxMs = clip.durationMs.coerceAtLeast(500L).toFloat()
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = "Trim: ${formatDurationMs(clip.trimStartMs)} – ${formatDurationMs(clip.trimEndMs)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            text = "Source ${formatDurationMs(clip.durationMs)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    RangeSlider(
                        value = clip.trimStartMs.toFloat()..clip.trimEndMs.toFloat(),
                        onValueChange = { range ->
                            onUpdateTrim(range.start.toLong(), range.endInclusive.toLong())
                        },
                        valueRange = 0f..maxMs
                    )

                    // Speed & Reorder
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.Speed,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp),
                            tint = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        listOf(0.75f, 1.0f, 1.25f, 1.5f).forEach { spd ->
                            FilterChip(
                                selected = kotlin.math.abs(clip.speedMultiplier - spd) < 0.05f,
                                onClick = { onUpdateSpeed(spd) },
                                label = { Text("${spd}x") }
                            )
                        }
                        Spacer(Modifier.width(6.dp))
                        IconButton(
                            onClick = onMoveUp,
                            enabled = index > 0,
                            modifier = Modifier.size(48.dp)
                        ) {
                            Icon(Icons.Default.ArrowUpward, contentDescription = "Move clip earlier")
                        }
                        IconButton(
                            onClick = onMoveDown,
                            enabled = index < totalCount - 1,
                            modifier = Modifier.size(48.dp)
                        ) {
                            Icon(Icons.Default.ArrowDownward, contentDescription = "Move clip later")
                        }
                    }

                    // Color Look Chips
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        ColorPreset.entries.forEach { preset ->
                            FilterChip(
                                selected = clip.colorPreset == preset,
                                onClick = { onUpdateColor(preset) },
                                label = { Text(preset.displayName) }
                            )
                        }
                    }
                }
            }
        }
    }
}
