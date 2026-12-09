import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  CheckCircle2,
  Copy,
  Check,
  Smartphone,
  ShieldCheck,
  ExternalLink,
  Receipt,
} from 'lucide-react';
import { GLOBE_DEFAULT_UPI_ID } from '../lib/mockData';

interface UpiPaymentModalProps {
  isOpen: boolean;
  amount: number;
  currency?: string;
  cafeName: string;
  upiId?: string | null;
  tableNumber: string;
  orderRef?: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmPaid: (paymentRef?: string) => Promise<void> | void;
}

export const UpiPaymentModal: React.FC<UpiPaymentModalProps> = ({
  isOpen,
  amount,
  currency = '₹',
  cafeName,
  upiId,
  tableNumber,
  orderRef,
  isSubmitting = false,
  onClose,
  onConfirmPaid,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [utrRef, setUtrRef] = useState('');

  const activeUpiId = (upiId || GLOBE_DEFAULT_UPI_ID).trim();
  const safeAmount = Math.max(0, Number(amount || 0)).toFixed(2);
  const txnNote = orderRef
    ? `${cafeName} Order #${orderRef} T${tableNumber}`
    : `${cafeName} Table ${tableNumber}`;

  const upiUri = `upi://pay?pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(
    cafeName
  )}&am=${safeAmount}&cu=INR&tn=${encodeURIComponent(txnNote)}`;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: '#173A2C', light: '#FFFFFF' },
    })
      .then(url => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(err => {
        console.error('Failed generating UPI QR:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, upiUri]);

  if (!isOpen) return null;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(activeUpiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF4E6] rounded-t-3xl sm:rounded-3xl max-h-[94vh] flex flex-col shadow-float overflow-hidden border-t-4 border-[#D4A13E]"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-5 py-4 bg-[#173A2C] text-[#FAF4E6] flex items-center justify-between border-b border-[#D4A13E]/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#D4A13E] text-[#0F281E] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base leading-tight text-[#FAF4E6]">
                Online UPI Payment Gateway
              </h3>
              <p className="text-[11px] text-[#D4A13E] font-semibold">
                Table {tableNumber} {orderRef ? `• #${orderRef}` : ''} • Verified Merchant UPI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full bg-[#0F281E] text-[#FAF4E6] hover:bg-[#D4A13E] hover:text-[#0F281E] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Amount & Merchant Summary */}
          <div className="p-4 rounded-2xl bg-[#173A2C] text-[#FAF4E6] border border-[#D4A13E]/60 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-widest font-bold text-[#D4A13E] block">
                Payable Amount
              </span>
              <span className="text-2xl font-black text-white">
                {currency}
                {Number(amount || 0).toFixed(0)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase tracking-wider text-[#FAF4E6]/70 block">
                Paying To
              </span>
              <span className="text-xs font-bold text-[#FAF4E6] block">{cafeName}</span>
            </div>
          </div>

          {/* QR Code Card */}
          <div className="bg-white rounded-2xl p-4 border border-[#D4A13E]/40 flex flex-col items-center text-center space-y-3 shadow-2xs">
            <p className="text-xs font-bold text-[#173A2C]">
              Scan with GPay, PhonePe, Paytm or any UPI App
            </p>
            {qrDataUrl ? (
              <div className="p-2.5 rounded-2xl bg-white border-2 border-[#173A2C]/15 shadow-xs">
                <img src={qrDataUrl} alt="Scan UPI QR Code" className="w-44 h-44" />
              </div>
            ) : (
              <div className="w-44 h-44 rounded-2xl bg-stone-100 animate-pulse" />
            )}

            {/* UPI ID Copy Box */}
            <div className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF4E6] border border-[#D4A13E]/40">
              <div className="text-left min-w-0">
                <span className="text-[10px] uppercase font-bold text-stone-500 block">
                  UPI ID
                </span>
                <span className="text-xs font-mono font-extrabold text-[#173A2C] truncate block">
                  {activeUpiId}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="px-3 py-1.5 rounded-lg bg-[#173A2C] text-[#D4A13E] text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>

            {/* Direct Mobile UPI App Button */}
            <a
              href={upiUri}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FAF4E6] hover:bg-[#f2e8cf] border border-[#173A2C]/25 text-[#173A2C] font-extrabold text-xs inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Smartphone className="w-4 h-4 text-[#173A2C]" />
              <span>Pay Directly via UPI App</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
          </div>

          {/* Optional Transaction Reference / UTR */}
          <div className="bg-white rounded-2xl p-3.5 border border-[#D4A13E]/40 space-y-1.5">
            <label className="text-[11px] font-bold text-[#173A2C] flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-[#C48F2D]" />
              <span>UPI Ref / Transaction ID (Optional)</span>
            </label>
            <input
              type="text"
              value={utrRef}
              onChange={e => setUtrRef(e.target.value)}
              placeholder="e.g. 432189765432 or last 4 digits"
              className="w-full px-3.5 py-2 bg-[#FAF4E6]/60 border border-[#D4A13E]/40 rounded-xl text-xs font-mono text-[#173A2C] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#D4A13E]"
            />
            <p className="text-[10px] text-stone-500">
              Shown directly on Owner &amp; Super Admin screens for instant payment verification.
            </p>
          </div>
        </div>

        {/* Footer Confirm */}
        <div className="p-4 border-t border-[#D4A13E]/40 bg-white space-y-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirmPaid(utrRef.trim() || undefined)}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#173A2C] hover:bg-[#0F281E] text-[#FAF4E6] font-extrabold text-sm shadow-soft flex items-center justify-center gap-2 border border-[#D4A13E] cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-[#D4A13E] border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 text-[#D4A13E]" />
                <span>
                  I Have Paid {currency}
                  {Number(amount || 0).toFixed(0)} • Confirm Payment
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
