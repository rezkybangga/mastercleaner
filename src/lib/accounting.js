/**
 * Helper Akuntansi Double-Entry untuk MasterCleaner
 */

export async function getAccountIdByCode(conn, code) {
  const [rows] = await conn.execute('SELECT id FROM accounts WHERE code = ? LIMIT 1', [code]);
  return rows[0]?.id || null;
}

export async function createJournalEntry(
  conn,
  { entryDate, description, referenceType = 'manual', referenceId = null, createdBy = null, lines = [] }
) {
  if (!Array.isArray(lines) || lines.length < 2) {
    throw new Error('Jurnal minimal harus memiliki 2 baris (debit & kredit).');
  }

  let totalDebit = 0;
  let totalCredit = 0;

  for (const line of lines) {
    const d = Math.round(Number(line.debit || 0) * 100) / 100;
    const c = Math.round(Number(line.credit || 0) * 100) / 100;
    if (d < 0 || c < 0) throw new Error('Nilai debit/kredit tidak boleh negatif.');
    if (d === 0 && c === 0) continue;
    totalDebit += d;
    totalCredit += c;
  }

  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    throw new Error(`Jurnal tidak seimbang: Debit (${totalDebit}) != Kredit (${totalCredit})`);
  }

  const [res] = await conn.execute(
    `INSERT INTO journal_entries (entry_date, description, reference_type, reference_id, created_by)
     VALUES (?, ?, ?, ?, ?)`,
    [entryDate, description, referenceType, referenceId, createdBy]
  );

  const journalEntryId = res.insertId;

  for (const line of lines) {
    const d = Math.round(Number(line.debit || 0) * 100) / 100;
    const c = Math.round(Number(line.credit || 0) * 100) / 100;
    if (d === 0 && c === 0) continue;
    await conn.execute(
      `INSERT INTO journal_lines (journal_entry_id, account_id, debit, credit, memo)
       VALUES (?, ?, ?, ?, ?)`,
      [journalEntryId, line.accountId, d, c, line.memo || null]
    );
  }

  return journalEntryId;
}

export async function deleteJournalsByReference(conn, referenceType, referenceId) {
  const [entries] = await conn.execute(
    'SELECT id FROM journal_entries WHERE reference_type = ? AND reference_id = ?',
    [referenceType, referenceId]
  );
  for (const entry of entries) {
    await conn.execute('DELETE FROM journal_lines WHERE journal_entry_id = ?', [entry.id]);
    await conn.execute('DELETE FROM journal_entries WHERE id = ?', [entry.id]);
  }
}
