// Local-only helpers. No requests or synthetic measurements.
export function historySummary(history = []) {
  const recent = (Array.isArray(history) ? history : []).slice(-10);
  const success = recent.filter(s => s.status === 'up').length;
  const timed = recent.filter(s => Number.isFinite(s.latencyMs));
  const averageRttMs = timed.length ? Number((timed.reduce((total, s) => total + s.latencyMs, 0) / timed.length).toFixed(2)) : null;
  const averageLossPct = recent.length ? Number((recent.reduce((total, s) => total + s.packetLossPct, 0) / recent.length).toFixed(1)) : null;
  return { samples: recent.length, responding: success, averageRttMs, averageLossPct };
}

// Spreadsheet formula injection protection for exported untrusted values.
function csvCell(value) {
  let string = String(value ?? '');
  if (/^[\s]*[=+@\-\t\r]/.test(string)) string = "'" + string;
  return '"' + string.replace(/"/g, '""') + '"';
}
export function monitorCsv(device) {
  const header = ['Device', 'IP', 'Timestamp UTC', 'Status', 'Sent', 'Replies', 'RTT ms', 'Packet loss %', 'Source'];
  const rows = (device.history || []).map(s => [device.name, device.address, s.at, s.status, s.sent, s.replies, s.latencyMs ?? '', s.packetLossPct, s.source]);
  return [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
