// app/api/park-fee-seasons/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if ((session.user as any)?.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;

  try {
    // Check if any park fees reference this season before deleting
    const linked = await prisma.parkFee.count({ where: { seasonId: id } });
    if (linked > 0) {
      return NextResponse.json(
        { error: `Cannot delete season: ${linked} park fee(s) are linked to it.` },
        { status: 400 }
      );
    }

    await prisma.parkFeeSeason.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
