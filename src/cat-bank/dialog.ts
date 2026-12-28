/** iOS 15.3 以前沒有 <dialog>：補上這裡用到的 showModal、close、open，否則按暫停會整個卡死 */
export function polyfillDialogs(root: ParentNode): void {
  for (const el of root.querySelectorAll<HTMLElement>('dialog')) {
    if (typeof (el as HTMLDialogElement).showModal === 'function') continue;
    const close = (): void => {
      if (!el.hasAttribute('open')) return;
      el.removeAttribute('open');
      el.dispatchEvent(new Event('close'));
    };
    el.classList.add('is-plain');
    Object.defineProperty(el, 'open', { get: () => el.hasAttribute('open') });
    Object.assign(el, {
      showModal: () => {
        el.setAttribute('open', '');
        el.querySelector<HTMLElement>('[autofocus], button')?.focus();
      },
      close,
    });
    el.addEventListener('submit', (e) => {
      e.preventDefault();
      close();
    });
    window.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  }
}
