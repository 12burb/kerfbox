/**
 * A minimal ZIP writer for small text files (stored, not compressed), so
 * skill downloads need no dependency. Dates are fixed, which keeps the
 * bytes identical from one build to the next.
 */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of data) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** 1 January 2026, in the format ZIP uses. */
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
const UTF8_NAMES = 0x0800;

export function zip(files: { path: string; text: string }[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const entries = files.map((f) => {
    const name = encoder.encode(f.path);
    const data = encoder.encode(f.text);
    return { name, data, crc: crc32(data) };
  });
  const size = entries.reduce((n, e) => n + 30 + 46 + 2 * e.name.length + e.data.length, 22);
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  let at = 0;
  const u16 = (v: number) => { view.setUint16(at, v, true); at += 2; };
  const u32 = (v: number) => { view.setUint32(at, v, true); at += 4; };
  const bytes = (b: Uint8Array) => { out.set(b, at); at += b.length; };
  /** The fields that a file's two headers have in common. */
  const shared = (e: (typeof entries)[number]) => {
    u16(20); u16(UTF8_NAMES); u16(0); u16(0); u16(DOS_DATE);
    u32(e.crc); u32(e.data.length); u32(e.data.length); u16(e.name.length); u16(0);
  };

  const offsets = entries.map((e) => {
    const offset = at;
    u32(0x04034b50); shared(e); bytes(e.name); bytes(e.data);
    return offset;
  });
  const directory = at;
  entries.forEach((e, i) => {
    u32(0x02014b50); u16(20); shared(e);
    u16(0); u16(0); u16(0); u32(0); u32(offsets[i]); bytes(e.name);
  });
  const directorySize = at - directory;
  u32(0x06054b50); u16(0); u16(0); u16(entries.length); u16(entries.length);
  u32(directorySize); u32(directory); u16(0);
  return out;
}
