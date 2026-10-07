"use client";

import type { KeyboardEvent as ReactKeyboardEvent, Ref, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type LineInputProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { submitOnEnter?: boolean; ref?: Ref<HTMLTextAreaElement> };

/** Input satu baris berbasis <textarea>: Chrome Android selalu memunculkan baki isi-otomatis
 *  (sandi/kartu/alamat) di atas keyboard untuk semua <input> teks — autocomplete="off" diabaikan —
 *  tetapi tidak pernah untuk <textarea>. Perilaku seperti input biasa: isi selalu satu baris
 *  (Enter bukan baris baru) dan tidak pernah memunculkan scrollbar — horizontal saat teks lebih
 *  panjang dari kolom, vertikal karena tinggi baris melebihi ruang dalam kotak (overflow-hidden
 *  di kedua sumbu; caret tetap ikut terlihat saat mengetik). `submitOnEnter` membuat Enter
 *  mengirim form di sekitarnya. */
export function LineInput({ className, onKeyDown, submitOnEnter = false, ref, ...props }: LineInputProps) {
  return (
    <textarea
      ref={ref}
      rows={1}
      wrap="off"
      autoComplete="off"
      {...props}
      className={cn("resize-none overflow-hidden", className)}
      onKeyDown={(e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
        onKeyDown?.(e);
        if (e.key === "Enter" && !e.nativeEvent.isComposing && !e.defaultPrevented) {
          e.preventDefault();
          if (submitOnEnter) e.currentTarget.form?.requestSubmit();
        }
      }}
      onPaste={(e) => {
        // Teks yang ditempel jadi satu baris (ganti baris baru dengan spasi)
        const text = e.clipboardData.getData("text/plain");
        if (/\r?\n/.test(text)) {
          e.preventDefault();
          document.execCommand("insertText", false, text.replace(/[\r\n]+/g, " ").trim());
        }
      }}
      onBeforeInput={(e) => {
        // Teks yang diseret dengan baris baru tetap satu baris
        if ((e.nativeEvent as InputEvent).data?.includes("\n")) e.preventDefault();
      }}
    />
  );
}
