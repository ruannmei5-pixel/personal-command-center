import { useEffect, useMemo, useRef, useState } from "react";
import "./styles/ccfs-ui-polish.css"; // CCFS_UI_POLISH_77

import {
  Network,
  Binary,
  Globe,
  Gauge,
  Layers,
  Timer,
  KeyRound,
  Type,
  Copy,
  Check,
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  Search,
} from "lucide-react";

/* ============================================================
   HELPERS
   ============================================================ */

function octets(n) {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}

function toIP(n) {
  return octets(n).join(".");
}

function toBinaryIP(n) {
  return octets(n)
    .map((o) => o.toString(2).padStart(8, "0"))
    .join(".");
}

function parseIPv4(text) {
  const parts = text.trim().split(".");
  if (parts.length !== 4) return null;

  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN));
  if (nums.some((n) => Number.isNaN(n) || n > 255)) return null;

  return nums[0] * 16777216 + nums[1] * 65536 + nums[2] * 256 + nums[3];
}

function maskFromPrefix(prefix) {
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

function ipClass(ip) {
  const first = ip >>> 24;
  if (first < 128) return "A";
  if (first < 192) return "B";
  if (first < 224) return "C";
  if (first < 240) return "D (Multicast)";
  return "E (Reserved)";
}

function describeIP(ip) {
  const [a, b] = octets(ip);

  if (a === 0) return "This network (0.0.0.0/8)";
  if (a === 10) return "Private (RFC 1918)";
  if (a === 172 && b >= 16 && b <= 31) return "Private (RFC 1918)";
  if (a === 192 && b === 168) return "Private (RFC 1918)";
  if (a === 127) return "Loopback";
  if (a === 169 && b === 254) return "Link-local (APIPA)";
  if (a >= 224 && a <= 239) return "Multicast";
  if (a >= 240) return "Reserved";
  return "Public";
}

function subnetInfo(ip, prefix) {
  const mask = maskFromPrefix(prefix);
  const wildcard = ~mask >>> 0;
  const network = (ip & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  const total = 2 ** (32 - prefix);

  let usable;
  let first;
  let last;

  if (prefix === 32) {
    usable = 1;
    first = network;
    last = network;
  } else if (prefix === 31) {
    usable = 2;
    first = network;
    last = broadcast;
  } else {
    usable = total - 2;
    first = network + 1;
    last = broadcast - 1;
  }

  return { mask, wildcard, network, broadcast, total, usable, first, last };
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "-";

  if (seconds < 1) return `${(seconds * 1000).toFixed(1)} ms`;

  const total = Math.round(seconds);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  return [
    days && `${days} d`,
    hours && `${hours} h`,
    minutes && `${minutes} m`,
    secs && `${secs} s`,
  ]
    .filter(Boolean)
    .join(" ");
}

function randomInt(max) {
  const limit = Math.floor(0xffffffff / max) * max;
  const buffer = new Uint32Array(1);

  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);

  return buffer[0] % max;
}

/* ============================================================
   SHARED UI
   ============================================================ */

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // Clipboard tidak tersedia (mis. bukan HTTPS), abaikan.
    }
  }

  return (
    <button
      type="button"
      className="copy-button"
      onClick={copy}
      aria-label="Copy"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}

function ResultItem({ label, value }) {
  return (
    <div className="result-item">
      <span className="result-label">{label}</span>

      <div className="result-value">
        <code className="mono">{value}</code>
        <CopyButton text={String(value)} />
      </div>
    </div>
  );
}

/* ============================================================
   NETWORK TOOLS
   ============================================================ */

// 1. SUBNET CALCULATOR
function SubnetTool() {
  const [ipText, setIpText] = useState("192.168.1.10");
  const [prefixText, setPrefixText] = useState("24");

  const ip = parseIPv4(ipText);
  const prefix = /^\d{1,2}$/.test(prefixText) ? Number(prefixText) : NaN;
  const valid = ip !== null && prefix >= 0 && prefix <= 32;

  const info = valid ? subnetInfo(ip, prefix) : null;

  return (
    <div className="tool-form">
      <div className="form-row">
        <label>
          IPv4 address
          <input
            value={ipText}
            onChange={(e) => setIpText(e.target.value)}
            placeholder="192.168.1.10"
            spellCheck={false}
          />
        </label>

        <label>
          Prefix length (CIDR)
          <input
            type="number"
            min="0"
            max="32"
            value={prefixText}
            onChange={(e) => setPrefixText(e.target.value)}
          />
        </label>
      </div>

      {!valid && (
        <p className="tool-error">
          Masukkan IPv4 yang valid (contoh 192.168.1.10) dan prefix 0 sampai 32.
        </p>
      )}

      {info && (
        <div className="result-grid">
          <ResultItem
            label="CIDR notation"
            value={`${toIP(info.network)}/${prefix}`}
          />
          <ResultItem label="Network address" value={toIP(info.network)} />
          <ResultItem label="Broadcast address" value={toIP(info.broadcast)} />
          <ResultItem label="Subnet mask" value={toIP(info.mask)} />
          <ResultItem label="Wildcard mask" value={toIP(info.wildcard)} />
          <ResultItem label="First usable host" value={toIP(info.first)} />
          <ResultItem label="Last usable host" value={toIP(info.last)} />
          <ResultItem
            label="Usable hosts"
            value={info.usable.toLocaleString("id-ID")}
          />
          <ResultItem
            label="Total addresses"
            value={info.total.toLocaleString("id-ID")}
          />
          <ResultItem label="IP class" value={ipClass(ip)} />
          <ResultItem label="IP type" value={describeIP(ip)} />
          <ResultItem label="IP (binary)" value={toBinaryIP(ip)} />
          <ResultItem label="Mask (binary)" value={toBinaryIP(info.mask)} />
        </div>
      )}
    </div>
  );
}

// 2. CIDR CHEAT SHEET
function CidrTool() {
  const rows = [];

  for (let prefix = 8; prefix <= 32; prefix++) {
    const info = subnetInfo(0, prefix);

    rows.push({
      prefix,
      mask: toIP(info.mask),
      wildcard: toIP(info.wildcard),
      total: info.total,
      usable: info.usable,
    });
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Prefix</th>
            <th>Subnet mask</th>
            <th>Wildcard</th>
            <th>Total addresses</th>
            <th>Usable hosts</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={row.prefix}>
              <td className="mono">/{row.prefix}</td>
              <td className="mono">{row.mask}</td>
              <td className="mono">{row.wildcard}</td>
              <td>{row.total.toLocaleString("id-ID")}</td>
              <td>{row.usable.toLocaleString("id-ID")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// 3. NUMBER / IP CONVERTER
const BASE_PATTERNS = {
  2: /^[01]+$/,
  8: /^[0-7]+$/,
  10: /^\d+$/,
  16: /^[0-9a-f]+$/i,
};

const BASE_PREFIX = { 2: "0b", 8: "0o", 10: "", 16: "0x" };

function ConverterTool() {
  const [value, setValue] = useState("192");
  const [base, setBase] = useState("10");
  const [ipText, setIpText] = useState("192.168.1.1");

  const cleaned = value.trim();
  const numericBase = Number(base);
  const valueOk = cleaned !== "" && BASE_PATTERNS[numericBase].test(cleaned);

  const big = valueOk ? BigInt(`${BASE_PREFIX[numericBase]}${cleaned}`) : null;

  const ip = parseIPv4(ipText);

  return (
    <div className="tool-form">
      <h4 className="tool-subtitle">Number base converter</h4>

      <div className="form-row">
        <label>
          Value
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            spellCheck={false}
          />
        </label>

        <label>
          From base
          <select value={base} onChange={(e) => setBase(e.target.value)}>
            <option value="2">Binary (2)</option>
            <option value="8">Octal (8)</option>
            <option value="10">Decimal (10)</option>
            <option value="16">Hexadecimal (16)</option>
          </select>
        </label>
      </div>

      {!valueOk && (
        <p className="tool-error">Nilai tidak sesuai dengan basis yang dipilih.</p>
      )}

      {big !== null && (
        <div className="result-grid">
          <ResultItem label="Binary" value={big.toString(2)} />
          <ResultItem label="Octal" value={big.toString(8)} />
          <ResultItem label="Decimal" value={big.toString(10)} />
          <ResultItem label="Hexadecimal" value={big.toString(16).toUpperCase()} />
        </div>
      )}

      <h4 className="tool-subtitle">IPv4 converter</h4>

      <label>
        IPv4 address
        <input
          value={ipText}
          onChange={(e) => setIpText(e.target.value)}
          spellCheck={false}
        />
      </label>

      {ip === null ? (
        <p className="tool-error">Format IPv4 tidak valid.</p>
      ) : (
        <div className="result-grid">
          <ResultItem label="Binary" value={toBinaryIP(ip)} />
          <ResultItem label="Decimal (32-bit)" value={String(ip)} />
          <ResultItem
            label="Hex"
            value={`0x${ip.toString(16).toUpperCase().padStart(8, "0")}`}
          />
        </div>
      )}
    </div>
  );
}

// 4. PORT & PROTOCOL REFERENCE
const PORTS = [
  ["20", "TCP", "FTP Data", "Transfer data FTP (mode aktif)"],
  ["21", "TCP", "FTP", "Kontrol FTP"],
  ["22", "TCP", "SSH / SFTP", "Remote login terenkripsi"],
  ["23", "TCP", "Telnet", "Remote login tanpa enkripsi"],
  ["25", "TCP", "SMTP", "Pengiriman email antar server"],
  ["53", "TCP/UDP", "DNS", "Resolusi nama domain"],
  ["67", "UDP", "DHCP Server", "Server DHCP"],
  ["68", "UDP", "DHCP Client", "Client DHCP"],
  ["69", "UDP", "TFTP", "Trivial FTP (backup config/IOS)"],
  ["80", "TCP", "HTTP", "Web tanpa enkripsi"],
  ["110", "TCP", "POP3", "Mengambil email"],
  ["123", "UDP", "NTP", "Sinkronisasi waktu"],
  ["143", "TCP", "IMAP", "Mengakses email di server"],
  ["161", "UDP", "SNMP", "Monitoring perangkat jaringan"],
  ["162", "UDP", "SNMP Trap", "Notifikasi SNMP"],
  ["179", "TCP", "BGP", "Border Gateway Protocol"],
  ["389", "TCP/UDP", "LDAP", "Direktori layanan"],
  ["443", "TCP", "HTTPS", "Web terenkripsi (TLS)"],
  ["445", "TCP", "SMB", "Berbagi file Windows"],
  ["514", "UDP", "Syslog", "Pengiriman log"],
  ["520", "UDP", "RIP", "Routing Information Protocol"],
  ["636", "TCP", "LDAPS", "LDAP over TLS"],
  ["993", "TCP", "IMAPS", "IMAP terenkripsi"],
  ["995", "TCP", "POP3S", "POP3 terenkripsi"],
  ["1812", "UDP", "RADIUS Auth", "Autentikasi RADIUS"],
  ["1813", "UDP", "RADIUS Acct", "Accounting RADIUS"],
  ["3306", "TCP", "MySQL", "Database MySQL/MariaDB"],
  ["3389", "TCP", "RDP", "Remote Desktop Windows"],
  ["5432", "TCP", "PostgreSQL", "Database PostgreSQL"],
  ["8080", "TCP", "HTTP Alt", "HTTP alternatif / proxy"],
  ["1", "IP proto", "ICMP", "Ping dan pesan kontrol"],
  ["6", "IP proto", "TCP", "Transmission Control Protocol"],
  ["17", "IP proto", "UDP", "User Datagram Protocol"],
  ["47", "IP proto", "GRE", "Generic Routing Encapsulation"],
  ["50", "IP proto", "ESP", "IPsec Encapsulating Security Payload"],
  ["88", "IP proto", "EIGRP", "Routing protocol Cisco"],
  ["89", "IP proto", "OSPF", "Open Shortest Path First"],
];

function PortsTool() {
  const [search, setSearch] = useState("");

  const keyword = search.trim().toLowerCase();

  const rows = PORTS.filter((row) =>
    row.some((cell) => cell.toLowerCase().includes(keyword))
  );

  return (
    <div>
      <div className="search-box">
        <Search size={18} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari port, layanan, atau protokol..."
        />
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Number</th>
              <th>Type</th>
              <th>Service</th>
              <th>Description</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <tr key={`${row[0]}-${row[1]}-${row[2]}`}>
                <td className="mono">{row[0]}</td>
                <td>{row[1]}</td>
                <td>
                  <strong>{row[2]}</strong>
                </td>
                <td>{row[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {rows.length === 0 && (
          <p className="empty-message">Tidak ada hasil yang cocok.</p>
        )}
      </div>
    </div>
  );
}

// 5. BANDWIDTH / TRANSFER TIME
const SIZE_UNITS = { KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12 };
const SPEED_UNITS = { Kbps: 1e3, Mbps: 1e6, Gbps: 1e9 };

function BandwidthTool() {
  const [size, setSize] = useState("1");
  const [sizeUnit, setSizeUnit] = useState("GB");
  const [speed, setSpeed] = useState("100");
  const [speedUnit, setSpeedUnit] = useState("Mbps");
  const [efficiency, setEfficiency] = useState("90");

  const bytes = Number(size) * SIZE_UNITS[sizeUnit];
  const effective =
    Number(speed) * SPEED_UNITS[speedUnit] * (Number(efficiency) / 100);

  const valid = bytes > 0 && effective > 0;
  const seconds = valid ? (bytes * 8) / effective : 0;

  return (
    <div className="tool-form">
      <div className="form-row">
        <label>
          File size
          <input
            type="number"
            min="0"
            value={size}
            onChange={(e) => setSize(e.target.value)}
          />
        </label>

        <label>
          Unit
          <select
            value={sizeUnit}
            onChange={(e) => setSizeUnit(e.target.value)}
          >
            {Object.keys(SIZE_UNITS).map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-row">
        <label>
          Link speed
          <input
            type="number"
            min="0"
            value={speed}
            onChange={(e) => setSpeed(e.target.value)}
          />
        </label>

        <label>
          Unit
          <select
            value={speedUnit}
            onChange={(e) => setSpeedUnit(e.target.value)}
          >
            {Object.keys(SPEED_UNITS).map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Link efficiency (%) — memperhitungkan overhead protokol
        <input
          type="number"
          min="1"
          max="100"
          value={efficiency}
          onChange={(e) => setEfficiency(e.target.value)}
        />
      </label>

      {valid ? (
        <div className="result-grid">
          <ResultItem label="Estimated time" value={formatDuration(seconds)} />
          <ResultItem
            label="Effective throughput"
            value={`${(effective / 8 / 1e6).toFixed(2)} MB/s`}
          />
        </div>
      ) : (
        <p className="tool-error">Isi ukuran file dan kecepatan dengan angka lebih dari 0.</p>
      )}

      <p className="tool-hint">
        Perhitungan memakai satuan desimal (1 MB = 1.000.000 byte).
      </p>
    </div>
  );
}

/* ============================================================
   PRODUCTIVITY TOOLS
   ============================================================ */

// 6. POMODORO TIMER
function buildModes(durations = {}) {
  return {
    focus: { label: "Focus", minutes: durations.focus || 25 },
    short: { label: "Short break", minutes: durations.short || 5 },
    long: { label: "Long break", minutes: durations.long || 15 },
  };
}

function PomodoroTool({ durations }) {
  const MODES = buildModes(durations);

  const [mode, setMode] = useState("focus");
  const [seconds, setSeconds] = useState(MODES.focus.minutes * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);

  const endRef = useRef(0);

  useEffect(() => {
    if (!running) return;

    const timer = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((endRef.current - Date.now()) / 1000)
      );

      setSeconds(remaining);
    }, 250);

    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (running && seconds <= 0) {
      setRunning(false);

      if (mode === "focus") setSessions((count) => count + 1);
    }
  }, [running, seconds, mode]);

  function chooseMode(next) {
    setMode(next);
    setSeconds(MODES[next].minutes * 60);
    setRunning(false);
  }

  function toggle() {
    if (running) {
      setRunning(false);
      return;
    }

    const startFrom = seconds > 0 ? seconds : MODES[mode].minutes * 60;

    endRef.current = Date.now() + startFrom * 1000;
    setSeconds(startFrom);
    setRunning(true);
  }

  function reset() {
    setSeconds(MODES[mode].minutes * 60);
    setRunning(false);
  }

  const total = MODES[mode].minutes * 60;
  const progress = Math.round(((total - seconds) / total) * 100);

  const minutesText = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secondsText = String(seconds % 60).padStart(2, "0");

  return (
    <div className="timer">
      <div className="mode-switch">
        {Object.entries(MODES).map(([key, item]) => (
          <button
            key={key}
            type="button"
            className={`mode-button ${mode === key ? "active" : ""}`}
            onClick={() => chooseMode(key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="timer-display">
        {minutesText}:{secondsText}
      </div>

      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="form-actions timer-actions">
        <button type="button" className="primary-button" onClick={toggle}>
          {running ? <Pause size={17} /> : <Play size={17} />}
          {running ? "Pause" : "Start"}
        </button>

        <button type="button" className="secondary-button" onClick={reset}>
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      <p className="tool-hint">Focus sessions selesai hari ini: {sessions}</p>
    </div>
  );
}

// 7. PASSWORD GENERATOR
const CHARSETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>?",
};

function generatePassword(length, options) {
  const sets = Object.keys(CHARSETS)
    .filter((key) => options[key])
    .map((key) => CHARSETS[key]);

  if (sets.length === 0) return "";

  const all = sets.join("");
  const chars = sets.map((set) => set[randomInt(set.length)]);

  while (chars.length < length) {
    chars.push(all[randomInt(all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.slice(0, length).join("");
}

function PasswordTool() {
  const [length, setLength] = useState(16);
  const [seed, setSeed] = useState(0);
  const [options, setOptions] = useState({
    upper: true,
    lower: true,
    digits: true,
    symbols: true,
  });

  const password = useMemo(
    () => generatePassword(length, options),
    // seed dipakai untuk memicu pembuatan password baru
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [length, options, seed]
  );

  const poolSize = Object.keys(CHARSETS)
    .filter((key) => options[key])
    .reduce((sum, key) => sum + CHARSETS[key].length, 0);

  const entropy = Math.round(length * Math.log2(poolSize || 1));

  const strength =
    entropy < 40 ? "Weak" : entropy < 60 ? "Fair" : entropy < 80 ? "Good" : "Strong";

  function toggleOption(key) {
    const next = { ...options, [key]: !options[key] };

    // minimal satu jenis karakter harus aktif
    if (!Object.values(next).some(Boolean)) return;

    setOptions(next);
  }

  return (
    <div className="tool-form">
      <div className="password-box">
        <code className="mono password-text">{password}</code>

        <CopyButton text={password} />

        <button
          type="button"
          className="copy-button"
          onClick={() => setSeed((value) => value + 1)}
          aria-label="Generate new password"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      <label>
        Length: {length}
        <input
          type="range"
          min="8"
          max="64"
          value={length}
          onChange={(e) => setLength(Number(e.target.value))}
        />
      </label>

      <div className="check-row">
        {[
          ["upper", "A-Z"],
          ["lower", "a-z"],
          ["digits", "0-9"],
          ["symbols", "!@#$"],
        ].map(([key, label]) => (
          <label className="check-label" key={key}>
            <input
              type="checkbox"
              checked={options[key]}
              onChange={() => toggleOption(key)}
            />
            {label}
          </label>
        ))}
      </div>

      <div className="result-grid">
        <ResultItem label="Strength" value={strength} />
        <ResultItem label="Entropy" value={`${entropy} bits`} />
      </div>
    </div>
  );
}

// 8. TEXT COUNTER
function CounterTool() {
  const [text, setText] = useState("");

  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
  const sentences = (text.match(/[^.!?]+[.!?]+/g) || []).length;
  const readingTime = Math.ceil(words / 200);

  return (
    <div className="tool-form">
      <label>
        Text
        <textarea
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Tempel atau ketik teks di sini..."
        />
      </label>

      <div className="result-grid">
        <ResultItem label="Words" value={words} />
        <ResultItem label="Characters" value={text.length} />
        <ResultItem
          label="Characters (no spaces)"
          value={text.replace(/\s/g, "").length}
        />
        <ResultItem label="Lines" value={lines} />
        <ResultItem label="Sentences" value={sentences} />
        <ResultItem label="Reading time" value={`${readingTime} min`} />
      </div>
    </div>
  );
}

/* ============================================================
   PAGE
   ============================================================ */

const TOOLS = [
  {
    id: "subnet",
    group: "Network",
    name: "Subnet Calculator",
    description: "Hitung network, broadcast, mask, dan jumlah host IPv4.",
    icon: Network,
    Component: SubnetTool,
  },
  {
    id: "cidr",
    group: "Network",
    name: "CIDR Cheat Sheet",
    description: "Tabel prefix /8 sampai /32 beserta mask dan jumlah host.",
    icon: Layers,
    Component: CidrTool,
  },
  {
    id: "converter",
    group: "Network",
    name: "Binary & Hex Converter",
    description: "Konversi biner, oktal, desimal, hex, dan alamat IPv4.",
    icon: Binary,
    Component: ConverterTool,
  },
  {
    id: "ports",
    group: "Network",
    name: "Port & Protocol",
    description: "Daftar port dan nomor protokol yang umum dipakai.",
    icon: Globe,
    Component: PortsTool,
  },
  {
    id: "bandwidth",
    group: "Network",
    name: "Transfer Time",
    description: "Perkiraan waktu transfer file berdasarkan kecepatan link.",
    icon: Gauge,
    Component: BandwidthTool,
  },
  {
    id: "pomodoro",
    group: "Productivity",
    name: "Pomodoro Timer",
    description: "Timer fokus 25 menit dengan jeda pendek dan panjang.",
    icon: Timer,
    Component: PomodoroTool,
  },
  {
    id: "password",
    group: "Productivity",
    name: "Password Generator",
    description: "Buat password acak yang kuat langsung di browser.",
    icon: KeyRound,
    Component: PasswordTool,
  },
  {
    id: "counter",
    group: "Productivity",
    name: "Text Counter",
    description: "Hitung kata, karakter, baris, dan estimasi waktu baca.",
    icon: Type,
    Component: CounterTool,
  },
];

const GROUPS = ["Network", "Productivity"];

function QuickToolsPage({ settings = {} }) {
  const [activeId, setActiveId] = useState("subnet");
  const [toolQuery, setToolQuery] = useState("");
  const visibleTools = TOOLS.filter(t => `${t.name} ${t.group}`.toLowerCase().includes(toolQuery.trim().toLowerCase()));

  const durations = {
    focus: settings.pomodoroFocus,
    short: settings.pomodoroShort,
    long: settings.pomodoroLong,
  };

  const activeTool = TOOLS.find((tool) => tool.id === activeId);
  const ActiveComponent = activeTool.Component;

  return (
    <main className="page-content ccfs-polish-tools">
      <div className="page-title">
        <div>
          <span className="eyebrow">UTILITIES</span>
          <h1>Quick Tools</h1>
          <p>8 tools · local</p>
        </div>
      </div>

      <div className="ccfs-polish-tools-layout">
      <aside className="ccfs-polish-tool-nav panel" aria-label="Tool library">
      <label className="search-box"><Search size={16}/><input aria-label="Search tools" value={toolQuery} onChange={e=>setToolQuery(e.target.value)} placeholder="Find a tool…" /></label>
      {!visibleTools.length && <p className="empty-message">No tools found.</p>}
      {GROUPS.filter(group=>visibleTools.some(t=>t.group===group)).map((group) => (
        <section className="tool-group" key={group}>
          <div className="tool-group-label">{group.toUpperCase()}</div>

          <div className="tools-grid">
            {visibleTools.filter((tool) => tool.group === group).map((tool) => {
              const Icon = tool.icon;

              return (
                <button
                  key={tool.id}
                  className={`tool-tab ${activeId === tool.id ? "active" : ""}`}
                  type="button" aria-pressed={activeId===tool.id} onClick={() => setActiveId(tool.id)}
                >
                  <span className="ccfs-polish-tool-icon"><Icon size={19} /></span>
                  <span>{tool.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      </aside>
      <section className="panel tool-panel" key={activeTool.id}>
        <div className="panel-heading">
          <div>
            <h3>{activeTool.name}</h3>
            <p>{activeTool.description}</p>
          </div>
          <span className="panel-count">{activeTool.group}</span>
        </div>

        <ActiveComponent key={activeTool.id} durations={durations} />
      </section>

      </div>
      <footer className="footer">
        <span>Command Center For Yours Self</span>
        <span>Quick Tools · Runs in your browser</span>
      </footer>
    </main>
  );
}

export default QuickToolsPage;
