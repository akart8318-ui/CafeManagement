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
  AlertTriangle,
  QrCode,
  Download,
  Phone,
} from 'lucide-react';
import { GLOBE_DEFAULT_UPI_ID } from '../lib/mockData';

export function buildUpiPaymentUri(params: {
  upiId?: string | null;
  cafeName: string;
  amount?: number;
  includeAmount?: boolean;
}): string {
  const activeUpiId = (params.upiId || GLOBE_DEFAULT_UPI_ID).trim();
  const cleanMerchantName =
    params.cafeName.replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() ||
    'Globe Bakers Cafe';

  const parts = [
    `pa=${encodeURIComponent(activeUpiId)}`,
    `pn=${encodeURIComponent(cleanMerchantName)}`,
  ];

  if (params.includeAmount !== false && typeof params.amount === 'number' && params.amount > 0) {
    parts.push(`am=${params.amount.toFixed(2)}`);
  }
  parts.push('cu=INR');

  return `upi://pay?${parts.join('&')}`;
}

export function launchUpiPaymentApp(uri: string): void {
  if (typeof document === 'undefined') return;
  try {
    const link = document.createElement('a');
    link.href = uri;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    window.location.href = uri;
  }
}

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
  onConfirmPaid: (paymentRef: string) => Promise<void> | void;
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
  const [copiedField, setCopiedField] = useState<'upi' | 'mobile' | null>(null);
  const [utrRef, setUtrRef] = useState('');
  const [hasInitiatedPayment, setHasInitiatedPayment] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeUpiId = (upiId || GLOBE_DEFAULT_UPI_ID).trim();
  const phoneMatch = activeUpiId.match(/^(\d{10})(?:[-.@].*)?$/);
  const merchantMobile = phoneMatch ? phoneMatch[1] : null;

  const qrUpiUri = buildUpiPaymentUri({
    upiId: activeUpiId,
    cafeName,
    amount,
    includeAmount: true,
  });

  const appIntentUri = buildUpiPaymentUri({
    upiId: activeUpiId,
    cafeName,
    includeAmount: false,
  });

  useEffect(() => {
    if (!isOpen) return;
    setUtrRef('');
    setValidationError(null);
    setHasInitiatedPayment(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    QRCode.toDataURL(qrUpiUri, {
      width: 260,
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
  }, [isOpen, qrUpiUri]);

  if (!isOpen) return null;

  const cleanUtr = utrRef.trim().replace(/\s+/g, '');
  const isValidUtr =
    /^[A-Za-z0-9]{8,26}$/.test(cleanUtr) && !/^(.)\1+$/.test(cleanUtr);
  const canSubmit = hasInitiatedPayment && isValidUtr && !isSubmitting;

  const handleCopy = async (value: string, field: 'upi' | 'mobile') => {
    setHasInitiatedPayment(true);
    setValidationError(null);
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSaveQr = () => {
    if (!qrDataUrl) return;
    setHasInitiatedPayment(true);
    setValidationError(null);
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `globe-cafe-upi-${Number(amount || 0).toFixed(0)}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleOpenApp = () => {
    setHasInitiatedPayment(true);
    setValidationError(null);
    launchUpiPaymentApp(appIntentUri);
  };

  const handleVerifyAndConfirm = () => {
    if (!hasInitiatedPayment) {
      setValidationError('Please pay first via QR Code, UPI ID, Mobile No, or UPI App.');
      return;
    }
    if (!isValidUtr) {
      setValidationError(
        'Enter your valid UPI Transaction ID / 12-digit UTR from GPay, PhonePe or Paytm. Orders cannot be placed without payment.'
      );
      return;
    }
    setValidationError(null);
    onConfirmPaid(cleanUtr.toUpperCase());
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
                Complete UPI Payment First
              </h3>
              <p className="text-[11px] text-[#D4A13E] font-semibold">
                Table {tableNumber} {orderRef ? `• #${orderRef}` : ''} • Payment Required Before Order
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
                Pay Exact Amount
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

          {/* Step 1: QR Code + UPI ID + Mobile No (Zero Security Decline) */}
          <div className="bg-white rounded-2xl p-4 border border-[#D4A13E]/40 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#173A2C]">
                Step 1: Pay via QR Code, UPI ID or Mobile No
              </p>
              {hasInitiatedPayment && (
                <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
                  Ready ✓
                </span>
              )}
            </div>

            <div className="flex flex-col items-center text-center space-y-2.5">
              {qrDataUrl ? (
                <div className="p-2 rounded-2xl bg-white border-2 border-[#173A2C]/15 shadow-xs">
                  <img src={qrDataUrl} alt="Scan UPI QR Code" className="w-40 h-40" />
                </div>
              ) : (
                <div className="w-40 h-40 rounded-2xl bg-stone-100 animate-pulse" />
              )}

              <button
                type="button"
                onClick={handleSaveQr}
                className="px-3.5 py-1.5 rounded-xl bg-[#FAF4E6] hover:bg-[#f2e8cf] border border-[#D4A13E]/60 text-[#173A2C] text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#C48F2D]" />
                <span>Save QR to Pay via App Gallery</span>
              </button>
            </div>

            {/* UPI ID Copy Box */}
            <div className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF4E6] border border-[#D4A13E]/40">
              <div className="text-left min-w-0">
                <span className="text-[10px] uppercase font-bold text-stone-500 block">
                  UPI ID (Recommended)
                </span>
                <span className="text-xs font-mono font-extrabold text-[#173A2C] truncate block">
                  {activeUpiId}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(activeUpiId, 'upi')}
                className="px-3 py-1.5 rounded-lg bg-[#173A2C] text-[#D4A13E] text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedField === 'upi' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedField === 'upi' ? 'Copied!' : 'Copy UPI ID'}</span>
              </button>
            </div>

            {/* Mobile Number Copy Box (if extracted from VPA) */}
            {merchantMobile && (
              <div className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF4E6] border border-[#D4A13E]/40">
                <div className="text-left min-w-0">
                  <span className="text-[10px] uppercase font-bold text-stone-500 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    Pay via Mobile Number
                  </span>
                  <span className="text-xs font-mono font-extrabold text-[#173A2C] truncate block">
                    {merchantMobile}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(merchantMobile, 'mobile')}
                  className="px-3 py-1.5 rounded-lg bg-[#173A2C] text-[#D4A13E] text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedField === 'mobile' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedField === 'mobile' ? 'Copied!' : 'Copy No.'}</span>
                </button>
              </div>
            )}

            {/* Direct UPI App Launcher */}
            <button
              type="button"
              onClick={handleOpenApp}
              className="w-full py-2.5 px-4 rounded-xl bg-[#173A2C] hover:bg-[#0F281E] text-[#D4A13E] font-extrabold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Open UPI Payment App</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </button>

            <p className="text-[10px] text-stone-500 text-center leading-relaxed">
              Tip: If your UPI app shows a browser security warning on direct redirect, copy the{' '}
              <strong>UPI ID / Mobile No</strong> or <strong>Save QR → Scan from Gallery</strong> in GPay, PhonePe or Paytm.
            </p>

            {!hasInitiatedPayment && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setHasInitiatedPayment(true);
                    setValidationError(null);
                  }}
                  className="text-[11px] font-bold text-[#173A2C] underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#C48F2D]" />
                  <span>I scanned the QR code with my phone camera</span>
                </button>
              </div>
            )}
          </div>

          {/* Mandatory Transaction Reference / UTR */}
          <div className="bg-white rounded-2xl p-3.5 border-2 border-[#D4A13E]/60 space-y-2">
            <label className="text-[11px] font-bold text-[#173A2C] flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-[#C48F2D]" />
              <span>
                Step 2: Enter UPI Transaction ID / 12-Digit UTR <span className="text-red-600">*</span>
              </span>
            </label>
            <input
              type="text"
              value={utrRef}
              onChange={e => {
                setUtrRef(e.target.value);
                setValidationError(null);
              }}
              placeholder="e.g. 432189765432 (min 8 chars)"
              className="w-full px-3.5 py-2.5 bg-[#FAF4E6]/60 border border-[#D4A13E]/50 rounded-xl text-xs font-mono text-[#173A2C] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#D4A13E]"
            />
            <p className="text-[10px] text-stone-600 leading-relaxed">
              Without completing payment &amp; entering your UPI Transaction ID / UTR, the order will not be placed. It is sent directly to Owner &amp; Super Admin for confirmation.
            </p>
          </div>

          {validationError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          )}
        </div>

        {/* Footer Confirm */}
        <div className="p-4 border-t border-[#D4A13E]/40 bg-white space-y-2">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleVerifyAndConfirm}
            className={`w-full py-3.5 px-5 rounded-2xl font-extrabold text-sm shadow-soft flex items-center justify-center gap-2 border transition-all ${
              canSubmit
                ? 'bg-[#173A2C] hover:bg-[#0F281E] text-[#FAF4E6] border-[#D4A13E] cursor-pointer'
                : 'bg-stone-200 text-stone-500 border-stone-300 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-[#D4A13E] border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <CheckCircle2 className={`w-5 h-5 ${canSubmit ? 'text-[#D4A13E]' : 'text-stone-400'}`} />
                <span>
                  Verify Payment {currency}
                  {Number(amount || 0).toFixed(0)} &amp; Place Order
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
