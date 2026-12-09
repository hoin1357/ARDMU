const { MeshoptEncoder, MeshoptDecoder } = require('meshoptimizer');

const extension = 'EXT_meshopt_compression';
const align4 = size => Math.ceil(size / 4) * 4;

function readGlb(source) {
  const jsonSize = source.readUInt32LE(12);
  const binStart = 20 + jsonSize;
  if (source.toString('ascii', 16, 20) !== 'JSON' ||
      source.toString('ascii', binStart + 4, binStart + 8) !== 'BIN\0' ||
      binStart + 8 + source.readUInt32LE(binStart) !== source.length) {
    throw new Error('Expected a GLB with one JSON chunk and one binary chunk');
  }
  return {
    document: JSON.parse(source.toString('utf8', 20, binStart)),
    binary: source.subarray(binStart + 8),
  };
}

function encode(input, accessor, view) {
  if (!accessor || accessor.sparse || accessor.byteOffset || !accessor.count) return null;
  const { count, componentType, type } = accessor;
  const stride = input.length / count;
  const isFloatAttribute = view.target === 34962 && componentType === 5126 &&
    ((type === 'VEC2' && stride === 8) || (type === 'VEC3' && stride === 12));
  const isIndex = view.target === 34963 && type === 'SCALAR' &&
    ((componentType === 5123 && stride === 2) || (componentType === 5125 && stride === 4));
  if ((!isFloatAttribute && !isIndex) || (view.byteStride && view.byteStride !== stride)) return null;

  const modes = isFloatAttribute ? ['ATTRIBUTES'] : count % 3 === 0 ? ['TRIANGLES', 'INDICES'] : ['INDICES'];
  for (const mode of modes) {
    const compressed = MeshoptEncoder.encodeGltfBuffer(input, count, stride, mode);
    if (compressed.length + 128 >= input.length) continue;
    const decoded = Buffer.alloc(input.length);
    MeshoptDecoder.decodeGltfBuffer(decoded, count, stride, compressed, mode);
    if (input.equals(decoded)) return { compressed, count, stride, mode };
  }
  return null;
}

async function packGlb(source) {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const { document, binary } = readGlb(source);
  if (document.buffers.length !== 1 || document.buffers[0].uri ||
      document.extensionsUsed?.includes(extension)) {
    throw new Error('Expected an uncompressed GLB with one embedded buffer');
  }

  const accessorByView = new Map();
  for (const accessor of document.accessors) {
    const key = accessor.bufferView;
    accessorByView.set(key, accessorByView.has(key) ? null : accessor);
  }

  const chunks = [];
  let offset = 0;
  let fallbackOffset = 0;
  for (const [index, view] of document.bufferViews.entries()) {
    const start = view.byteOffset ?? 0;
    const input = binary.subarray(start, start + view.byteLength);
    const packed = encode(input, accessorByView.get(index), view);
    let bytes = input;
    if (packed) {
      bytes = packed.compressed;
      view.buffer = 1;
      view.byteOffset = fallbackOffset;
      fallbackOffset += align4(view.byteLength);
      view.extensions = {
        ...view.extensions,
        [extension]: { buffer: 0, byteOffset: offset, byteLength: bytes.length,
          byteStride: packed.stride, count: packed.count, mode: packed.mode },
      };
    } else {
      view.byteOffset = offset;
    }
    chunks.push(bytes, Buffer.alloc(align4(bytes.length) - bytes.length));
    offset += align4(bytes.length);
  }
  if (fallbackOffset === 0) return source;

  document.extensionsUsed = [...(document.extensionsUsed ?? []), extension];
  document.extensionsRequired = [...(document.extensionsRequired ?? []), extension];
  document.buffers[0].byteLength = offset;
  document.buffers.push({ byteLength: fallbackOffset, extensions: { [extension]: { fallback: true } } });
  const json = Buffer.from(JSON.stringify(document));
  const padding = Buffer.alloc(align4(json.length) - json.length, 0x20);
  const header = Buffer.from(source.subarray(0, 20));
  header.writeUInt32LE(align4(json.length), 12);
  header.writeUInt32LE(28 + align4(json.length) + offset, 8);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(offset);
  binHeader.write('BIN\0', 4, 'ascii');
  return Buffer.concat([header, json, padding, binHeader, ...chunks]);
}

module.exports = { packGlb };
