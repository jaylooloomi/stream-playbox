// Tap only Web Audio nodes wired directly to this page's speakers.
const originalConnect = AudioNode.prototype.connect;
let recorder,
  bus,
  pending = Promise.resolve();
AudioNode.prototype.connect = function (to, ...args) {
  if (to === this.context.destination) {
    if (!bus) {
      bus = this.context.createMediaStreamDestination();
      recorder = new MediaRecorder(bus.stream, {
        mimeType: 'audio/webm;codecs=opus',
        audioBitsPerSecond: 128000,
      });
      recorder.ondataavailable = (e) => {
        pending = pending.then(async () => {
          const a = new Uint8Array(await e.data.arrayBuffer());
          let s = '';
          for (let i = 0; i < a.length; i += 8192)
            s += String.fromCharCode(...a.subarray(i, i + 8192));
          await window.saveChunk(btoa(s));
        });
      };
      recorder.start(2000);
    }
    originalConnect.call(this, bus);
  }
  return originalConnect.call(this, to, ...args);
};
window.stopCapture = () =>
  new Promise((resolve) => {
    recorder.onstop = () => pending.then(resolve);
    recorder.stop();
  });
