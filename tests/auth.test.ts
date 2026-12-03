import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth";

describe("safeNext", () => {
  it.each(["/akun", "/akun/kuitansi/ORD-1", "/akun?tab=riwayat#atas"])("menerima path di situs sendiri: %s", (path) => {
    expect(safeNext(path)).toBe(path);
  });

  it.each([
    ["kosong", ""],
    ["null", null],
    ["URL lengkap", "https://evil.com/akun"],
    ["tanpa garis miring", "evil.com"],
    ["dua garis miring", "//evil.com"],
    ["garis miring terbalik", "/\\evil.com"],
    // Browser membuang tab dan baris baru, jadi ketiganya dibaca sebagai //evil.com.
    ["tab", "/\t/evil.com"],
    ["baris baru", "/\n/evil.com"],
    ["carriage return dan garis miring terbalik", "/\r\\evil.com"],
  ])("menolak %s", (_name, value) => {
    expect(safeNext(value)).toBe("/akun");
  });

  it("memakai fallback yang diberikan", () => {
    expect(safeNext("//evil.com", "/")).toBe("/");
  });
});
