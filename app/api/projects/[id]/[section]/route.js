import { connectDB } from '@/lib/mongodb';
import Project from '@/models/Project';
import { isSection, sanitizeEntry } from '@/lib/sections';
import { errorResponse, httpError } from '@/lib/api';

export const dynamic = 'force-dynamic';

// Add a payment / ad cost / post creating cost to a project
export async function POST(req, { params }) {
  try {
    const { id, section } = await params;
    if (!isSection(section)) throw httpError('Unknown section', 404);
    await connectDB();
    const project = await Project.findById(id);
    if (!project) throw httpError('Project not found', 404);
    const body = await req.json();
    project[section].push(sanitizeEntry(section, body));
    await project.save();
    return Response.json(project, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
