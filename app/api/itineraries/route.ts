// app/api/itineraries/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const itineraries = await prisma.itinerary.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, days: { select: { id: true } } },
  });
  return NextResponse.json(
    itineraries.map((i) => ({ id: i.id, title: i.title, days: i.days.length }))
  );
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();

    // If bookingId provided, check if an itinerary already exists for this booking
    if (body.bookingId) {
      const existingItinerary = await prisma.itinerary.findUnique({
        where: { bookingId: body.bookingId },
      });

      // If exists, delete it first to allow recreation
      if (existingItinerary) {
        await prisma.itinerary.delete({
          where: { id: existingItinerary.id },
        });
      }
    }

    const itinerary = await prisma.itinerary.create({
      data: {
        bookingId: body.bookingId || null,
        title: body.title,
        included: body.included || null,
        excluded: body.excluded || null,
        days: {
          create: body.days.map((d: any) => ({
            dayNumber: d.dayNumber,
            date: d.date ? new Date(d.date) : null,
            destination: d.destination,
            accommodation: d.accommodation || null,
            mealPlan: d.mealPlan || null,
            activities: d.activities || null,
            notes: d.notes || null,
          })),
        },
      },
      include: { days: { orderBy: { dayNumber: 'asc' }, include: { images: true } } },
    });

    return NextResponse.json(itinerary, { status: 201 });
  } catch (e: any) {
    console.error('Itinerary create error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
