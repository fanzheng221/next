import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db/prisma';

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const [novelCount, videoCount, projectCount] = await Promise.all([
      prisma.novel.count({ where: { userId } }),
      prisma.video.count({ where: { userId } }),
      prisma.project.count({ where: { userId } }),
    ]);

    return NextResponse.json({
      novelCount,
      videoCount,
      projectCount,
    });
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
