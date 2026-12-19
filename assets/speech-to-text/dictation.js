/*!
 * Realtime dictation for pages/realtime.html.
 *
 * The microphone stream is captured in this tab and transcribed locally with
 * the same Whisper model the site serves from /models/Xenova/whisper-tiny.en.
 * No audio or transcript is sent to an endpoint.
 */
(function () {
  'use strict';

  var MODEL_ID = 'Xenova/whisper-tiny.en';
  var TARGET_RATE = 16000;
  var CHUNK_SECONDS = 6;
  var MIN_CHUNK_SECONDS = 0.6;
  var LIB_URLS = [
    'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js',
    'https://unpkg.com/@xenova/transformers@2.17.2/dist/transformers.min.js',
    'https://registry.npmmirror.com/@xenova/transformers/2.17.2/files/dist/transformers.min.js'
  ];

  var els = {};
  var mediaStream = null;
  var audioCtx = null;
  var sourceNode = null;
  var processor = null;
  var inputRate = 0;
  var buffers = [];
  var bufferedSamples = 0;
  var recording = false;
  var stopping = false;
  var activeJob = false;
  var queue = [];
  var pipelinePromise = null;
  var copyTimer = null;
  var session = 0;

  function $(id) { return document.getElementById(id); }

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function setStatus(message, isError) {
    if (!els.status) return;
    els.status.textContent = message;
    els.status.classList.toggle('is-error', !!isError);
  }

  function setButtons() {
    if (!els.start || !els.stop || !els.copy) return;
    els.start.disabled = recording || stopping;
    els.stop.disabled = !recording;
    if (els.text) els.copy.disabled = !els.text.value.trim();
  }

  function updateCopy() {
    if (!els.copy || !els.text) return;
    els.copy.disabled = !els.text.value.trim();
  }

  function isSecure() {
    return window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  }

  function showRecovery(message) {
    if (els.recoveryText) els.recoveryText.textContent = message;
    if (els.recovery) els.recovery.hidden = false;
    setStatus('Microphone access is blocked. Follow the steps below, then try again.', true);
  }

  function hideRecovery() {
    if (els.recovery) els.recovery.hidden = true;
  }

  function start() {
    if (recording || stopping) return;
    hideRecovery();
    setStatus('Requesting microphone access…');
    if (!isSecure() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      recording = false;
      setButtons();
      showRecovery(!isSecure() ? 'Microphone access needs HTTPS. Open https://speechtotext.biz/pages/realtime.html in your browser, then choose Try again.' : 'This browser does not expose microphone access. Try a current version of Chrome, Edge, Firefox or Safari.');
      return;
    }

    session += 1;
    var mySession = session;
    recording = true;
    setButtons();

    navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    }).then(function (stream) {
      if (mySession !== session || !recording) {
        stream.getTracks().forEach(function (track) { try { track.stop(); } catch (e) {} });
        stopping = false;
        maybeFinish();
        return;
      }
      mediaStream = stream;
      try {
        setupCapture(stream);
      } catch (err) {
        disconnectCapture();
        recording = false;
        stopping = false;
        setButtons();
        console.error(err);
        showRecovery('This browser could not open an audio context for the microphone. Try a current browser or a different device.');
        return;
      }
      setStatus('Listening on this device. Text appears as each short chunk is transcribed.');
      ensureModel().then(function () {
        if (recording && !activeJob && !queue.length) {
          setStatus('Listening on this device. Text appears as each short chunk is transcribed.');
        }
      }).catch(function (err) {
        console.error(err);
        if (recording) {
          setStatus('The on-device model could not load. Check your connection and choose Start dictation to retry.', true);
        }
      });
    }).catch(function (err) {
      if (mySession !== session) {
        if (!recording) {
          stopping = false;
          setButtons();
        }
        return;
      }
      recording = false;
      stopping = false;
      setButtons();
      handleMicError(err);
    });
  }

  function stop() {
    if (!recording && !stopping) return;
    session += 1;
    recording = false;
    stopping = true;
    setButtons();
    setStatus('Stopping — finishing the last chunk on this device…');
    disconnectCapture();

    if (bufferedSamples > 0) {
      if (bufferedSamples >= Math.round(inputRate * MIN_CHUNK_SECONDS)) {
        var remaining = bufferedSamples;
        var chunk = takeSamples(remaining);
        if (chunk) enqueue(resample(chunk, inputRate));
      } else {
        buffers = [];
        bufferedSamples = 0;
      }
    }

    if (audioCtx) {
      var ctx = audioCtx;
      audioCtx = null;
      try { ctx.close(); } catch (e) {}
    }
    maybeFinish();
  }

  function handleMicError(err) {
    var name = err && err.name;
    var message;
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      message = 'Microphone permission was denied. In your browser, open the site settings (the padlock or icon in the address bar), set Microphone to Allow for speechtotext.biz, then choose Try again.';
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      message = 'No microphone was found. Connect a microphone, make sure it is enabled in your system sound settings, then choose Try again.';
    } else if (name === 'SecurityError') {
      message = 'The browser blocked microphone access because the page is not on HTTPS. Open the site over https:// and choose Try again.';
    } else if (name === 'NotReadableError' || name === 'TrackStartError') {
      message = 'The microphone is busy or unavailable. Close other apps that are using it, then choose Try again.';
    } else {
      message = 'The microphone could not be opened. Check your browser and system microphone settings, then choose Try again.';
    }
    console.error(err);
    showRecovery(message);
  }

  function setupCapture(stream) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('AudioContext is not available');
    audioCtx = new AC();
    if (audioCtx.state === 'suspended' && audioCtx.resume) {
      try { audioCtx.resume(); } catch (e) {}
    }
    inputRate = audioCtx.sampleRate || 48000;
    sourceNode = audioCtx.createMediaStreamSource(stream);
    processor = audioCtx.createScriptProcessor(4096, 1, 1);
    processor.onaudioprocess = onAudio;
    sourceNode.connect(processor);
    processor.connect(audioCtx.destination);
  }

  function onAudio(event) {
    if (!recording) return;
    var input = event.inputBuffer.getChannelData(0);
    if (!input || !input.length) return;
    var copy = new Float32Array(input.length);
    copy.set(input);
    buffers.push(copy);
    bufferedSamples += copy.length;
    var target = Math.round(inputRate * CHUNK_SECONDS);
    if (!target || target < 1) return;
    while (bufferedSamples >= target) {
      var chunk = takeSamples(target);
      if (chunk) enqueue(resample(chunk, inputRate));
    }
  }

  function takeSamples(count) {
    var out = new Float32Array(count);
    var offset = 0;
    while (offset < count && buffers.length) {
      var b = buffers[0];
      var need = count - offset;
      if (b.length <= need) {
        out.set(b, offset);
        offset += b.length;
        buffers.shift();
      } else {
        out.set(b.subarray(0, need), offset);
        buffers[0] = b.subarray(need);
        offset += need;
      }
    }
    bufferedSamples -= offset;
    return out;
  }

  function disconnectCapture() {
    if (processor) {
      try { processor.disconnect(); } catch (e) {}
      processor.onaudioprocess = null;
      processor = null;
    }
    if (sourceNode) {
      try { sourceNode.disconnect(); } catch (e) {}
      sourceNode = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(function (track) { try { track.stop(); } catch (e) {} });
      mediaStream = null;
    }
  }

  function maybeFinish() {
    if (recording || activeJob || queue.length) return;
    if (!stopping) {
      setButtons();
      return;
    }
    stopping = false;
    setButtons();
    updateCopy();
    if (els.text && els.text.value.trim()) {
      setStatus('Stopped. Your transcript stays here and is editable. Use Copy to put it on the clipboard.');
    } else {
      setStatus('Stopped. No speech was transcribed yet.');
    }
  }

  function enqueue(samples) {
    if (!samples || samples.length < TARGET_RATE * 0.25) return;
    queue.push(samples);
    pump();
  }

  function pump() {
    if (activeJob) return;
    if (!queue.length) {
      maybeFinish();
      return;
    }
    activeJob = true;
    var samples = queue.shift();
    ensureModel().then(function (pipe) {
      if (recording) setStatus('Transcribing the latest short chunk on this device…');
      return pipe(samples, {
        return_timestamps: false,
        chunk_length_s: 30,
        stride_length_s: 5,
        language: 'en',
        task: 'transcribe'
      });
    }).then(function (out) {
      var text = cleanText(out && out.text);
      if (text) appendText(text);
      if (recording) setStatus('Listening on this device. Text appears as each short chunk is transcribed.');
    }).catch(function (err) {
      console.error(err);
      var msg = 'A short chunk could not be transcribed on this device. ' + (err && err.message ? err.message : 'Please try again.');
      if (stopping) {
        stopping = false;
        queue = [];
        setButtons();
        setStatus('Stopped. ' + msg, true);
      } else {
        setStatus(msg, true);
      }
    }).then(function () {
      activeJob = false;
      pump();
    });
  }

  function ensureModel() {
    if (pipelinePromise) return pipelinePromise;
    pipelinePromise = loadLibrary().then(function (tf) {
      installModelFetchPatch();
      tf.env.allowLocalModels = true;
      tf.env.allowRemoteModels = false;
      tf.env.localModelPath = '/models/';
      try {
        var wasm = tf.env.backends && tf.env.backends.onnx && tf.env.backends.onnx.wasm;
        if (wasm) wasm.numThreads = 1;
      } catch (e) {}
      if (recording) setStatus('Loading the on-device model (one-time download, cached after)…');
      return tf.pipeline('automatic-speech-recognition', MODEL_ID, {
        quantized: true,
        progress_callback: function (p) {
          if (p && p.status === 'progress' && typeof p.progress === 'number') {
            if (recording) setStatus('Loading the on-device model… ' + Math.round(p.progress) + '%');
          } else if (p && p.status === 'ready') {
            if (recording) setStatus('On-device model ready. Listening…');
          }
        }
      });
    }).catch(function (err) {
      pipelinePromise = null;
      throw err;
    });
    return pipelinePromise;
  }

  function loadLibrary() {
    if (window.transformers && typeof window.transformers.pipeline === 'function') {
      return Promise.resolve(window.transformers);
    }
    return (function tryNext(i) {
      if (i >= LIB_URLS.length) {
        return Promise.reject(new Error('The transcription library could not be loaded. Check your connection and try again.'));
      }
      var url = LIB_URLS[i];
      var timeout = new Promise(function (resolve, reject) {
        setTimeout(function () { reject(new Error('CDN timeout')); }, 25000);
      });
      return Promise.race([import(url), timeout]).then(function (mod) {
        if (!mod || typeof mod.pipeline !== 'function') return tryNext(i + 1);
        window.transformers = mod;
        try {
          var wasm = mod.env.backends && mod.env.backends.onnx && mod.env.backends.onnx.wasm;
          if (wasm) wasm.wasmPaths = url.replace('transformers.min.js', '');
        } catch (e) {}
        return mod;
      }, function () {
        return tryNext(i + 1);
      });
    })(0);
  }

  function installModelFetchPatch() {
    if (window.__sttDictationFetchPatched) return;
    window.__sttDictationFetchPatched = true;
    var origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : ((input && input.url) || '');
      if (url.indexOf('/models/') !== -1 && url.indexOf('decoder_model_merged_quantized.onnx') !== -1 && url.indexOf('.part') === -1) {
        return Promise.all([origFetch(url + '.part00'), origFetch(url + '.part01')]).then(function (rs) {
          if (!rs[0].ok || !rs[1].ok) return origFetch(input, init);
          return Promise.all([rs[0].arrayBuffer(), rs[1].arrayBuffer()]).then(function (bufs) {
            var out = new Uint8Array(bufs[0].byteLength + bufs[1].byteLength);
            out.set(new Uint8Array(bufs[0]), 0);
            out.set(new Uint8Array(bufs[1]), bufs[0].byteLength);
            return new Response(out.buffer, {
              headers: {
                'Content-Type': 'application/octet-stream',
                'Content-Length': String(out.byteLength)
              }
            });
          });
        });
      }
      return origFetch(input, init);
    };
  }

  function resample(input, fromRate) {
    if (!input || !input.length) return input;
    if (!fromRate || fromRate === TARGET_RATE) return input;
    var ratio = fromRate / TARGET_RATE;
    var length = Math.max(1, Math.round(input.length / ratio));
    var out = new Float32Array(length);
    for (var i = 0; i < length; i++) {
      var idx = i * ratio;
      var i0 = Math.floor(idx);
      var i1 = Math.min(i0 + 1, input.length - 1);
      var frac = idx - i0;
      out[i] = input[i0] * (1 - frac) + input[i1] * frac;
    }
    return out;
  }

  function cleanText(text) {
    var t = String(text || '').replace(/ +/g, ' ').trim();
    if (t.charAt(0) === '[' && t.charAt(t.length - 1) === ']') return '';
    return t;
  }

  function appendText(text) {
    if (!els.text) return;
    var next = cleanText(text);
    if (!next) return;
    var raw = els.text.value;
    var prev = raw.replace(/ +$/, '');
    var sep = '';
    if (prev) {
      if (prev.charCodeAt(prev.length - 1) === 10) {
        sep = '';
      } else if (/[.!?…]$/.test(prev)) {
        sep = ' ';
      } else if (/[.,;:]$/.test(prev)) {
        sep = ' ';
      } else {
        sep = '. ';
      }
    }
    if (!prev || /[.!?…]$/.test(prev)) {
      next = next.charAt(0).toUpperCase() + next.slice(1);
    }
    els.text.value = (prev ? prev + sep : '') + next;
    els.text.scrollTop = els.text.scrollHeight;
    updateCopy();
  }

  function copyTranscript() {
    if (!els.text) return;
    var text = els.text.value.trim();
    if (!text) {
      setStatus('There is no transcript to copy yet.');
      return;
    }
    var done = function () {
      if (!els.copy) return;
      els.copy.textContent = 'Copied';
      setStatus('Transcript copied to the clipboard.');
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        els.copy.textContent = 'Copy';
        copyTimer = null;
      }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    try {
      var start = els.text.selectionStart;
      var end = els.text.selectionEnd;
      els.text.focus();
      els.text.select();
      var ok = document.execCommand('copy');
      els.text.setSelectionRange(start, end);
      if (ok) done();
      else setStatus('Copy is not available in this browser. Select the transcript and copy it manually.', true);
    } catch (e) {
      setStatus('Copy is not available in this browser. Select the transcript and copy it manually.', true);
    }
  }

  ready(function () {
    els.start = $('dictationStart');
    els.stop = $('dictationStop');
    els.copy = $('dictationCopy');
    els.retry = $('dictationRetry');
    els.status = $('dictationStatus');
    els.text = $('dictationText');
    els.recovery = $('dictationRecovery');
    els.recoveryText = $('dictationRecoveryText');

    if (!els.start || !els.stop || !els.copy || !els.text || !els.status) return;

    els.start.addEventListener('click', start);
    els.stop.addEventListener('click', stop);
    els.copy.addEventListener('click', copyTranscript);
    if (els.retry) els.retry.addEventListener('click', start);
    els.text.addEventListener('input', updateCopy);

    updateCopy();
    setButtons();
  });
})();
