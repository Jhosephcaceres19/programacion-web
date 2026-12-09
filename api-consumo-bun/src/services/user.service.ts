
import { API_CONFIG } from "../config/api.config";

import type {
  User,
  UserListResponse,
  UserResponse,
  CreateUserDTO,
  CreateUserResponse,
  UpdateUserDTO,
  UpdateUserResponse,
} from "../types/user.types";

const BASE_URL = API_CONFIG.BASE_URL;

// Función reutilizable para realizar peticiones HTTP
async function request<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Error HTTP: ${response.status} ${response.statusText}`,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

// READ: obtener todos los usuarios
export async function obtenerUsuarios(): Promise<UserListResponse> {
  return request<UserListResponse>("/users?page=2");
}

// READ: obtener un usuario por ID
export async function obtenerUsuario(id: number): Promise<User> {
  const response = await request<UserResponse>(`/users/${id}`);

  return response.data;
}

// CREATE: crear un usuario
export async function crearUsuario(
  usuario: CreateUserDTO,
): Promise<CreateUserResponse> {
  return request<CreateUserResponse>("/users", {
    method: "POST",
    body: JSON.stringify(usuario),
  });
}

// UPDATE: actualizar un usuario completo
export async function actualizarUsuario(
  id: number,
  usuario: UpdateUserDTO,
): Promise<UpdateUserResponse> {
  return request<UpdateUserResponse>(`/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(usuario),
  });
}

// UPDATE: modificar parcialmente un usuario
export async function modificarUsuario(
  id: number,
  usuario: Partial<UpdateUserDTO>,
): Promise<UpdateUserResponse> {
  return request<UpdateUserResponse>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(usuario),
  });
}

// DELETE: eliminar un usuario
export async function eliminarUsuario(id: number): Promise<void> {
  return request<void>(`/users/${id}`, {
    method: "DELETE",
  });
}
