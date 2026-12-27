export const recovery = document.querySelector('dialog')!;
const retry = document.getElementById('retry')!;
retry.onclick = () => location.reload();
recovery.oncancel = (e) => e.preventDefault();
export function showRetry(loadFailed = false) {
  document.getElementById('recoveryTitle')!.textContent =
    loadFailed ? '遊戲載入失敗' : '暫時無法顯示 3D 畫面';
  document.getElementById('recoveryText')!.textContent =
    loadFailed
      ? '請重新載入遊戲。使用網頁版時，請確認網路連線正常。'
      : '請確認瀏覽器支援 WebGL 2 並已啟用硬體加速。重新載入會結束這一局。';
  retry.hidden = false;
  if (!recovery.open) recovery.showModal();
}
export const canvas = document.createElement('canvas');
export const context = canvas.getContext('webgl2', {
  alpha: true,
  antialias: false,
});

export function reportLoss() {
  document.getElementById('recoveryTitle')!.textContent = '正在恢復畫面';
  document.getElementById('recoveryText')!.textContent =
    '遊戲已暫停，畫面恢復後會繼續。';
  retry.hidden = true;
  if (!recovery.open) recovery.showModal();
}
