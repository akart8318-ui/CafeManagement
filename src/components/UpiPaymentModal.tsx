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
} from 'lucide-react';
import { GLOBE_DEFAULT_UPI_ID } from '../lib/mockData';

export type UpiAppScheme = 'upi' | 'gpay' | 'phonepe' | 'paytm';

export function buildUpiPaymentUri(params: {
  upiId?: string | null;
  cafeName: string;
  amount: number;
  tableNumber: string;
  orderRef?: string;
  scheme?: UpiAppScheme;
}): string {
  const activeUpiId = (params.upiId || GLOBE_DEFAULT_UPI_ID).trim();
  const safeAmount = Math.max(0, Number(params.amount || 0)).toFixed(2);
  const txnNote = params.orderRef
    ? `${params.cafeName} Order #${params.orderRef} T${params.tableNumber}`
    : `${params.cafeName} Table ${params.tableNumber}`;

  const query = `pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(
    params.cafeName
  )}&am=${safeAmount}&cu=INR&tn=${encodeURIComponent(txnNote)}`;

  switch (params.scheme) {
    case 'gpay':
      return `tez://upi/pay?${query}`;
    case 'phonepe':
      return `phonepe://pay?${query}`;
    case 'paytm':
      return `paytmmp://pay?${query}`;
    default:
      return `upi://pay?${query}`;
  }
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
  autoLaunched?: boolean;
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
  autoLaunched = false,
  isSubmitting = false,
  onClose,
  onConfirmPaid,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [utrRef, setUtrRef] = useState('');
  const [hasInitiatedPayment, setHasInitiatedPayment] = useState(autoLaunched);
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeUpiId = (upiId || GLOBE_DEFAULT_UPI_ID).trim();

  const upiUri = buildUpiPaymentUri({
    upiId: activeUpiId,
    cafeName,
    amount,
    tableNumber,
    orderRef,
    scheme: 'upi',
  });

  useEffect(() => {
    if (!isOpen) return;
    setUtrRef('');
    setValidationError(null);
    setHasInitiatedPayment(autoLaunched);
  }, [isOpen, autoLaunched]);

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

  const cleanUtr = utrRef.trim().replace(/\s+/g, '');
  const isValidUtr =
    /^[A-Za-z0-9]{8,26}$/.test(cleanUtr) && !/^(.)\1+$/.test(cleanUtr);
  const canSubmit = hasInitiatedPayment && isValidUtr && !isSubmitting;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(activeUpiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleOpenApp = (scheme: UpiAppScheme) => {
    setHasInitiatedPayment(true);
    setValidationError(null);
    const targetUri = buildUpiPaymentUri({
      upiId: activeUpiId,
      cafeName,
      amount,
      tableNumber,
      orderRef,
      scheme,
    });
    launchUpiPaymentApp(targetUri);
  };

  const handleVerifyAndConfirm = () => {
    if (!hasInitiatedPayment) {
      setValidationError('Please open a UPI app or scan the QR code to pay first.');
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

          {/* Direct Payment App Launchers */}
          <div className="bg-white rounded-2xl p-4 border border-[#D4A13E]/40 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#173A2C]">
                Step 1: Pay using any UPI App or Scan QR
              </p>
              {hasInitiatedPayment && (
                <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  App Opened ✓
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleOpenApp('gpay')}
                className="py-2.5 px-2 rounded-xl bg-[#FAF4E6] hover:bg-[#f2e8cf] border border-[#173A2C]/25 text-[#173A2C] font-extrabold text-xs cursor-pointer"
              >
                GPay
              </button>
              <button
                type="button"
                onClick={() => handleOpenApp('phonepe')}
                className="py-2.5 px-2 rounded-xl bg-[#FAF4E6] hover:bg-[#f2e8cf] border border-[#173A2C]/25 text-[#173A2C] font-extrabold text-xs cursor-pointer"
              >
                PhonePe
              </button>
              <button
                type="button"
                onClick={() => handleOpenApp('paytm')}
                className="py-2.5 px-2 rounded-xl bg-[#FAF4E6] hover:bg-[#f2e8cf] border border-[#173A2C]/25 text-[#173A2C] font-extrabold text-xs cursor-pointer"
              >
                Paytm
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleOpenApp('upi')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#173A2C] hover:bg-[#0F281E] text-[#D4A13E] font-extrabold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Open Any UPI Payment App</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </button>

            <div className="pt-2 border-t border-stone-100 flex flex-col items-center text-center space-y-2.5">
              {qrDataUrl ? (
                <div className="p-2 rounded-2xl bg-white border-2 border-[#173A2C]/15 shadow-xs">
                  <img src={qrDataUrl} alt="Scan UPI QR Code" className="w-40 h-40" />
                </div>
              ) : (
                <div className="w-40 h-40 rounded-2xl bg-stone-100 animate-pulse" />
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

              {!hasInitiatedPayment && (
                <button
                  type="button"
                  onClick={() => {
                    setHasInitiatedPayment(true);
                    setValidationError(null);
                  }}
                  className="text-[11px] font-bold text-[#173A2C] underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#C48F2D]" />
                  <span>I scanned the QR code from another phone</span>
                </button>
              )}
            </div>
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
