import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Project } from "../src/models/Project";
import type { Slide } from "../src/models/Slide";

import { PresentationExporter } from "./infrastructure/PresentationExporter";
import { useProjectController } from "../src/controllers/useProjectController";

// import EditorView from './containers/EditorView';
import EditorView from "./views/containers/EditorView";
import PresentationView from "./views/containers/PresentationView";

import { ApiProjectRepository } from "./infrastructure/ApiProjectRepository";
import LoginView from "./views/containers/LoginView";
import { createAccount, getAuthStatus, signIn, validateSession } from "./infrastructure/authClient";

function AuthenticatedApp({ onLogout }: { onLogout: () => void }) {
  const repository = useMemo(() => new ApiProjectRepository(), []);
  const exporter = useMemo(() => new PresentationExporter(), []);

  const { projects: loadedProjects, loading, error, refreshProjects } =
    useProjectController(repository);
  const [projects, setProjects] = useState<Project[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingProject = useRef<Project | null>(null);
  const saveRunning = useRef(false);

  useEffect(() => setProjects(loadedProjects), [loadedProjects]);

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
  }, []);

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );

  const [isPresentation, setIsPresentation] = useState(false);

  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId,
  );

  async function createProject() {
    const name = window.prompt("Nombre del proyecto:");

    if (!name?.trim()) return;

    const now = new Date().toISOString();

    const projectId = crypto.randomUUID();

    const coverSlide: Slide = {
      id: crypto.randomUUID(),
      projectId,
      title: name.trim(),
      content: "Subtítulo de la presentación",
      type: "title",
      layout: "text-only",
      author: "",
      topic: name.trim(),
      date: now,
      order: 0,
      createdAt: now,
      updatedAt: now,
    };

    const project: Project = {
      id: projectId,
      name: name.trim(),
      description: "",
      slide: [coverSlide],
      createdAt: now,
      updatedAt: now,
    };

    try {
      await repository.initialize();
      const createdProject = await repository.create(project);

      await refreshProjects();

      setSelectedProjectId(createdProject.id);
    } catch (err: unknown) {
      console.error("No se pudo crear el proyecto:", err);
      window.alert("No se pudo crear el proyecto.");
    }
  }

  const saveProject = useCallback((updatedProject: Project) => {
    // Actualiza la vista en memoria para que el editor nunca espere a Neon.
    setProjects((current) => current.map((project) =>
      project.id === updatedProject.id ? updatedProject : project,
    ));
    pendingProject.current = updatedProject;

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      if (saveRunning.current) return;

      saveRunning.current = true;
      void (async () => {
        try {
          while (pendingProject.current) {
            const snapshot = pendingProject.current;
            pendingProject.current = null;
            await repository.save(snapshot);
          }
        } catch (err: unknown) {
          console.error("No se pudo guardar el proyecto:", err);
          window.alert("No se pudieron guardar los cambios. Revisa tu conexión e inténtalo de nuevo.");
        } finally {
          saveRunning.current = false;
          // Persist any edits made while a previous request was in flight.
          if (pendingProject.current && !saveTimer.current) {
            saveTimer.current = setTimeout(() => {
              saveTimer.current = null;
              saveProject(pendingProject.current!);
            }, 350);
          }
        }
      })();
    }, 350);
  }, [repository]);

  const exitPresentation = useCallback(() => {
    setIsPresentation(false);
  }, []);

  if (loading && projects.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <p className="text-slate-600">Cargando proyectos...</p>
      </div>
    );
  }

  if (selectedProject && isPresentation) {
    return (
      <PresentationView project={selectedProject} onExit={exitPresentation} />
    );
  }

  if (selectedProject) {
    return (
      <EditorView
        project={selectedProject}
        onProjectChange={saveProject}
        onStartPresentation={() => setIsPresentation(true)}
        onBack={() => setSelectedProjectId(null)}
        exporter={exporter}
        onLogout={onLogout}
      />
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-slate-950 text-white px-8 py-6">
        <h1 className="text-3xl font-bold">SlideStudio</h1>

        <p className="text-slate-300 mt-2">
          Crea, edita y presenta tus diapositivas.
        </p>
      </header>

      <section className="max-w-6xl mx-auto p-8">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Mis proyectos</h2>

            <p className="text-slate-500 mt-1">
              Tus presentaciones guardadas en la nube de neon
            </p>
          </div>

          <button
            onClick={createProject}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg font-semibold"
          >
            + Nuevo proyecto
          </button>
          <button
            onClick={onLogout}
            className="bg-blue-600 rounded-lg border border-slate-600 px-4 py-3  text-white font-semibold hover:bg-slate-800"
          >
            Cerrar sesión
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {projects.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <h3 className="text-xl font-semibold text-slate-700">
              Todavía no tienes proyectos
            </h3>

            <p className="text-slate-500 mt-2">
              Crea tu primera presentación para comenzar.
            </p>

            <button
              onClick={createProject}
              className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg"
            >
              Crear mi primera presentación
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <article
                key={project.id}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition"
              >
                <div className="w-full h-32 rounded-lg bg-gradient-to-br from-blue-950 to-blue-600 flex items-center justify-center mb-5">
                  <span className="text-white text-2xl font-bold">
                    SlideStudio
                  </span>
                </div>

                <h3 className="font-bold text-lg text-slate-800">
                  {project.name}
                </h3>

                <p className="text-sm text-slate-500 mt-2">
                  {project.slide.length} diapositivas
                </p>

                <button
                  onClick={() => setSelectedProjectId(project.id)}
                  className="w-full mt-5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2"
                >
                  Abrir proyecto
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('slidestudio_auth_token'));
  const [ready, setReady] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const existingToken = localStorage.getItem('slidestudio_auth_token');
        if (existingToken) {
          try {
            await validateSession(existingToken);
            if (active) setToken(existingToken);
            return;
          } catch {
            localStorage.removeItem('slidestudio_auth_token');
          }
        }
        const status = await getAuthStatus();
        if (active) setNeedsSetup(status.needsSetup);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'No se pudo conectar con el servidor.');
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => { active = false; };
  }, []);

  async function handleAuth(email: string, password: string, mode: 'login' | 'register') {
    setLoading(true);
    setError(null);
    try {
      const session = mode === 'register'
        ? await createAccount(email, password)
        : await signIn(email, password);
      localStorage.setItem('slidestudio_auth_token', session.token);
      setToken(session.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('slidestudio_auth_token');
    setToken(null);
    setError(null);
  }

  if (!ready) {
    return <main className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600">Comprobando acceso…</main>;
  }

  if (token) return <AuthenticatedApp onLogout={logout} />;
  return <LoginView needsSetup={needsSetup} onSubmit={handleAuth} error={error} loading={loading} />;
}
