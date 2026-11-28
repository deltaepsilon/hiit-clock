import { NextRequest, NextResponse } from 'next/server';
import type { ExerciseGuide, ExerciseTriageStatus } from '@/data/exercises';
import { verifyAdminRequest } from '@/lib/admin-auth';
import {
  deleteExerciseFromLibrary,
  listAllLibraryExercises,
  saveExerciseToLibrary,
} from '@/lib/exercise-library';

export async function GET(request: NextRequest) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = (searchParams.get('status') || 'all').toLowerCase();
  const sort = (searchParams.get('sort') || 'recent').toLowerCase();
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
  const pageSize = Math.max(1, Math.min(50, Number(searchParams.get('pageSize') || 10) || 10));

  const all = await listAllLibraryExercises();

  const counts = {
    all: all.length,
    pending: all.filter(e => e.triageStatus === 'pending').length,
    approved: all.filter(e => e.triageStatus === 'approved').length,
    rejected: all.filter(e => e.triageStatus === 'rejected').length,
  };

  let filtered = all;
  if (statusFilter === 'pending' || statusFilter === 'unapproved') {
    filtered = filtered.filter(e => e.triageStatus === 'pending');
  } else if (statusFilter === 'approved') {
    filtered = filtered.filter(e => e.triageStatus === 'approved');
  } else if (statusFilter === 'rejected') {
    filtered = filtered.filter(e => e.triageStatus === 'rejected');
  }

  if (q) {
    filtered = filtered.filter(
      e =>
        e.displayName.toLowerCase().includes(q) ||
        e.slug.toLowerCase().includes(q) ||
        e.shortCue.toLowerCase().includes(q) ||
        e.aliases.some(a => a.toLowerCase().includes(q))
    );
  }

  if (sort === 'name') {
    filtered.sort((a, b) => a.displayName.localeCompare(b.displayName));
  } else {
    // 'recent' — newest generated/updated first, then pending before catalog defaults
    filtered.sort((a, b) => {
      const timeDiff = (b.updatedAt ?? 0) - (a.updatedAt ?? 0);
      if (timeDiff !== 0) return timeDiff;
      if (a.triageStatus !== b.triageStatus) {
        if (a.triageStatus === 'pending') return -1;
        if (b.triageStatus === 'pending') return 1;
      }
      return a.displayName.localeCompare(b.displayName);
    });
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return NextResponse.json({
    items,
    counts,
    pagination: {
      page: safePage,
      pageSize,
      total,
      totalPages,
    },
  });
}

export async function PATCH(request: NextRequest) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    exercise?: ExerciseGuide;
    triageStatus?: ExerciseTriageStatus;
  };
  if (!body.exercise || !body.exercise.displayName) {
    return NextResponse.json({ error: 'exercise.displayName is required' }, { status: 400 });
  }

  try {
    const saved = await saveExerciseToLibrary(body.exercise, {
      triageStatus: body.triageStatus ?? body.exercise.triageStatus ?? 'approved',
    });
    return NextResponse.json({ exercise: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const slug = (searchParams.get('slug') || '').trim();
  if (!slug) {
    return NextResponse.json({ error: 'slug is required' }, { status: 400 });
  }

  await deleteExerciseFromLibrary(slug);
  return NextResponse.json({ deleted: slug });
}
