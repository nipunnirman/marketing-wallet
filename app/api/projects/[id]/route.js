import { connectDB } from '@/lib/mongodb';
import Project from '@/models/Project';
import { pickProject } from '@/lib/sections';
import { errorResponse, httpError } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  try {
    const { id } = await params;
    await connectDB();
    const project = await Project.findById(id).lean();
    if (!project) throw httpError('Project not found', 404);
    return Response.json(project);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    await connectDB();
    const body = await req.json();
    const project = await Project.findByIdAndUpdate(id, pickProject(body), { new: true, runValidators: true });
    if (!project) throw httpError('Project not found', 404);
    return Response.json(project);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { id } = await params;
    await connectDB();
    const project = await Project.findByIdAndDelete(id);
    if (!project) throw httpError('Project not found', 404);
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
