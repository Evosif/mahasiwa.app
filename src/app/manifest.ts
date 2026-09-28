import type { MetadataRoute } from "next";

/** Supaya mahasiswa.app bisa dipasang di layar utama HP seperti aplikasi (PWA dasar, tanpa mode offline). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "mahasiswa.app — belajar lebih paham",
    short_name: "mahasiswa.app",
    description: "Catatan, latihan, dan AI tutor dari materi kuliahmu, untuk semua jurusan.",
    lang: "id",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f7f7f8", // = --paper tema terang
    theme_color: "#f7f7f8",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
