import { and, eq, getTableColumns } from "drizzle-orm";
import { projects, projectMembers, user } from "@cadence/db";
import type { ProjectRole } from "@cadence/types";
import { db } from "./client";
import { listWorkspaceAdminIds } from "./workspaces";

// Create a project and make the creator its lead, in one transaction.
export async function createProject(input: {
  workspaceId: string;
  name: string;
  key: string;
  description?: string;
  icon?: string;
  creatorId: string;
}) {
  return db.transaction(async (tx) => {
    const [project] = await tx
      .insert(projects)
      .values({
        workspaceId: input.workspaceId,
        name: input.name,
        key: input.key,
        description: input.description,
        icon: input.icon,
      })
      .returning();
    if (!project) throw new Error("Failed to create project");

    await tx.insert(projectMembers).values({
      projectId: project.id,
      userId: input.creatorId,
      role: "lead",
    });
    return project;
  });
}

export async function getProject(id: string) {
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return project;
}

export async function getProjectMembership(projectId: string, userId: string) {
  const [membership] = await db
    .select()
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)))
    .limit(1);
  return membership;
}

// The user ids of a project's members (used to resolve @mentions).
export async function listProjectMemberIds(projectId: string) {
  const rows = await db
    .select({ userId: projectMembers.userId })
    .from(projectMembers)
    .where(eq(projectMembers.projectId, projectId));
  return rows.map((r) => r.userId);
}

// A project's explicit members with their user profile and role.
export function listProjectMembers(projectId: string) {
  return db
    .select({
      userId: projectMembers.userId,
      role: projectMembers.role,
      name: user.name,
      email: user.email,
      image: user.image,
      joinedAt: projectMembers.createdAt,
    })
    .from(projectMembers)
    .innerJoin(user, eq(projectMembers.userId, user.id))
    .where(eq(projectMembers.projectId, projectId));
}

// Everyone who can *see* a project, per D1: its explicit members plus the workspace's admins.
// Used to scope live board events to exactly the people allowed to view the project.
export async function listProjectAudience(projectId: string): Promise<string[]> {
  const project = await getProject(projectId);
  if (!project) return [];
  const [members, admins] = await Promise.all([
    listProjectMemberIds(projectId),
    listWorkspaceAdminIds(project.workspaceId),
  ]);
  return [...new Set([...members, ...admins])];
}

// All projects in a workspace (used for workspace admins).
export function listAllProjectsInWorkspace(workspaceId: string) {
  return db.select().from(projects).where(eq(projects.workspaceId, workspaceId));
}

// Projects in a workspace that the user is an explicit member of (used for non-admins).
export function listProjectsForMember(workspaceId: string, userId: string) {
  return db
    .select(getTableColumns(projects))
    .from(projectMembers)
    .innerJoin(projects, eq(projectMembers.projectId, projects.id))
    .where(and(eq(projects.workspaceId, workspaceId), eq(projectMembers.userId, userId)));
}

export async function updateProject(
  id: string,
  patch: { name?: string; key?: string; description?: string; icon?: string },
) {
  const [project] = await db
    .update(projects)
    .set(patch)
    .where(eq(projects.id, id))
    .returning();
  return project;
}

export async function deleteProject(id: string) {
  await db.delete(projects).where(eq(projects.id, id));
}

export async function addProjectMember(projectId: string, userId: string, role: ProjectRole) {
  const [member] = await db
    .insert(projectMembers)
    .values({ projectId, userId, role })
    .onConflictDoNothing()
    .returning();
  return member;
}

export async function updateProjectMemberRole(
  projectId: string,
  userId: string,
  role: ProjectRole,
) {
  const [member] = await db
    .update(projectMembers)
    .set({ role })
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)))
    .returning();
  return member;
}

export async function removeProjectMember(projectId: string, userId: string) {
  // Note (D5): when tasks exist, removing a member should also unassign their tasks in this
  // project. Wired up once the tasks table lands (Step 16+).
  const [removed] = await db
    .delete(projectMembers)
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)))
    .returning();
  return removed;
}
