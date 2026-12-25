/**
 * STL buffer validation & face normal repair utilities.
 * Adapted from Printventory stl-sanity.js (MIT License, Copyright (c) 2026 Printventory).
 */

export const MAX_STL_TRIANGLES = 10_000_000;

function toBytes(buffer: ArrayBuffer | ArrayBufferView): Uint8Array {
  if (buffer instanceof ArrayBuffer) return new Uint8Array(buffer);
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
}

export function looksLikeAsciiStl(buffer: ArrayBuffer | ArrayBufferView): boolean {
  const bytesAll = toBytes(buffer);
  if (bytesAll.byteLength < 15) return false;
  const n = Math.min(bytesAll.byteLength, 512);
  const bytes = bytesAll.subarray(0, n);
  // Reject PNG/JPEG headers masquerading as .stl
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return false;
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return false;

  let printable = 0;
  for (let i = 0; i < bytes.length; i++) {
    const c = bytes[i];
    if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127)) printable++;
  }
  if (printable / bytes.length < 0.9) return false;
  const head = new TextDecoder('utf-8').decode(bytes).trimStart().toLowerCase();
  return head.startsWith('solid') || head.includes('facet') || head.includes('vertex');
}

export function classifyStlBuffer(buffer: ArrayBuffer | ArrayBufferView): 'binary' | 'ascii' {
  const bytes = toBytes(buffer);
  if (bytes.byteLength < 15) {
    throw new Error('El archivo STL es demasiado pequeño para ser válido.');
  }
  if (bytes.byteLength >= 84) {
    const triangleCount = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(80, true);
    const expectedBinarySize = 84 + triangleCount * 50;
    const fitsFile =
      triangleCount > 0 &&
      triangleCount <= MAX_STL_TRIANGLES &&
      expectedBinarySize <= bytes.byteLength + 4096 &&
      bytes.byteLength - expectedBinarySize <= 4096 &&
      bytes.byteLength - expectedBinarySize >= 0;
    if (fitsFile) return 'binary';

    const claimsMoreThanFile = triangleCount > MAX_STL_TRIANGLES || expectedBinarySize > bytes.byteLength + 64;
    if (claimsMoreThanFile && !looksLikeAsciiStl(bytes)) {
      throw new Error('La cabecera del archivo STL no coincide con su tamaño real.');
    }
  }
  if (!looksLikeAsciiStl(bytes) && bytes.byteLength < 84) {
    throw new Error('El archivo STL es demasiado pequeño para ser válido.');
  }
  return 'ascii';
}

export function sanitizeStlBuffer(buffer: ArrayBuffer): ArrayBuffer {
  const bytes = new Uint8Array(buffer);
  try {
    if (classifyStlBuffer(bytes) === 'binary') {
      const triangleCount = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(80, true);
      const expected = 84 + triangleCount * 50;
      if (bytes.byteLength === expected) return buffer;
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + expected);
    }
    return buffer;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (!/no coincide con su tamaño/i.test(msg)) throw err;
    const body = bytes.byteLength - 84;
    if (bytes.byteLength >= 84 && body > 0 && body % 50 === 0) {
      const faces = body / 50;
      if (faces > 0 && faces <= MAX_STL_TRIANGLES) {
        const copy = new Uint8Array(bytes);
        new DataView(copy.buffer).setUint32(80, faces, true);
        return copy.buffer;
      }
    }
    throw err;
  }
}

export function normalsAreMissing(normals: ArrayLike<number> | null | undefined): boolean {
  if (!normals || normals.length < 3) return true;
  const count = (normals.length / 3) | 0;
  const samples = count < 64 ? count : 64;
  const step = Math.max(1, Math.floor(count / samples));
  for (let i = 0; i < count; i += step) {
    const o = i * 3;
    const x = normals[o];
    const y = normals[o + 1];
    const z = normals[o + 2];
    if (x * x + y * y + z * z > 1e-20) return false;
  }
  return true;
}
