import { NextRequest, NextResponse } from 'next/server';
import { getServerDb } from '@/lib/server-database';

// GET /api/prompts/search/[query] - Search prompts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ query: string }> }
) {
  try {
    const { query } = await params;
    const db = getServerDb();
    const prompts = db.searchPrompts(decodeURIComponent(query));
    return NextResponse.json(prompts);
  } catch (error) {
    console.error('Error searching prompts:', error);
    return NextResponse.json(
      { error: 'Failed to search prompts' },
      { status: 500 }
    );
  }
}
