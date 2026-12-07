package com.example.data

import kotlinx.coroutines.flow.Flow

class ProjectRepository(private val projectDao: ProjectDao) {
    val allProjects: Flow<List<ProjectEntity>> = projectDao.getAllProjects()

    suspend fun saveProject(project: ProjectEntity): Long = projectDao.insertProject(project)

    suspend fun deleteProject(id: Long) = projectDao.deleteProjectById(id)
}
