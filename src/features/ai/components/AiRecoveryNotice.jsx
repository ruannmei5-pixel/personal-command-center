import { AlertTriangle, RefreshCw, Save } from 'lucide-react';
import '../ai-recovery.css';

export default function AiRecoveryNotice({ recovery, disabled, onRetry, onSave, onVerify }) {
  if (!recovery) return null;
  return <section className="ccfs-ai-recovery" role="status" aria-label="Pemulihan AI">
    <div className="ccfs-ai-recovery-title"><AlertTriangle size={16}/><strong>{recovery.kind === 'retry' ? 'Jawaban AI belum diterima' : recovery.kind === 'verify' ? 'Status pesan belum pasti' : 'Jawaban belum dipastikan tersimpan'}</strong></div>
    <p>{recovery.kind === 'retry'
      ? 'Pesan terakhir sudah tersimpan sebagai pesan pengguna. Percobaan ulang dilakukan hanya setelah konfirmasi, tanpa menggandakan pesan.'
      : recovery.kind === 'verify' ? 'Periksa kembali ke server apakah pesan pengguna sudah tersimpan. Tidak ada panggilan ke model AI.'
      : 'Jawaban sudah terlihat di layar. Coba simpan ulang tanpa menghubungi model AI lagi.'}</p>
    <button className="secondary-button" type="button" disabled={disabled} onClick={recovery.kind === 'retry' ? onRetry : recovery.kind === 'verify' ? onVerify : onSave}>
      {recovery.kind !== 'save' ? <RefreshCw size={14}/> : <Save size={14}/>}
      {recovery.kind === 'retry' ? 'Tinjau & coba lagi' : recovery.kind === 'verify' ? 'Periksa status pesan' : 'Periksa & simpan jawaban'}
    </button>
    <small>Tidak ada permintaan ulang otomatis. Jika ragu, buka kembali Chat History terlebih dahulu.</small>
  </section>;
}
