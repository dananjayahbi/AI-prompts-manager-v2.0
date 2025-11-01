import { NextRequest, NextResponse } from 'next/server';
import { getServerDb } from '@/lib/server-database';

// GET /api/prompts - Get all prompts
export async function GET() {
  try {
    const db = getServerDb();
    const prompts = db.getAllPrompts();
    return NextResponse.json(prompts);
  } catch (error) {
    console.error('Error getting prompts:', error);
    return NextResponse.json(
      { error: 'Failed to get prompts' },
      { status: 500 }
    );
  }
}

// POST /api/prompts - Create a new prompt
export async function POST(request: NextRequest) {
  try {
    const prompt = await request.json();
    const db = getServerDb();
    db.addPrompt(prompt);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Error creating prompt:', error);
    return NextResponse.json(
      { error: 'Failed to create prompt' },
      { status: 500 }
    );
  }
}
