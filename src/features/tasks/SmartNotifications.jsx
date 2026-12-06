import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, RefreshCw } from 'lucide-react';
import { localDateKey, notificationFingerprint, taskAlerts, NOTIFICATION_WINDOW_DAYS } from './smartNotificationRules.mjs';
import './smart-notifications.css';

const KEY = 'ccfs:smart-notifications:settings:v1';
function readSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    return { windowDays: NOTIFICATION_WINDOW_DAYS.includes(raw?.windowDays) ? raw.windowDays : 3, desktop: raw?.desktop === true };
  } catch { return { windowDays: 3, desktop: false }; }
}

/** Tasks-only notifications. No AI calls, no backend, no background worker. */
export default function SmartNotifications({ tasks = [] }) {
  const [settings, setSettings] = useState(readSettings);
  const [today, setToday] = useState(localDateKey);
  const [message, setMessage] = useState('');
  const seen = useRef(new Set());
  const permission = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  const alerts = useMemo(() => taskAlerts(tasks, today, settings.windowDays), [tasks, today, settings.windowDays]);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Browser storage disabled; in-memory setting still works. */ }
  }, [settings]);
  useEffect(() => {
    // Only checks while the Tasks page is open. No permission dialog or background work.
    const id = setInterval(() => setToday(localDateKey()), 60000);
    return () => clearInterval(id);
  }, []);

  async function enableDesktop() {
    if (typeof Notification === 'undefined') { setMessage('Browser ini tidak mendukung notifikasi desktop.'); return; }
    let next = Notification.permission;
    try {
      if (next === 'default') next = await Notification.requestPermission();
    } catch { setMessage('Gagal meminta izin notifikasi.'); return; }
    if (next !== 'granted') { setSettings(s => ({ ...s, desktop:false })); setMessage('Izin notifikasi belum diberikan. Daftar pengingat tetap tersedia.'); return; }
    setSettings(s => ({ ...s, desktop:true }));
    setMessage('Notifikasi desktop diaktifkan. Gunakan tombol Kirim ringkasan untuk mengirim satu pengingat.');
  }
  function sendDigest() {
    if (!settings.desktop || typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      setMessage('Aktifkan izin notifikasi desktop terlebih dahulu.'); return;
    }
    if (!alerts.length) { setMessage('Tidak ada tugas yang perlu diingatkan.'); return; }
    const fresh = alerts.filter(a => !seen.current.has(notificationFingerprint(a)));
    if (!fresh.length) { setMessage('Ringkasan untuk tugas yang sama sudah dikirim pada sesi halaman ini.'); return; }
    const overdue = fresh.filter(a => a.kind === 'overdue').length;
    try {
      new Notification('CCFS · Pengingat tugas', {
        body:`${fresh.length} tugas perlu diperhatikan${overdue ? `, termasuk ${overdue} terlambat` : ''}. Buka Tasks & Projects untuk detail.`,
        tag:'ccfs-task-reminders',
      });
      fresh.forEach(a => seen.current.add(notificationFingerprint(a)));
      setMessage('Ringkasan dikirim ke sistem notifikasi browser.');
    } catch { setMessage('Browser menolak notifikasi desktop. Gunakan daftar pengingat di bawah.'); }
  }

  return <details className="ccfs-smart-notify" aria-label="Smart Notifications">
    <summary><Bell size={17}/><strong>Smart Notifications</strong><span>{alerts.length} perlu perhatian</span></summary>
    <div className="ccfs-smart-notify-body">
      <p>Pengingat berdasarkan deadline dari Tasks. Data tetap lokal, tanpa AI atau pengiriman ke server tambahan.</p>
      <div className="ccfs-smart-notify-controls">
        <label>Pengingat deadline
          <select value={settings.windowDays} onChange={e => setSettings(s => ({...s, windowDays:Number(e.target.value)}))}>
            {NOTIFICATION_WINDOW_DAYS.map(n => <option key={n} value={n}>{n === 0 ? 'Hari ini saja' : `Dalam ${n} hari`}</option>)}
          </select>
        </label>
        {settings.desktop ? <button type="button" className="secondary-button" onClick={() => {setSettings(s => ({...s,desktop:false}));setMessage('Notifikasi desktop dimatikan untuk CCFS.');}}><BellOff size={14}/> Matikan desktop</button> : <button type="button" className="secondary-button" onClick={enableDesktop}><Bell size={14}/> Aktifkan desktop</button>}
        <button type="button" className="secondary-button" onClick={sendDigest} disabled={!settings.desktop || !alerts.length}><RefreshCw size={14}/> Kirim ringkasan</button>
      </div>
      <p className="ccfs-smart-notify-status" role="status">{message || `Izin browser: ${permission}. Desktop: ${settings.desktop ? 'aktif' : 'mati'}.`}</p>
      {!alerts.length ? <p>Tidak ada deadline dalam rentang ini atau tugas terlambat.</p> : <ul>{alerts.map(a => <li key={a.id}><strong>{a.title}</strong><span>{a.days < 0 ? `Terlambat ${-a.days} hari` : a.days === 0 ? 'Deadline hari ini' : `Dalam ${a.days} hari`} · {a.deadline} · {a.priority}</span></li>)}</ul>}
      <p className="ccfs-smart-notify-note">Notifikasi desktop hanya dikirim jika kamu menekan Kirim ringkasan. Halaman harus terbuka; bukan push notification saat browser ditutup. Pengingat dibatasi satu kali per tugas/deadline selama halaman ini terbuka.</p>
    </div>
  </details>;
}
