export type Category = { id: string; label: string; icon: string };
export type Memory = { id: string; category: string; title: string; content: string; tags: string[]; updated: string };
export type Priority = { id: string; text: string; done: boolean; project?: string };
export type Reminder = { id: string; text: string; when: string; project?: string };
export type TimelineItem = { id: string; ts: string; direction: "in" | "out"; text: string; tags?: string[] };
export type Project = {
  id: string; name: string; status: "activo" | "pausado" | "bloqueado" | "completado";
  progress?: number; summary: string; nextSteps: string[]; blockers: string[]; updated: string;
};
export type JarvisData = {
  meta: { owner: string; assistant: string; lastSync: string; schemaVersion: number };
  focus: { title: string; summary: string; priorities: Priority[] };
  reminders: Reminder[];
  categories: Category[];
  memories: Memory[];
  timeline: TimelineItem[];
  projects: Project[];
};
export type ViewId = "home" | "memory" | "timeline" | "projects";
