// app/api/cost-sheets/[id]/copy/route.ts
// Duplicates an existing cost sheet into a new one (same copy-flow pattern as
// POST /api/itineraries/[id]/copy, but the target is another cost sheet).
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const source = await prisma.costSheet.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingRef: true } },
      },
    });
    if (!source) return NextResponse.json({ error: 'Cost sheet not found' }, { status: 404 });

    const copy = await prisma.costSheet.create({
      data: {
        bookingId: source.bookingId || null,
        clientId: source.clientId || null,
        agentId: source.agentId || null,
        bookingRef: source.bookingRef || null,
        tourTitle: `Copy of ${source.tourTitle}`,
        days: source.days,
        numAdults: source.numAdults,
        numChildren: source.numChildren,
        numPax: source.numPax,
        boardBasis: source.boardBasis,
        currency: source.currency,
        dayRows: source.dayRows,
        childrenAges: source.childrenAges,
        extras: source.extras,
        fileHandlingFee: source.fileHandlingFee,
        ecoBottle: source.ecoBottle,
        evacInsurance: source.evacInsurance,
        arrivalTransfer: source.arrivalTransfer,
        departureTransfer: source.departureTransfer,
        flightCostPP: source.flightCostPP,
        maasaiVillage: source.maasaiVillage,
        maasaiCost: source.maasaiCost,
        subtotal: source.subtotal,
        markupPercent: source.markupPercent,
        markupAmount: source.markupAmount,
        totalCost: source.totalCost,
        perAdultCost: source.perAdultCost,
        perChildCost: source.perChildCost,
        notes: source.notes,
        isOutdated: false,
      },
      include: {
        client: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingRef: true } },
      },
    });

    return NextResponse.json(copy, { status: 201 });
  } catch (e: any) {
    console.error('Cost sheet copy error:', e);
    return NextResponse.json({ error: e.message || 'Failed to copy cost sheet' }, { status: 500 });
  }
}
