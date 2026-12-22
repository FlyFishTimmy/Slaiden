// Backups: your place lives in the cloud and your two browsers; you can also download a
// copy as a file and load it back. Loading merges it in, the same way your
// partner's copy does, so an old backup can never erase newer progress; it
// only brings back what's missing.

const $ = (id) => document.getElementById(id);
const lastKey = (code) => `slaiden.backup.${code}`;

export const backupFile = (code, save, at = new Date()) => ({ game: 'slaiden', room: code, savedAt: at.toISOString(), save });

/** Reads a backup file's text. Returns { save } or { error }. */
export function readBackup(text, code) {
  let data;
  try { data = JSON.parse(text); } catch { return { error: "That file isn't a Slaiden backup." }; }
  if (!data || data.game !== 'slaiden' || typeof data.save !== 'object') return { error: "That file isn't a Slaiden backup." };
  if (data.room !== code) return { error: `That backup is from room ${data.room}. Open room ${data.room} to load it.` };
  return { save: data.save, savedAt: data.savedAt };
}

export function setupBackup(session) {
  const { store, code } = session;
  const note = () => {
    const last = localStorage.getItem(lastKey(code));
    $('backup-note').textContent = last
      ? `Last backup from this browser: ${new Date(last).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}. Loading a backup only adds back what's missing; it never undoes newer progress.`
      : 'Your world is kept in the cloud and in both your browsers. A backup file is an extra copy, just in case. Loading one only adds back what\u2019s missing.';
  };
  $('backup-save').onclick = () => {
    const now = new Date();
    const blob = new Blob([JSON.stringify(backupFile(code, store.save, now))], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `slaiden-${code}-${now.toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    localStorage.setItem(lastKey(code), now.toISOString());
    note();
    session.ui.toast?.('Backup downloaded 💾');
  };
  $('backup-load').onclick = () => $('backup-file').click();
  $('backup-file').onchange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = readBackup(await file.text(), code);
    if (res.error) return session.ui.toast?.(res.error);
    const changed = store.absorb(res.save);
    session.ui.toast?.(changed ? 'Backup loaded! Anything missing is back 💕' : 'Everything in that backup is already here.');
  };
  note();
}
