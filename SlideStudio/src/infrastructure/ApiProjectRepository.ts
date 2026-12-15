
import type { Project } from '../models/Project';
import type { IProjectRepository } from '../models/ports/IProjectRepository';

const API_URL = import.meta.env.VITE_API_URL;

export class ApiProjectRepository implements IProjectRepository {
  async initialize(): Promise<void> {
    // No necesitamos inicializar una base de datos local.
    // Los datos ahora se almacenan en el backend.
  }

  async getAll(): Promise<Project[]> {
    return this.request<Project[]>('/projects');
  }

  async getById(id: string): Promise<Project | undefined> {
    try {
      return await this.request<Project>(
        `/projects/${encodeURIComponent(id)}`
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'NOT_FOUND') {
        return undefined;
      }

      throw error;
    }
  }

  async save(project: Project): Promise<void> {
    await this.request<Project>(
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
