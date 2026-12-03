// app/api/cost-sheets/from-itinerary/[id]/route.ts
// Creates a costing sheet from an existing itinerary (same copy-flow pattern
// as POST /api/itineraries/[id]/copy, but the target is a cost sheet).
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    // Load the source itinerary with its days and linked booking (for pax/client)
    const source = await prisma.itinerary.findUnique({
      where: { id },
      include: {
        days: { orderBy: { dayNumber: 'asc' } },
        booking: { include: { client: true } },
      },
    });
    if (!source) return NextResponse.json({ error: 'Itinerary not found' }, { status: 404 });

    // Map itinerary days onto blank cost-sheet day rows — the user fills in
    // actual costs on the cost sheet edit page, same as a fresh cost sheet.
    const dayRows = source.days.map((d) => ({
      dayNumber: d.dayNumber,
      date: d.date ? new Date(d.date).toISOString().split('T')[0] : null,
      destination: d.destination,
      destinationId: null,
      hotelName: d.accommodation || '',
      adultAccomTotal: 0,
      childAccomTotal: 0,
      singleRoomRate: 0,
      parkFeeAdultTotal: 0,
      parkFeeChildTotal: 0,
      transportTotal: 0,
      hasFlight: false,
      flightAdultPP: 0,
      flightChildPP: 0,
    }));

    const numAdults = source.booking?.numAdults ?? 1;
    const numChildren = source.booking?.numChildren ?? 0;

    const sheet = await prisma.costSheet.create({
      data: {
        bookingId: source.bookingId || null,
        clientId: source.booking?.clientId || null,
        agentId: null,
        bookingRef: source.booking?.bookingRef || null,
        tourTitle: `Cost Sheet: ${source.title}`,
        days: source.days.length || 1,
        numAdults,
        numChildren,
        numPax: numAdults + numChildren,
        boardBasis: 'FB',
        currency: 'USD',
        dayRows: JSON.stringify(dayRows),
        childrenAges: null,
        extras: JSON.stringify([]),
        fileHandlingFee: 0,
        ecoBottle: 0,
        evacInsurance: 0,
        arrivalTransfer: 0,
        departureTransfer: 0,
        flightCostPP: 0,
        maasaiVillage: false,
        maasaiCost: 0,
        subtotal: 0,
        markupPercent: 10,
        markupAmount: 0,
        totalCost: 0,
        perAdultCost: 0,
        perChildCost: 0,
        notes: `Copied from itinerary "${source.title}"`,
      },
      include: {
        client: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingRef: true } },
      },
    });

    return NextResponse.json(sheet, { status: 201 });
  } catch (e: any) {
    console.error('Create cost sheet from itinerary error:', e);
    return NextResponse.json({ error: e.message || 'Failed to create cost sheet' }, { status: 500 });
  }
}
