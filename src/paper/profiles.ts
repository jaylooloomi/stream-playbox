// Freeze the namespace for the lifetime of this document. A different tab
// switching readers must not redirect this reader's pending writes.
const slotKey = 'paper.activeReader';
export const currentSlot = (() => {
  try {
    const id = Number(localStorage.getItem(slotKey));
    return [1, 2, 3].includes(id) ? id : 0;
  } catch { return 0; }
})();
export function profileKey(key:string, slot=currentSlot) {
  return slot ? 'paper.slot.'+slot+'.'+key : key;
}
export function switchSlot(slot:number) {
  if (![0,1,2,3].includes(slot)) throw new Error('Invalid reader');
  localStorage.setItem(slotKey,String(slot));
  location.reload();
}
