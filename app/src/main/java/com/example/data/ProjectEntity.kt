package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "exported_projects")
data class ProjectEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0L,
    val title: String,
    val platformName: String,
    val aspectRatioLabel: String,
    val resolutionLabel: String,
    val durationMs: Long,
    val fileSizeBytes: Long,
    val outputFilePath: String,
    val mediaStoreUri: String?,
    val thumbnailPath: String?,
    val copyrightRiskLabel: String,
    val copyrightScore: Int,
    val copyrightSummary: String,
    val captionText: String,
    val createdAtMs: Long = System.currentTimeMillis()
)
