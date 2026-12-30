import { connectDB } from '@/lib/mongodb';
import Project from '@/models/Project';
import { isSection, sanitizeEntry } from '@/lib/sections';
import { errorResponse, httpError } from '@/lib/api';

export const dynamic = 'force-dynamic';

async function load(params) {
  const { id, section, entryId } = await params;
  if (!isSection(section)) throw httpError('Unknown section', 404);
  await connectDB();
  const project = await Project.findById(id);
  if (!project) throw httpError('Project not found', 404);
  const entry = project[section].id(entryId);
  if (!entry) throw httpError('Entry not found', 404);
  return { project, section, entry, entryId };
}

export async function PATCH(req, { params }) {
  try {
    const { project, section, entry } = await load(params);
    const body = await req.json();
    entry.set(sanitizeEntry(section, body, true));
    await project.save();
    return Response.json(project);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { project, section, entryId } = await load(params);
    project[section].pull(entryId);
    await project.save();
    return Response.json(project);
  } catch (err) {
    return errorResponse(err);
  }
}
