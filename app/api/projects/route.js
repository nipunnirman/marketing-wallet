import { connectDB } from '@/lib/mongodb';
import Project from '@/models/Project';
import { summarize } from '@/lib/summary';
import { pickProject } from '@/lib/sections';
import { errorResponse } from '@/lib/api';

export const dynamic = 'force-dynamic';

// List all projects with their money summary
export async function GET() {
  try {
    await connectDB();
    const projects = await Project.find().sort({ month: -1, createdAt: 1 }).lean();
    return Response.json(
      projects.map((p) => ({
        _id: p._id,
        name: p.name,
        month: p.month,
        summary: summarize(p),
      }))
    );
  } catch (err) {
    return errorResponse(err);
  }
}

// Create a project
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const project = await Project.create(pickProject(body));
    return Response.json(project, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
