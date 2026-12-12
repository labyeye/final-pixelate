export type TaskStatus =
  | "not-started"
  | "in-progress"
  | "done"
  | "issues"
  | "completed"
  | "archived";
export type TaskPriority = "low" | "medium" | "high";

export interface TaskUpdate {
  id: string;
  status: TaskStatus;
  remark?: string;
  completedLink?: string;
  byId?: string | null;
  byName?: string | null;
  at: string | Date;
}

export interface Task {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;

  projectId?: string;
  projectTitle?: string;

  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatar?: string;

  dueDate?: string | Date;

  assetLink?: string;
  completedLink?: string;
  updates?: TaskUpdate[];

  tags?: string[];

  startDate?: string | Date;
  checklist?: { id?: string; text: string; done: boolean }[];
  // Anything the task needs to point at: uploads, photos, videos, links, notes.
  references?: TaskReference[];
  alerts?: import("./task-alerts").AlertRule[];
  alertLog?: { at: string | Date; trigger: string; channel: string; to: string; ok: boolean; error?: string }[];

  createdBy?: string;
  requesterId?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface TaskReference {
  id: string;
  kind: "file" | "image" | "video" | "audio" | "link" | "note";
  title: string;
  url?: string;
  text?: string;
}
