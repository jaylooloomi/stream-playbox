export function chefPiece(code) {
  return 2 + (Number(code.replace(/^R/, "")) % 3);
}

export function chefStatus(code, attempts) {
  const piece = chefPiece(code);
  const actions = attempts.slice(3 * (piece - 1), 3 * piece);
  const hits = actions.filter((a) => a.points >= 70).length;
  return { piece, hits, miss: hits < actions.length, won: hits === 3 };
}
