import { NextRequest, NextResponse } from 'next/server';
import { getServerDb } from '@/lib/server-database';

// GET /api/prompts/filter/favorites - Get favorite prompts
export async function GET() {
  try {
    const db = getServerDb();
    const prompts = db.getFavoritePrompts();
    return NextResponse.json(prompts);
  } catch (error) {
    console.error('Error getting favorites:', error);
    return NextResponse.json(
      { error: 'Failed to get favorites' },
      { status: 500 }
    );
  }
}
