// Phase 5.5.2: pure, client-side decisions; never retry an AI request automatically.
export function sameMessages(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right)) return false;
  return left.length === right.length && left.every((m, i) =>
    (m?.role === 'user' || m?.role === 'assistant') &&
    m.role === right[i]?.role && m.content === right[i]?.content);
}
export function canRetrySavedUser(conversation, expectedText, expectedProvider) {
  if (!conversation || conversation.provider !== expectedProvider || !Array.isArray(conversation.messages)) return false;
  const last = conversation.messages.at(-1);
  return Boolean(last?.role === 'user' && last.content === expectedText && conversation.messages.length <= 99);
}
export function classifyRecoveryError(error) {
  const status = Number(error?.status || 0);
  const code = String(error?.code || '').toLowerCase();
  if (status === 401) return 'Sesi akun berakhir. Login kembali, lalu buka ulang percakapan.';
  if (status === 409 || code === 'invalid_context') return 'Data atau izin berubah. Perbarui percakapan dan persetujuan Smart Context.';
  if (status === 429 || code === 'rate_limited' || code === 'ai_rate_limited') return 'Batas permintaan tercapai. Coba lagi secara manual setelah jeda.';
  if (status === 504 || code === 'provider_timeout' || error?.name === 'TimeoutError') return 'AI terlalu lama merespons. Permintaan mungkin sudah diproses; jangan mengirim ulang tanpa mengecek.';
  if (status === 503 || code === 'provider_unreachable') return 'Layanan AI belum dapat dihubungi. Periksa AI Health Monitor sebelum mencoba lagi.';
  if (code === 'provider_auth' || code === 'not_configured') return 'Konfigurasi akses AI bermasalah. Periksa pengaturan provider di backend.';
  if (code === 'model_not_found') return 'Model AI tidak tersedia. Periksa nama model pada konfigurasi backend.';
  if (status >= 500) return 'Server AI mengalami kesalahan. Periksa koneksi dan status backend.';
  return error?.message || 'Permintaan tidak selesai. Periksa pesan dan koneksi sebelum mencoba lagi.';
}
