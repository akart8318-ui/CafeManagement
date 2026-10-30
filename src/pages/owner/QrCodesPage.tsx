import React, { useState, useEffect } from 'react';
import { useCafe } from '../../context/CafeContext';
import { OwnerNavbar } from '../../components/OwnerNavbar';
import QRCode from 'qrcode';
import {
  QrCode,
  Printer,
  ExternalLink,
  Store,
  Wifi,
  Sparkles,
  Layers,
  Info,
  Check,
  ChevronDown,
} from 'lucide-react';

interface TableQRData {
  tableNumber: number;
  url: string;
  qrDataUrl: string;
}

export const QrCodesPage: React.FC = () => {
  const { cafe } = useCafe();

  // Settings
  const [tableCount, setTableCount] = useState<number>(12);
  const [layoutMode, setLayoutMode] = useState<'tent' | 'stand' | 'sticker'>('stand');
  const [includeWifi, setIncludeWifi] = useState(false);
  const [wifiSsid, setWifiSsid] = useState('ArtisanGuestWifi');
  const [wifiPassword, setWifiPassword] = useState('freshcoffee2026');
  const [customTagline, setCustomTagline] = useState('Scan to browse menu & order from your table');

  // Generated QR data list
  const [tableQRs, setTableQRs] = useState<TableQRData[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Origin for links
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cafeloop.app';

  // Generate QR codes whenever tableCount or cafe changes
  useEffect(() => {
    if (!cafe) return;

    let isCancelled = false;
    setIsGenerating(true);

    const generateCodes = async () => {
      const list: TableQRData[] = [];
      const count = Math.max(1, Math.min(tableCount, 50));

      for (let i = 1; i <= count; i++) {
        const orderUrl = `${origin}/order?cafe=${cafe.id}&table=${i}`;
        try {
          const qrDataUrl = await QRCode.toDataURL(orderUrl, {
            errorCorrectionLevel: 'M',
            margin: 2,
            width: 320,
            color: {
              dark: '#1c1917', // stone-900
              light: '#ffffff',
            },
          });
          list.push({
            tableNumber: i,
            url: orderUrl,
            qrDataUrl,
          });
        } catch (err) {
          console.error(`Failed to generate QR for table ${i}:`, err);
        }
      }

      if (!isCancelled) {
        setTableQRs(list);
        setIsGenerating(false);
      }
    };

    generateCodes();

    return () => {
      isCancelled = true;
    };
  }, [cafe?.id, tableCount, origin]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-stone-900 text-stone-100 flex flex-col">
      {/* Hide navbar during printing */}
      <div className="print:hidden">
        <OwnerNavbar />
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24">
        {/* Top Control Header (Hidden in Print) */}
        <div className="print:hidden space-y-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-800">
            <div>
              <div className="flex items-center gap-2 text-stone-400 text-xs font-semibold mb-1">
                <span>Owner Portal</span>
                <span>/</span>
                <span className="text-stone-200">Table QR Codes</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2.5">
                <QrCode className="w-7 h-7 text-amber-400" />
                <span>Printable Table QR Codes</span>
              </h1>
              <p className="text-xs sm:text-sm text-stone-400 mt-1">
                Generate high-resolution scannable QR cards for tables 1 through {tableCount}. Print directly or place in acrylic stands.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <a
                href={`/order?cafe=${cafe?.id}&table=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-300 border border-stone-700 text-xs font-bold transition-colors shadow-soft"
                title="Preview table 1 customer order screen"
              >
                <span>Test Table 1</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white shadow-soft transition-all cursor-pointer hover:opacity-95"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <Printer className="w-4 h-4" />
                <span>Print All ({tableCount} Tables)</span>
              </button>
            </div>
          </div>

          {/* Configuration Panel */}
          <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 shadow-soft space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-800">
              <Layers className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">Print Layout & Customization</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Table Count Stepper */}
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Number of Tables (1 to N)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTableCount(prev => Math.max(1, prev - 1))}
                    className="w-10 h-10 rounded-xl bg-stone-900 border border-stone-700 hover:bg-stone-800 text-stone-200 font-black text-base flex items-center justify-center transition-colors cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={tableCount}
                    onChange={e => {
                      const val = parseInt(e.target.value);
                      if (!isNaN(val)) setTableCount(Math.min(50, Math.max(1, val)));
                    }}
                    className="flex-1 bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-center text-sm font-bold text-white focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setTableCount(prev => Math.min(50, prev + 1))}
                    className="w-10 h-10 rounded-xl bg-stone-900 border border-stone-700 hover:bg-stone-800 text-stone-200 font-black text-base flex items-center justify-center transition-colors cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Format / Stand Style */}
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Card Format
                </label>
                <select
                  value={layoutMode}
                  onChange={e => setLayoutMode(e.target.value as any)}
                  className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3 py-2.5 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="stand">Table Stand Cards (A6 size, 4 per page)</option>
                  <option value="tent">Folding Table Tents (2 per page)</option>
                  <option value="sticker">Compact Table Stickers (6 per page)</option>
                </select>
              </div>

              {/* Tagline input */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Card Instruction Tagline
                </label>
                <input
                  type="text"
                  value={customTagline}
                  onChange={e => setCustomTagline(e.target.value)}
                  placeholder="Scan to browse menu & order from your table"
                  className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Optional Wifi Network Details Toggle */}
            <div className="pt-2 border-t border-stone-800">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeWifi}
                    onChange={e => setIncludeWifi(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 bg-stone-900 border-stone-700"
                  />
                  <span className="text-xs font-semibold text-stone-300">
                    Print Guest Wi-Fi details on table cards
                  </span>
                </label>
              </div>

              {includeWifi && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Wi-Fi Network (SSID)
                    </label>
                    <input
                      type="text"
                      value={wifiSsid}
                      onChange={e => setWifiSsid(e.target.value)}
                      placeholder="e.g. ArtisanGuest"
                      className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-400 mb-1">
                      Wi-Fi Password
                    </label>
                    <input
                      type="text"
                      value={wifiPassword}
                      onChange={e => setWifiPassword(e.target.value)}
                      placeholder="e.g. coffee2026"
                      className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Printable Cards Grid */}
        {isGenerating ? (
          <div className="py-20 text-center text-stone-400 text-sm">
            Generating high-resolution table QR codes...
          </div>
        ) : (
          <div
            className={`grid gap-6 ${
              layoutMode === 'tent'
                ? 'grid-cols-1 md:grid-cols-2'
                : layoutMode === 'stand'
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
            } print:grid print:grid-cols-2 print:gap-4 print:text-black`}
          >
            {tableQRs.map(item => (
              <div
                key={item.tableNumber}
                className="bg-white text-stone-900 rounded-3xl p-6 sm:p-7 shadow-xl border-2 border-stone-200 flex flex-col items-center text-center relative overflow-hidden break-inside-avoid print:shadow-none print:border-dashed print:border-2 print:border-stone-400 print:rounded-2xl print:p-5"
              >
                {/* Subtle Cut Line Helper for Printing */}
                <div className="hidden print:block absolute top-1 right-2 text-[9px] text-stone-400 font-mono">
                  ✂ Cut along border
                </div>

                {/* Cafe Brand Top Bar */}
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-black text-xs shadow-sm"
                    style={{ backgroundColor: cafe?.accent_colour || '#E06D53' }}
                  >
                    ☕
                  </div>
                  <span className="font-extrabold text-sm sm:text-base tracking-tight text-stone-900">
                    {cafe?.name || 'CafeLoop'}
                  </span>
                </div>

                {/* Table Number Pill */}
                <div
                  className="px-4 py-1.5 rounded-full text-white font-black text-xs sm:text-sm tracking-wider uppercase mb-4 shadow-sm"
                  style={{ backgroundColor: cafe?.accent_colour || '#E06D53' }}
                >
                  Table {item.tableNumber}
                </div>

                {/* Scannable QR Code */}
                <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200 shadow-inner mb-4">
                  <img
                    src={item.qrDataUrl}
                    alt={`QR Code Table ${item.tableNumber}`}
                    className="w-44 h-44 sm:w-48 sm:h-48 object-contain"
                  />
                </div>

                {/* Instruction Headline */}
                <h3 className="font-extrabold text-base sm:text-lg text-stone-950 tracking-tight leading-snug">
                  Scan to Order & Collect Stamps
                </h3>
                <p className="text-xs text-stone-600 mt-1 max-w-[260px]">
                  {customTagline}
                </p>

                {/* Simple 3-Step Walkthrough */}
                <div className="grid grid-cols-3 gap-2 w-full mt-4 pt-4 border-t border-stone-100 text-[10px] text-stone-500 font-medium">
                  <div>
                    <span className="block font-bold text-stone-800 text-xs">1. Scan</span>
                    <span>Camera app</span>
                  </div>
                  <div>
                    <span className="block font-bold text-stone-800 text-xs">2. Order</span>
                    <span>No app needed</span>
                  </div>
                  <div>
                    <span className="block font-bold text-stone-800 text-xs">3. Enjoy</span>
                    <span>Delivered to table</span>
                  </div>
                </div>

                {/* Optional Wi-Fi Details */}
                {includeWifi && (
                  <div className="mt-4 pt-3 border-t border-stone-100 w-full flex items-center justify-center gap-2 text-[11px] text-stone-600 bg-stone-50 py-1.5 px-3 rounded-xl font-medium">
                    <Wifi className="w-3.5 h-3.5 text-stone-500" />
                    <span>
                      Wi-Fi: <strong className="text-stone-900">{wifiSsid}</strong> • Pass:{' '}
                      <strong className="text-stone-900">{wifiPassword}</strong>
                    </span>
                  </div>
                )}

                {/* Direct Link in Microtext */}
                <div className="mt-3 text-[10px] font-mono text-stone-400 truncate max-w-full">
                  {item.url.replace(/^https?:\/\//, '')}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Global CSS for Print Optimization */}
      <style>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
          }
          header, footer, nav, button, .print\\:hidden {
            display: none !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
          }
          .break-inside-avoid {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
};
