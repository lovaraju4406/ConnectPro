import { NextResponse } from "next/server";

let projects = [];

export async function GET() {
  return NextResponse.json(projects);
}

export async function POST(req) {
  try {
    const body = await req.json();

    const newProject = {
      _id: Date.now().toString(),
      ...body,
      createdAt: new Date(),
    };

    projects.push(newProject);

    return NextResponse.json(newProject, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: "Failed to create project" },
      { status: 500 }
    );
  }
}