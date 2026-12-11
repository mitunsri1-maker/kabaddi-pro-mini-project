import { AlertTriangle } from 'lucide-react';
import React from 'react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3.5">
        <div
          className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
            variant === 'danger' ? 'bg-[#EF4444]/15 text-[#EF4444]' : 'bg-[#FF7A1A]/15 text-[#FF7A1A]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">{message}</p>
      </div>
      <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-white/[0.08]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1B2735] text-[#F8FAFC] hover:bg-[#233244] transition-colors whitespace-nowrap shrink-0"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-4 py-2 text-sm font-semibold rounded-lg text-white transition-colors whitespace-nowrap shrink-0 ${
            variant === 'danger'
              ? 'bg-[#EF4444] hover:bg-[#DC2626]'
              : 'bg-[#FF7A1A] hover:bg-[#EA6A0E]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
