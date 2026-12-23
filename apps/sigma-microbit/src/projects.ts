export interface Project {
  id: string;
  name: string;
  code: string;
  createdAt: number;
  updatedAt: number;
}

export interface ProjectStore {
  projects: Project[];
  activeId: string;
}

const projectsKey = "sigma-microbit-projects-v1";
const activeKey = "sigma-microbit-active-project-v1";
const legacyKey = "sigma-microbit-code";

const makeId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);

export function createProject(name: string, code: string): Project {
  const now = Date.now();
  return {
    id: makeId(),
    name,
    code,
    createdAt: now,
    updatedAt: now,
  };
}

function isProject(value: unknown): value is Project {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const project = value as Record<string, unknown>;
  return (
    typeof project.id === "string" &&
    typeof project.name === "string" &&
    typeof project.code === "string" &&
    typeof project.createdAt === "number" &&
    typeof project.updatedAt === "number"
  );
}

export function loadProjectStore(starterCode: string): ProjectStore {
  try {
    const raw = window.localStorage.getItem(projectsKey);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const projects = parsed.filter(isProject);
        if (projects.length > 0) {
          const activeId = window.localStorage.getItem(activeKey);
          return {
            projects,
            activeId: projects.some((project) => project.id === activeId)
              ? (activeId as string)
              : projects[0].id,
          };
        }
      }
    }
    const legacy = window.localStorage.getItem(legacyKey);
    const hasLegacy = Boolean(legacy && legacy.trim());
    const first = createProject(
      hasLegacy ? "My first project" : "Sigma starter",
      hasLegacy ? (legacy as string) : starterCode,
    );
    const store = { projects: [first], activeId: first.id };
    persistProjectStore(store);
    return store;
  } catch {
    const first = createProject("Sigma starter", starterCode);
    return { projects: [first], activeId: first.id };
  }
}

export function persistProjectStore(store: ProjectStore): boolean {
  try {
    window.localStorage.setItem(projectsKey, JSON.stringify(store.projects));
    window.localStorage.setItem(activeKey, store.activeId);
    return true;
  } catch {
    return false;
  }
}

export function projectDownloadName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return (slug || "microbit-project") + ".py";
}
