import qrcode from 'qrcode-generator';

export function codeGrid(link) {
  const code = qrcode(0, 'M');
  code.addData(link);
  code.make();
  const size = code.getModuleCount();
  const cells = new Uint8Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      cells[y * size + x] = Number(code.isDark(y, x));
  return { size, cells };
}
