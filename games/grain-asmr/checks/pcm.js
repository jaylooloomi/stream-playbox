// Offline audit of exact source reuse, in audible start order.
const originalStart = AudioBufferSourceNode.prototype.start;
const signature = new WeakMap(),
  starts = [];
window.noteCue = (at, kind) => starts.push([at, 0, kind]);
AudioBufferSourceNode.prototype.start = function (t = 0, ...args) {
  const b = this.buffer;
  if (b && !this.loop) {
    if (!signature.has(b)) {
      const pcm = b.getChannelData(0);
      let id = 0;
      for (let i = 0; i < pcm.length; i++)
        id = (Math.imul(id, 31) + Math.round(pcm[i] * 8388607)) | 0;
      signature.set(b, [b.length, id]);
    }
    starts.push([Math.max(this.context.currentTime, t), ...signature.get(b)]);
  }
  return originalStart.call(this, t, ...args);
};
let installing;
const connect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function (dest, ...args) {
  if (dest === this.context.destination) {
    const ctx = this.context;
    if (!installing) {
      installing = (async () => {
        const url = URL.createObjectURL(
          new Blob(
            [
              `
      class Tap extends AudioWorkletProcessor{
        constructor(){super();this.i=0;this.pcm=new Float32Array(sampleRate*2);}
        process(inputs){
          const a=inputs[0];
          if(a.length)for(let j=0;j<a[0].length;j++){
            this.pcm[this.i++]=a[0][j];this.pcm[this.i++]=(a[1]||a[0])[j];
            if(this.i===this.pcm.length){
              this.port.postMessage(this.pcm,[this.pcm.buffer]);this.pcm=new Float32Array(sampleRate*2);this.i=0;
            }
          }
          return true;
        }
      }
      registerProcessor('tap',Tap)`,
            ],
            { type: 'text/javascript' },
          ),
        );
        await ctx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        const tap = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0 });
        tap.port.onmessage = (e) => {
          const a = new Uint8Array(e.data.buffer);
          let s = '';
          for (let i = 0; i < a.length; i += 8192)
            s += String.fromCharCode(...a.subarray(i, i + 8192));
          window.saveChunk(btoa(s));
        };
        return tap;
      })();
    }
    installing.then((tap) => connect.call(this, tap));
    window.audit = () => ({
      rate: ctx.sampleRate,
      starts: starts.sort((a, b) => a[0] - b[0]),
    });
  }
  return connect.call(this, dest, ...args);
};
