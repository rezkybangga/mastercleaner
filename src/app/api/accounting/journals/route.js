import { ensureDatabaseInitialized } from '@/lib/db-init';
import { requireAuth } from '@/lib/auth';
import { withTransaction } from '@/lib/db';
import { createJournalEntry } from '@/lib/accounting';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    await ensureDatabaseInitialized();
    const { error, ctx } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const description = String(body.description || '').trim();
    const rawDate = body.entry_date || new Date().toISOString().slice(0, 19).replace('T', ' ');
    const entryDate = rawDate.length === 10 ? `${rawDate} 12:00:00` : rawDate.replace('T', ' ').slice(0, 19);
    const lines = Array.isArray(body.lines) ? body.lines : [];

    if (!description || lines.length < 2) {
      return Response.json(
        { error: 'Keterangan jurnal dan minimal 2 baris akun wajib diisi.' },
        { status: 400 }
      );
    }

    const mappedLines = lines.map((l) => ({
      accountId: Number(l.account_id),
      debit: Number(l.debit || 0),
      credit: Number(l.credit || 0),
      memo: String(l.memo || '').trim() || null,
    }));

    const id = await withTransaction(async (conn) => {
      return createJournalEntry(conn, {
        entryDate,
        description,
        referenceType: 'manual_journal',
        referenceId: null,
        createdBy: ctx.effectiveUser.id,
        lines: mappedLines,
      });
    });

    return Response.json({ id, ok: true }, { status: 201 });
  } catch (error) {
    console.error('POST /api/accounting/journals error:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
