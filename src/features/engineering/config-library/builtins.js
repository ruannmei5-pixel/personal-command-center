// Built-in educational examples. Stored separately from editable user entries.
// Always review firmware version, interfaces, and access safety before use.
export const BUILTIN_CONFIGS = [
  {
    "id": "builtin:identity-v7",
    "title": "Identity & safe inspection",
    "version": "RouterOS v7",
    "category": "RouterOS Basics",
    "tags": [
      "identity",
      "show"
    ],
    "description": "Contoh administrasi dasar; cek status sebelum dan sesudah perubahan.",
    "code": "/system identity print\n/interface print\n/ip address print\n/system resource print",
    "source": "builtin"
  },
  {
    "id": "builtin:bridge-v6",
    "title": "Basic bridge (v6)",
    "version": "RouterOS v6",
    "category": "Bridge",
    "tags": [
      "bridge",
      "lan"
    ],
    "description": "Bridge sederhana untuk dua port LAN. Jangan masukkan interface uplink tanpa mengecek desain jaringan.",
    "code": "/interface bridge add name=bridge-lan\n/interface bridge port add bridge=bridge-lan interface=ether2\n/interface bridge port add bridge=bridge-lan interface=ether3\n/ip address add address=192.168.10.1/24 interface=bridge-lan",
    "source": "builtin"
  },
  {
    "id": "builtin:bridge-v7",
    "title": "Basic bridge (v7)",
    "version": "RouterOS v7",
    "category": "Bridge",
    "tags": [
      "bridge",
      "lan"
    ],
    "description": "Membuat bridge LAN. Pastikan port yang dipilih bukan port manajemen aktif jika perubahan dilakukan dari jauh.",
    "code": "/interface bridge add name=bridge-lan\n/interface bridge port add bridge=bridge-lan interface=ether2\n/interface bridge port add bridge=bridge-lan interface=ether3\n/ip address add address=192.168.10.1/24 interface=bridge-lan",
    "source": "builtin"
  },
  {
    "id": "builtin:vlan-v7",
    "title": "VLAN interfaces on trunk (v7)",
    "version": "RouterOS v7",
    "category": "VLAN",
    "tags": [
      "vlan",
      "trunk",
      "802.1q"
    ],
    "description": "Contoh dua VLAN di atas bridge atau trunk yang sudah disiapkan. Ini bukan konfigurasi lengkap bridge VLAN filtering.",
    "code": "/interface vlan add name=vlan10 vlan-id=10 interface=bridge-lan\n/interface vlan add name=vlan20 vlan-id=20 interface=bridge-lan\n/ip address add address=192.168.10.1/24 interface=vlan10\n/ip address add address=192.168.20.1/24 interface=vlan20",
    "source": "builtin"
  },
  {
    "id": "builtin:vlan-v6",
    "title": "VLAN subinterfaces (v6)",
    "version": "RouterOS v6",
    "category": "VLAN",
    "tags": [
      "vlan",
      "802.1q"
    ],
    "description": "Subinterface VLAN pada port trunk untuk lab dengan port yang sesuai.",
    "code": "/interface vlan add name=vlan10 interface=ether2 vlan-id=10\n/interface vlan add name=vlan20 interface=ether2 vlan-id=20\n/ip address add address=192.168.10.1/24 interface=vlan10\n/ip address add address=192.168.20.1/24 interface=vlan20",
    "source": "builtin"
  },
  {
    "id": "builtin:dhcp-v7",
    "title": "DHCP LAN server (v7)",
    "version": "RouterOS v7",
    "category": "DHCP",
    "tags": [
      "dhcp",
      "lan"
    ],
    "description": "Server DHCP untuk lab LAN privat. Pastikan tidak sudah ada DHCP server lain pada segment yang sama.",
    "code": "/ip pool add name=lan-pool ranges=192.168.10.100-192.168.10.200\n/ip dhcp-server add name=dhcp-lan interface=bridge-lan address-pool=lan-pool disabled=no\n/ip dhcp-server network add address=192.168.10.0/24 gateway=192.168.10.1 dns-server=192.168.10.1",
    "source": "builtin"
  },
  {
    "id": "builtin:dhcp-v6",
    "title": "DHCP server status (v6)",
    "version": "RouterOS v6",
    "category": "DHCP",
    "tags": [
      "dhcp",
      "diagnostics"
    ],
    "description": "Perintah read-only untuk mengecek pool, lease, dan server DHCP.",
    "code": "/ip dhcp-server print detail\n/ip dhcp-server lease print\n/ip pool print",
    "source": "builtin"
  },
  {
    "id": "builtin:nat-v7",
    "title": "NAT masquerade (v7)",
    "version": "RouterOS v7",
    "category": "NAT",
    "tags": [
      "nat",
      "wan"
    ],
    "description": "Masquerade LAN privat menuju uplink. Pastikan nama interface WAN sesuai jaringan milikmu.",
    "code": "/ip firewall nat add chain=srcnat out-interface=ether1 action=masquerade comment=\"LAN outbound NAT\"\n/ip firewall nat print stats",
    "source": "builtin"
  },
  {
    "id": "builtin:nat-v6",
    "title": "NAT inspection (v6)",
    "version": "RouterOS v6",
    "category": "NAT",
    "tags": [
      "nat",
      "diagnostics"
    ],
    "description": "Periksa rule dan counter NAT, tidak mengubah firewall.",
    "code": "/ip firewall nat print detail\n/ip firewall nat print stats",
    "source": "builtin"
  },
  {
    "id": "builtin:firewall-v7",
    "title": "Firewall connection-state inspection",
    "version": "RouterOS v7",
    "category": "Firewall",
    "tags": [
      "firewall",
      "state"
    ],
    "description": "Contoh filter dengan koneksi established/related. Jangan menerapkan kebijakan drop tanpa memastikan akses administrasi.",
    "code": "/ip firewall filter add chain=input connection-state=established,related action=accept comment=\"Allow established/related\"\n/ip firewall connection print count-only\n/ip firewall filter print stats",
    "source": "builtin"
  },
  {
    "id": "builtin:firewall-v6",
    "title": "Firewall rules audit (v6)",
    "version": "RouterOS v6",
    "category": "Firewall",
    "tags": [
      "firewall",
      "audit"
    ],
    "description": "Perintah read-only untuk meninjau filter rules dan address-list.",
    "code": "/ip firewall filter print detail\n/ip firewall filter print stats\n/ip firewall address-list print",
    "source": "builtin"
  },
  {
    "id": "builtin:route-v6",
    "title": "Static route (v6)",
    "version": "RouterOS v6",
    "category": "Static Routing",
    "tags": [
      "routing",
      "static"
    ],
    "description": "Rute ke jaringan dokumentasi untuk contoh di lab. Ganti next-hop sesuai topologi.",
    "code": "/ip route add dst-address=192.0.2.0/24 gateway=10.0.0.2 comment=\"Example route\"\n/ip route print detail",
    "source": "builtin"
  },
  {
    "id": "builtin:route-v7",
    "title": "Static route (v7)",
    "version": "RouterOS v7",
    "category": "Static Routing",
    "tags": [
      "routing",
      "static"
    ],
    "description": "Rute contoh untuk lab dan pemeriksaan tabel routing.",
    "code": "/ip route add dst-address=198.51.100.0/24 gateway=10.0.0.2 comment=\"Example route\"\n/routing route print detail",
    "source": "builtin"
  },
  {
    "id": "builtin:ospf-v6",
    "title": "OSPF neighbors (v6)",
    "version": "RouterOS v6",
    "category": "OSPF",
    "tags": [
      "ospf",
      "neighbor",
      "diagnostics"
    ],
    "description": "Periksa status neighbor, interface, dan instance RouterOS v6.",
    "code": "/routing ospf neighbor print detail\n/routing ospf interface print\n/routing ospf instance print",
    "source": "builtin"
  },
  {
    "id": "builtin:ospf-v7",
    "title": "OSPFv2 backbone template (v7)",
    "version": "RouterOS v7",
    "category": "OSPF",
    "tags": [
      "ospf",
      "area0"
    ],
    "description": "Contoh area backbone dengan interface-template. Ganti router-id dan network sesuai desain.",
    "code": "/routing ospf instance add name=ospf-main version=2 router-id=10.0.0.1\n/routing ospf area add name=backbone area-id=0.0.0.0 instance=ospf-main\n/routing ospf interface-template add networks=10.0.0.0/30 area=backbone\n/routing ospf neighbor print",
    "source": "builtin"
  },
  {
    "id": "builtin:bgp-v6",
    "title": "BGP peers inspection (v6)",
    "version": "RouterOS v6",
    "category": "BGP",
    "tags": [
      "bgp",
      "peer"
    ],
    "description": "Perintah read-only untuk melihat status peer dan advertised routes.",
    "code": "/routing bgp peer print detail\n/routing bgp peer print status",
    "source": "builtin"
  },
  {
    "id": "builtin:bgp-v7",
    "title": "BGP sessions inspection (v7)",
    "version": "RouterOS v7",
    "category": "BGP",
    "tags": [
      "bgp",
      "session"
    ],
    "description": "RouterOS v7 memakai connection/session, tidak sama dengan peer v6. Sintaks detail berbeda menurut versi minor.",
    "code": "/routing bgp connection print detail\n/routing bgp session print detail\n/routing route print where bgp",
    "source": "builtin"
  },
  {
    "id": "builtin:vrrp-v7",
    "title": "VRRP virtual gateway (v7)",
    "version": "RouterOS v7",
    "category": "VRRP",
    "tags": [
      "vrrp",
      "failover"
    ],
    "description": "Contoh VRRP di LAN privat; router pasangan harus punya VRID yang sama dengan prioritas berbeda.",
    "code": "/interface vrrp add name=vrrp10 interface=bridge-lan vrid=10 priority=120\n/ip address add address=192.168.10.254/32 interface=vrrp10\n/interface vrrp print detail",
    "source": "builtin"
  },
  {
    "id": "builtin:vpn-v7",
    "title": "WireGuard interface and peer status",
    "version": "RouterOS v7",
    "category": "VPN",
    "tags": [
      "vpn",
      "wireguard"
    ],
    "description": "Perintah inspeksi aman untuk WireGuard. Jangan menyimpan private key atau kredensial dalam library.",
    "code": "/interface wireguard print detail\n/interface wireguard peers print\n/ip address print where interface~\"wireguard\"",
    "source": "builtin"
  },
  {
    "id": "builtin:troubleshoot-v7",
    "title": "Connectivity troubleshooting checklist",
    "version": "RouterOS v7",
    "category": "Troubleshooting",
    "tags": [
      "diagnostics",
      "ping",
      "routing"
    ],
    "description": "Perintah pemeriksaan dasar untuk jaringan yang kamu kelola.",
    "code": "/interface print\n/ip address print\n/ip route print\n/tool ping 192.168.10.1 count=4\n/log print where topics~\"error\"",
    "source": "builtin"
  },
  {
    "id": "builtin:troubleshoot-v6",
    "title": "Diagnostics (v6)",
    "version": "RouterOS v6",
    "category": "Troubleshooting",
    "tags": [
      "diagnostics",
      "lan"
    ],
    "description": "Pemeriksaan read-only interface dan ARP.",
    "code": "/interface print detail\n/ip arp print\n/ip route print detail\n/tool ping 192.168.10.1 count=4",
    "source": "builtin"
  }
];
