
import type { Project } from '../models/Project';
import type { IProjectRepository } from '../models/ports/IProjectRepository';

const API_URL = import.meta.env.VITE_API_URL;

export class ApiProjectRepository implements IProjectRepository {
  async initialize(): Promise<void> {
    // No necesitamos inicializar una base de datos local.
    // Los datos ahora se almacenan en el backend.
  }

  async getAll(): Promise<Project[]> {
  const response = await this.request<{
    success: boolean;
    data: Project[];
  }>('/projects');

  return response.data;
}

  async getById(id: string): Promise<Project | undefined> {
  try {
    const response = await this.request<{
      success: boolean;
      data: Project;
    }>(`/projects/${encodeURIComponent(id)}`);

    return response.data;
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return undefined;
    }

    throw error;
  }
}


async save(project: Project): Promise<void> {
  await this.request<{
    success: boolean;
    message: string;
    data: Project;
  }>(
    `/projects/${encodeURIComponent(project.id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(project),
    }
  );
}


  async delete(id: string): Promise<void> {
  await this.request<void>(
    `/projects/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

async create(project: Project): Promise<Project> {
  const response = await this.request<{
    success: boolean;
    message: string;
    data: Project;
  }>('/projects', {
    method: 'POST',
    body: JSON.stringify({
      name: project.name,
      description: project.description,
    }),
  });

  const createdProject = response.data;

  // Si el proyecto tiene diapositivas iniciales,
  // las guardamos después de crear el proyecto.
  if (project.slide.length > 0) {
    const projectWithSlides: Project = {
      ...createdProject,
      slide: project.slide.map((slide) => ({
        ...slide,
        projectId: createdProject.id,
      })),
    };

    const updatedResponse = await this.request<{
      success: boolean;
      data: Project;
    }>(`/projects/${encodeURIComponent(createdProject.id)}`, {
      method: 'PUT',
      body: JSON.stringify(projectWithSlides),
    });

    return updatedResponse.data;
  }

  return createdProject;
}


  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    if (!API_URL) {
      throw new Error('VITE_API_URL no está configurada.');
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(localStorage.getItem('slidestudio_auth_token')
          ? { Authorization: `Bearer ${localStorage.getItem('slidestudio_auth_token')}` }
          : {}),
        ...options.headers,
      },
    });

    if (response.status === 404) {
      throw new Error('NOT_FOUND');
    }

    if (!response.ok) {
      const errorData: unknown = await response.json().catch(() => null);

      const message =
        typeof errorData === 'object' &&
        errorData !== null &&
        'message' in errorData &&
        typeof errorData.message === 'string'
          ? errorData.message
          : `Error HTTP ${response.status}`;

      throw new Error(message);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }
}
