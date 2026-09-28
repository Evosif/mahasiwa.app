"use client";

import { useState } from "react";
import { Button, ErrorText } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";

/**
 * Popup konfirmasi (pengganti confirm() bawaan browser).
 * `onConfirm` boleh async: selama berjalan tombol memuat; bila gagal, pesan error tampil dan popup bisa ditutup lagi.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Hapus",
  onConfirm,
  onClose,
  tone = "danger",
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  /** "primary" untuk konfirmasi yang bukan menghapus (mis. tulis ulang dengan AI). */
  tone?: "danger" | "primary";
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setLoading(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;
  return (
    <Modal role="alertdialog" title={title} description={message} onClose={onClose} locked={loading}>
      {error && (
        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
      <ModalActions onCancel={onClose} disabled={loading} focusCancel>
        <Button variant={tone === "danger" ? "danger" : "primary"} size="lg" onClick={confirm} loading={loading}>
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  );
}
