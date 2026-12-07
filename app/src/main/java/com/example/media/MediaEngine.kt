package com.example.media

import android.content.ContentResolver
import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.media.MediaMuxer
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Log
import androidx.annotation.OptIn
import androidx.core.content.FileProvider
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.SonicAudioProcessor
import androidx.media3.common.util.UnstableApi
import androidx.media3.effect.Contrast
import androidx.media3.effect.HslAdjustment
import androidx.media3.effect.Presentation
import androidx.media3.effect.RgbAdjustment
import androidx.media3.effect.SpeedChangeEffect
import androidx.media3.transformer.Composition
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.Transformer
import com.example.ai.ClipMediaPayload
import com.example.model.ColorPreset
import com.example.model.TargetPlatform
import com.example.model.VideoClipItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.util.UUID
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

private const val TAG = "MediaEngine"
private const val MAX_AUDIO_SAMPLE_BYTES = 3 * 1024 * 1024 // 3 MB inline safety cap

data class ExportOutcome(
    val outputFilePath: String,
    val mediaStoreUri: String?,
    val fileSizeBytes: Long,
    val durationMs: Long,
    val width: Int,
    val height: Int
)

class MediaEngine(private val context: Context) {

    private var activeTransformer: Transformer? = null

    suspend fun inspectPickedVideo(uri: Uri): VideoClipItem = withContext(Dispatchers.IO) {
        val resolver = context.contentResolver
        val (displayName, fileSize) = queryDisplayNameAndSize(resolver, uri)

        val retriever = MediaMetadataRetriever()
        var durationMs = 5_000L
        var width = 1080
        var height = 1920
        var rotation = 0
        var hasAudio = true
        var bitrate = 0L
        var thumbPath: String? = null

        try {
            retriever.setDataSource(context, uri)
            durationMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
                ?.toLongOrNull()?.coerceAtLeast(500L) ?: 5_000L
            width = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)
                ?.toIntOrNull()?.coerceAtLeast(1) ?: 1080
            height = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)
                ?.toIntOrNull()?.coerceAtLeast(1) ?: 1920
            rotation = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)
                ?.toIntOrNull() ?: 0
            hasAudio = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO)
                ?.equals("yes", ignoreCase = true) ?: false
            bitrate = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_BITRATE)
                ?.toLongOrNull() ?: 0L

            val frameTimeUs = (durationMs * 1000L) / 3L
            val bitmap = retriever.getFrameAtTime(frameTimeUs, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
                ?: retriever.getFrameAtTime(0L, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
            if (bitmap != null) {
                thumbPath = saveThumbnailToCache(bitmap)
                bitmap.recycle()
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error inspecting video $uri", e)
        } finally {
            runCatching { retriever.release() }
        }

        VideoClipItem(
            id = UUID.randomUUID().toString(),
            uriString = uri.toString(),
            displayName = displayName,
            durationMs = durationMs,
            width = width,
            height = height,
            rotationDegrees = rotation,
            hasAudio = hasAudio,
            bitrateBps = bitrate,
            fileSizeBytes = fileSize,
            thumbnailPath = thumbPath,
            trimStartMs = 0L,
            trimEndMs = durationMs
        )
    }

    suspend fun extractAiPayloads(
        clips: List<VideoClipItem>,
        includeAudioSample: Boolean
    ): List<ClipMediaPayload> = withContext(Dispatchers.IO) {
        clips.map { clip ->
            val uri = Uri.parse(clip.uriString)
            val frames = extractKeyframes(uri, clip.durationMs, maxFrames = if (clips.size > 4) 2 else 3)
            val audioSample = if (includeAudioSample && clip.hasAudio && !clip.muteAudio) {
                extractAudioSampleBytes(uri)
            } else {
                null
            }
            ClipMediaPayload(
                clip = clip,
                frames = frames,
                audioBytes = audioSample?.first,
                audioMimeType = audioSample?.second
            )
        }
    }

    private fun extractKeyframes(uri: Uri, durationMs: Long, maxFrames: Int): List<Bitmap> {
        val retriever = MediaMetadataRetriever()
        val result = mutableListOf<Bitmap>()
        try {
            retriever.setDataSource(context, uri)
            val fractions = when (maxFrames) {
                1 -> listOf(0.5f)
                2 -> listOf(0.2f, 0.7f)
                else -> listOf(0.12f, 0.5f, 0.85f)
            }
            for (f in fractions) {
                val timeUs = (durationMs * f * 1000f).toLong().coerceAtLeast(0L)
                val raw = retriever.getFrameAtTime(timeUs, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
                    ?: continue
                val scaled = scaleBitmapForAi(raw, maxEdge = 512)
                if (scaled !== raw) raw.recycle()
                result.add(scaled)
            }
        } catch (e: Exception) {
            Log.w(TAG, "Keyframe extraction failed for $uri", e)
        } finally {
            runCatching { retriever.release() }
        }
        return result
    }

    private fun scaleBitmapForAi(source: Bitmap, maxEdge: Int): Bitmap {
        val w = source.width
        val h = source.height
        if (w <= maxEdge && h <= maxEdge) return source
        val scale = maxEdge.toFloat() / maxOf(w, h).toFloat()
        val newW = (w * scale).toInt().coerceAtLeast(1)
        val newH = (h * scale).toInt().coerceAtLeast(1)
        val compressed = Bitmap.createScaledBitmap(source, newW, newH, true)
        val stream = ByteArrayOutputStream()
        compressed.compress(Bitmap.CompressFormat.JPEG, 75, stream)
        val bytes = stream.toByteArray()
        compressed.recycle()
        return BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: source
    }

    private fun extractAudioSampleBytes(uri: Uri): Pair<ByteArray, String>? {
        val extractor = MediaExtractor()
        var muxer: MediaMuxer? = null
        val tempFile = File(context.cacheDir, "audio_scan_${UUID.randomUUID()}.m4a")
        return try {
            extractor.setDataSource(context, uri, null)
            var audioTrackIndex = -1
            var audioFormat: MediaFormat? = null
            for (i in 0 until extractor.trackCount) {
                val format = extractor.getTrackFormat(i)
                val mime = format.getString(MediaFormat.KEY_MIME).orEmpty()
                if (mime.startsWith("audio/")) {
                    audioTrackIndex = i
                    audioFormat = format
                    break
                }
            }
            if (audioTrackIndex == -1 || audioFormat == null) return null

            val mime = audioFormat.getString(MediaFormat.KEY_MIME).orEmpty()
            // MediaMuxer MPEG_4 supports AAC; skip unsupported raw formats gracefully
            if (!mime.contains("mp4a", ignoreCase = true) && !mime.contains("aac", ignoreCase = true)) {
                return null
            }

            extractor.selectTrack(audioTrackIndex)
            muxer = MediaMuxer(tempFile.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
            val muxerTrack = muxer.addTrack(audioFormat)
            muxer.start()

            val buffer = ByteBuffer.allocate(256 * 1024)
            val bufferInfo = android.media.MediaCodec.BufferInfo()
            val maxDurationUs = 16_000_000L // up to 16 seconds of audio
            var totalWritten = 0

            while (true) {
                val sampleSize = extractor.readSampleData(buffer, 0)
                if (sampleSize < 0) break
                val sampleTime = extractor.sampleTime
                if (sampleTime > maxDurationUs || totalWritten + sampleSize > MAX_AUDIO_SAMPLE_BYTES) {
                    break
                }
                bufferInfo.offset = 0
                bufferInfo.size = sampleSize
                bufferInfo.presentationTimeUs = sampleTime
                bufferInfo.flags = extractor.sampleFlags
                muxer.writeSampleData(muxerTrack, buffer, bufferInfo)
                totalWritten += sampleSize
                extractor.advance()
            }

            muxer.stop()
            muxer.release()
            muxer = null

            val bytes = tempFile.readBytes()
            if (bytes.isEmpty() || bytes.size > MAX_AUDIO_SAMPLE_BYTES) {
                null
            } else {
                bytes to "audio/mp4"
            }
        } catch (e: Exception) {
            Log.w(TAG, "Audio sample extraction skipped for $uri: ${e.message}")
            null
        } finally {
            runCatching { muxer?.release() }
            runCatching { extractor.release() }
            runCatching { tempFile.delete() }
        }
    }

    @OptIn(UnstableApi::class)
    suspend fun exportComposition(
        clips: List<VideoClipItem>,
        platform: TargetPlatform,
        highQuality: Boolean,
        cropToFill: Boolean,
        onProgress: (Int) -> Unit
    ): ExportOutcome = withContext(Dispatchers.Main) {
        require(clips.isNotEmpty()) { "Please add at least one video clip before exporting." }

        val exportDir = File(context.filesDir, "exports").apply { mkdirs() }
        val outputFile = File(exportDir, "ClipCraft_${platform.shortLabel}_${System.currentTimeMillis()}.mp4")
        if (outputFile.exists()) outputFile.delete()

        val targetW = platform.targetWidth(highQuality)
        val targetH = platform.targetHeight(highQuality)
        val layoutMode = if (cropToFill) {
            Presentation.LAYOUT_SCALE_TO_FIT_WITH_CROP
        } else {
            Presentation.LAYOUT_SCALE_TO_FIT
        }

        val editedItems = clips.map { clip ->
            val mediaItem = MediaItem.Builder()
                .setUri(Uri.parse(clip.uriString))
                .setClippingConfiguration(
                    MediaItem.ClippingConfiguration.Builder()
                        .setStartPositionMs(clip.trimStartMs.coerceAtLeast(0L))
                        .setEndPositionMs(clip.trimEndMs.coerceAtLeast(clip.trimStartMs + 300L))
                        .build()
                )
                .build()

            val videoEffects = mutableListOf<Effect>()
            val audioProcessors = mutableListOf<AudioProcessor>()

            // Apply clip color look
            videoEffects.addAll(buildColorEffects(clip.colorPreset))

            // Apply playback speed via SpeedChangeEffect + SonicAudioProcessor if != 1.0f
            if (kotlin.math.abs(clip.speedMultiplier - 1.0f) > 0.05f) {
                videoEffects.add(SpeedChangeEffect(clip.speedMultiplier))
                if (!clip.muteAudio && clip.hasAudio) {
                    val sonic = SonicAudioProcessor().apply {
                        setSpeed(clip.speedMultiplier)
                    }
                    audioProcessors.add(sonic)
                }
            }

            // Resize & reframe to target aspect ratio & dimensions
            videoEffects.add(
                Presentation.createForWidthAndHeight(targetW, targetH, layoutMode)
            )

            EditedMediaItem.Builder(mediaItem)
                .setRemoveAudio(clip.muteAudio || !clip.hasAudio)
                .setEffects(Effects(audioProcessors, videoEffects))
                .build()
        }

        val sequence = EditedMediaItemSequence(editedItems)
        val composition = Composition.Builder(listOf(sequence)).build()

        val result = suspendCancellableCoroutine<ExportResult> { continuation ->
            val mainHandler = Handler(Looper.getMainLooper())
            val progressHolder = ProgressHolder()
            var isFinished = false

            val listener = object : Transformer.Listener {
                override fun onCompleted(composition: Composition, exportResult: ExportResult) {
                    isFinished = true
                    activeTransformer = null
                    onProgress(100)
                    if (continuation.isActive) {
                        continuation.resume(exportResult)
                    }
                }

                override fun onError(
                    composition: Composition,
                    exportResult: ExportResult,
                    exportException: ExportException
                ) {
                    isFinished = true
                    activeTransformer = null
                    Log.e(TAG, "Transformer export error", exportException)
                    if (continuation.isActive) {
                        continuation.resumeWithException(exportException)
                    }
                }
            }

            val transformer = Transformer.Builder(context)
                .setVideoMimeType(MimeTypes.VIDEO_H264)
                .setAudioMimeType(MimeTypes.AUDIO_AAC)
                .addListener(listener)
                .build()

            activeTransformer = transformer
            transformer.start(composition, outputFile.absolutePath)

            val pollRunnable = object : Runnable {
                override fun run() {
                    if (isFinished || !continuation.isActive) return
                    val state = transformer.getProgress(progressHolder)
                    if (state == Transformer.PROGRESS_STATE_AVAILABLE) {
                        onProgress(progressHolder.progress.coerceIn(0, 99))
                    }
                    mainHandler.postDelayed(this, 300L)
                }
            }
            mainHandler.postDelayed(pollRunnable, 200L)

            continuation.invokeOnCancellation {
                isFinished = true
                mainHandler.removeCallbacks(pollRunnable)
                runCatching { transformer.cancel() }
                activeTransformer = null
            }
        }

        val savedMediaStoreUri = withContext(Dispatchers.IO) {
            saveVideoToMediaStore(outputFile, platform)
        }

        ExportOutcome(
            outputFilePath = outputFile.absolutePath,
            mediaStoreUri = savedMediaStoreUri?.toString(),
            fileSizeBytes = outputFile.length().coerceAtLeast(result.fileSizeBytes),
            durationMs = result.durationMs,
            width = targetW,
            height = targetH
        )
    }

    @OptIn(UnstableApi::class)
    fun cancelActiveExport() {
        runCatching { activeTransformer?.cancel() }
        activeTransformer = null
    }

    @OptIn(UnstableApi::class)
    private fun buildColorEffects(preset: ColorPreset): List<Effect> = when (preset) {
        ColorPreset.NATURAL -> emptyList()
        ColorPreset.VIBRANT -> listOf(
            HslAdjustment.Builder().adjustSaturation(22f).build(),
            Contrast(0.12f)
        )
        ColorPreset.CINEMA_WARM -> listOf(
            RgbAdjustment.Builder().setRedScale(1.08f).setBlueScale(0.92f).build(),
            Contrast(0.18f)
        )
        ColorPreset.CRISP_COOL -> listOf(
            RgbAdjustment.Builder().setRedScale(0.93f).setBlueScale(1.10f).build(),
            Contrast(0.10f)
        )
        ColorPreset.HIGH_CONTRAST -> listOf(
            Contrast(0.32f),
            HslAdjustment.Builder().adjustSaturation(10f).build()
        )
    }

    private fun saveVideoToMediaStore(file: File, platform: TargetPlatform): Uri? {
        if (!file.exists()) return null
        return runCatching {
            val resolver = context.contentResolver
            val values = ContentValues().apply {
                put(MediaStore.Video.Media.DISPLAY_NAME, file.name)
                put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    put(
                        MediaStore.Video.Media.RELATIVE_PATH,
                        "${Environment.DIRECTORY_MOVIES}/ClipCraft/${platform.shortLabel}"
                    )
                    put(MediaStore.Video.Media.IS_PENDING, 1)
                }
            }
            val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
            } else {
                MediaStore.Video.Media.EXTERNAL_CONTENT_URI
            }
            val itemUri = resolver.insert(collection, values) ?: return null
            resolver.openOutputStream(itemUri)?.use { out ->
                file.inputStream().use { input -> input.copyTo(out) }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                values.clear()
                values.put(MediaStore.Video.Media.IS_PENDING, 0)
                resolver.update(itemUri, values, null, null)
            }
            itemUri
        }.getOrNull()
    }

    fun getShareUri(filePath: String): Uri? {
        val file = File(filePath)
        if (!file.exists()) return null
        return FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file
        )
    }

    private fun saveThumbnailToCache(bitmap: Bitmap): String? {
        return runCatching {
            val thumbsDir = File(context.cacheDir, "thumbs").apply { mkdirs() }
            val file = File(thumbsDir, "thumb_${UUID.randomUUID()}.jpg")
            FileOutputStream(file).use { out ->
                bitmap.compress(Bitmap.CompressFormat.JPEG, 82, out)
            }
            file.absolutePath
        }.getOrNull()
    }

    private fun queryDisplayNameAndSize(resolver: ContentResolver, uri: Uri): Pair<String, Long> {
        var name = "Video Clip"
        var size = 0L
        runCatching {
            resolver.query(uri, null, null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                    if (nameIdx >= 0) name = cursor.getString(nameIdx) ?: name
                    if (sizeIdx >= 0) size = cursor.getLong(sizeIdx)
                }
            }
        }
        return name to size
    }
}
