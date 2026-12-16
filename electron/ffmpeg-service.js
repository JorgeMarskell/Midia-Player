const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

let cachedHwEncoder = undefined;

function getFfmpegPath() {
  if (app.isPackaged) return path.join(process.resourcesPath, 'ffmpeg.exe');
  return require('ffmpeg-static');
}

function getFfprobePath() {
  if (app.isPackaged) return path.join(process.resourcesPath, 'ffprobe.exe');
  return require('ffprobe-static').path;
}

function runCommand(exe, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(exe, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(stderr || `Processo encerrado com código ${code}`));
    });
  });
}

function setLowPriority(pid) {
  if (process.platform !== 'win32' || !pid) return;
  try {
    execSync(
      `powershell -NoProfile -Command "(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).PriorityClass = 'BelowNormal'"`,
      { windowsHide: true, timeout: 3000 },
    );
  } catch { /* ignore */ }
}

async function probeMedia(inputPath) {
  const { stdout } = await runCommand(getFfprobePath(), [
    '-v', 'quiet', '-analyzeduration', '50M', '-probesize', '50M',
    '-print_format', 'json', '-show_format', '-show_streams', inputPath,
  ]);
  const data = JSON.parse(stdout);
  const videoStream = data.streams.find((s) => s.codec_type === 'video');
  const audioStream = data.streams.find((s) => s.codec_type === 'audio');
  return {
    duration: parseFloat(data.format.duration) || 0,
    size: parseInt(data.format.size, 10) || 0,
    bitrate: parseInt(data.format.bit_rate, 10) || 0,
    width: videoStream?.width || 0,
    height: videoStream?.height || 0,
    videoBitrate: parseInt(videoStream?.bit_rate, 10) || 0,
    audioBitrate: parseInt(audioStream?.bit_rate, 10) || 128000,
    videoCodec: videoStream?.codec_name || '',
    audioCodec: audioStream?.codec_name || '',
    hasAudio: !!audioStream,
  };
}

const probeVideo = probeMedia;

function hasEffects(effects = {}) {
  if ((effects.audioVolume ?? 100) !== 100) return true;
  if (effects.overlayAudio) return true;
  if (effects.speed && effects.speed !== 1) return true;
  if (effects.fadeIn || effects.fadeOut || effects.zoomAnim) return true;
  return false;
}

function needsScale(info, resolution) {
  const presets = { original: null, '1080p': 1080, '720p': 720, '480p': 480, '360p': 360 };
  return presets[resolution] && info.height > presets[resolution];
}

function canStreamCopy(info, outputPath, effects) {
  if (hasEffects(effects)) return false;
  const ext = path.extname(outputPath).toLowerCase();
  const okV = ['h264', 'hevc', 'h265', 'mpeg4'].includes(info.videoCodec);
  const okA = !info.audioCodec || ['aac', 'mp3', 'ac3'].includes(info.audioCodec);
  return ext !== '.mp4' || (okV && okA);
}

function getScaleFilter(width, height, resolution) {
  const presets = { original: null, '1080p': 1080, '720p': 720, '480p': 480, '360p': 360 };
  const targetH = presets[resolution];
  if (!targetH || !height || height <= targetH) return null;
  const targetW = Math.round((width / height) * targetH);
  return `scale=${targetW % 2 ? targetW + 1 : targetW}:${targetH % 2 ? targetH + 1 : targetH}`;
}

async function detectHardwareEncoder() {
  if (cachedHwEncoder !== undefined) return cachedHwEncoder;
  try {
    const { stderr } = await runCommand(getFfmpegPath(), ['-hide_banner', '-encoders']);
    cachedHwEncoder = ['h264_nvenc', 'h264_qsv', 'h264_amf'].find((e) => stderr.includes(e)) || null;
  } catch { cachedHwEncoder = null; }
  return cachedHwEncoder;
}

async function getExportPlan(inputPath, outputPath, startTime, endTime, resolution, effects = {}) {
  const info = await probeVideo(inputPath);
  const duration = Math.max(0, endTime - startTime);
  if (!hasEffects(effects) && !needsScale(info, resolution) && canStreamCopy(info, outputPath, effects)) {
    return {
      mode: 'copy', info, duration,
      label: 'Cópia rápida (sem recodificar)',
      estimatedSize: info.duration > 0 ? Math.round((info.size / info.duration) * duration) : 0,
    };
  }
  const hwEncoder = await detectHardwareEncoder();
  return {
    mode: hwEncoder ? 'hardware' : 'software', info, duration, hwEncoder,
    label: hwEncoder ? 'Aceleração por hardware' : 'Recodificação otimizada',
    estimatedSize: estimateSize(info, startTime, endTime, resolution, effects),
  };
}

function estimateSize(info, startTime, endTime, resolution, effects = {}) {
  let duration = Math.max(0, endTime - startTime);
  if (effects.speed && effects.speed !== 1) duration /= effects.speed;
  if (!duration) return 0;
  let br = info.videoBitrate || Math.max(0, info.bitrate - info.audioBitrate) || 2500000;
  const targetH = { '1080p': 1080, '720p': 720, '480p': 480, '360p': 360 }[resolution];
  if (targetH && info.height > targetH) {
    const w = Math.round((info.width / info.height) * targetH);
    br = Math.round(br * ((w * targetH) / (info.width * info.height || 1)));
  }
  let abr = info.audioBitrate || 128000;
  if (effects.overlayAudio) abr += 128000;
  return Math.round(((br + abr) * duration) / 8);
}

function getVideoEncoderArgs(hw) {
  if (hw === 'h264_nvenc') return ['-c:v', 'h264_nvenc', '-preset', 'p4', '-rc', 'vbr', '-cq', '23', '-b:v', '0'];
  if (hw === 'h264_qsv') return ['-c:v', 'h264_qsv', '-preset', 'fast', '-global_quality', '23'];
  if (hw === 'h264_amf') return ['-c:v', 'h264_amf', '-quality', 'speed', '-rc', 'cqp', '-qp_i', '23'];
  return ['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-threads', '0'];
}

function buildAtempoChain(speed) {
  const f = [];
  let s = speed;
  while (s > 2) { f.push('atempo=2'); s /= 2; }
  while (s < 0.5) { f.push('atempo=0.5'); s /= 0.5; }
  f.push(`atempo=${s.toFixed(4)}`);
  return f.join(',');
}

function buildArgs({ inputPath, outputPath, startTime, endTime, resolution, plan, effects = {} }) {
  const clipDuration = endTime - startTime;
  const speed = effects.speed || 1;
  const vol = (effects.audioVolume ?? 100) / 100;
  const ovlVol = (effects.overlayVolume ?? 100) / 100;
  const clip = effects.audioClip;

  if (plan.mode === 'copy') {
    return ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(startTime), '-i', inputPath,
      '-t', String(clipDuration), '-c', 'copy', '-avoid_negative_ts', 'make_zero', '-movflags', '+faststart', outputPath];
  }

  const args = ['-y', '-hide_banner', '-loglevel', 'info', '-ss', String(startTime), '-i', inputPath, '-t', String(clipDuration)];
  if (effects.overlayAudio) args.push('-i', effects.overlayAudio);

  const vfParts = [];
  if (speed !== 1) vfParts.push(`setpts=PTS/${speed}`);
  const scale = getScaleFilter(plan.info.width, plan.info.height, resolution);
  if (scale) vfParts.push(scale);
  if (effects.zoomAnim && plan.info.width && plan.info.height) {
    vfParts.push(`crop=w='iw/(1+0.28*sin(min(t,0.6)/0.6*3.14159))':h='ih/(1+0.28*sin(min(t,0.6)/0.6*3.14159))':x='(in_w-out_w)/2':y='(in_h-out_h)/2',scale=${plan.info.width}:${plan.info.height}`);
  }
  const fInDur = Math.max(0.1, effects.fadeInDuration ?? effects.fadeDuration ?? 1.5);
  const fOutDur = Math.max(0.1, effects.fadeOutDuration ?? effects.fadeDuration ?? 1.5);
  if (effects.fadeIn) vfParts.push(`fade=t=in:st=0:d=${fInDur}:color=black`);
  if (effects.fadeOut) vfParts.push(`fade=t=out:st=${Math.max(0, clipDuration / speed - fOutDur)}:d=${fOutDur}:color=black`);
  const vf = vfParts.length ? vfParts.join(',') : null;

  const vidOutDur = clipDuration / speed;
  const vidTlStart = typeof effects.timelineStart === 'number' ? effects.timelineStart : 0;
  const vidTlEnd = vidTlStart + vidOutDur;

  const useOverlay = effects.overlayAudio && clip
    && clip.timelineEnd > clip.timelineStart
    && clip.timelineEnd > vidTlStart
    && clip.timelineStart < vidTlEnd;

  if (useOverlay) {
    const relStart = Math.max(0, clip.timelineStart - vidTlStart);
    const relEnd = Math.min(vidOutDur, clip.timelineEnd - vidTlStart);
    const ovlDur = relEnd - relStart;
    const audioOffset = Math.max(0, vidTlStart - clip.timelineStart);
    const srcStart = (clip.sourceStart || 0) + audioOffset;
    const srcEnd = srcStart + ovlDur;
    const delayMs = Math.round(relStart * 1000);
    const filters = [];

    if (plan.info.hasAudio) {
      filters.push(`[0:a]volume=${vol}${speed !== 1 ? ',' + buildAtempoChain(speed) : ''}[a0]`);
    }
    let audioFilterParts = `[1:a]atrim=${srcStart}:${srcEnd},asetpts=PTS-STARTPTS,volume=${ovlVol}`;
    if (effects.audioFadeIn) {
      audioFilterParts += ',afade=t=in:ss=0:d=1.5:curve=esin';
    }
    if (effects.audioFadeOut) {
      audioFilterParts += `,afade=t=out:st=${Math.max(0, ovlDur - 1.5)}:d=1.5:curve=esin`;
    }
    audioFilterParts += `,adelay=${delayMs}|${delayMs}[a1]`;
    filters.push(audioFilterParts);

    if (plan.info.hasAudio) {
      filters.push('[a0][a1]amix=inputs=2:duration=first:dropout_transition=0[aout]');
    } else {
      filters.push('[a1]anull[aout]');
    }
    if (vf) filters.push(`[0:v]${vf}[vout]`);

    args.push('-filter_complex', filters.join(';'));
    args.push('-map', vf ? '[vout]' : '0:v:0', '-map', '[aout]');
  } else {
    if (vf) args.push('-vf', vf);
    if (plan.info.hasAudio && (vol !== 1 || speed !== 1)) {
      const af = [];
      if (vol !== 1) af.push(`volume=${vol}`);
      if (speed !== 1) af.push(buildAtempoChain(speed));
      args.push('-af', af.join(','));
    }
  }

  args.push(...getVideoEncoderArgs(plan.mode === 'hardware' ? plan.hwEncoder : null));
  args.push('-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', outputPath);
  return args;
}

function parseProgress(stderr, duration) {
  const m = stderr.match(/time=(\d{2}):(\d{2}):(\d{2}[.\d]*)/g);
  if (!m || !duration) return 0;
  const p = m[m.length - 1].replace('time=', '').split(':');
  const s = parseFloat(p[0]) * 3600 + parseFloat(p[1]) * 60 + parseFloat(p[2]);
  return Math.min(100, Math.round((s / duration) * 100));
}

function exportVideo(opts) {
  const { inputPath, outputPath, startTime, endTime, resolution, effects, onProgress } = opts;
  return new Promise((resolve, reject) => {
    getExportPlan(inputPath, outputPath, startTime, endTime, resolution, effects)
      .then((plan) => {
        const proc = spawn(getFfmpegPath(), buildArgs({ inputPath, outputPath, startTime, endTime, resolution, plan, effects }), { windowsHide: true });
        let stderr = '';
        proc.on('spawn', () => setLowPriority(proc.pid));
        proc.stderr.on('data', (d) => { stderr += d.toString(); if (onProgress) onProgress(parseProgress(stderr, plan.duration)); });
        proc.on('error', reject);
        proc.on('close', (code) => {
          if (code === 0) resolve({ outputPath, size: fs.statSync(outputPath).size, mode: plan.mode, label: plan.label });
          else reject(new Error(stderr.slice(-600) || `FFmpeg código ${code}`));
        });
      }).catch(reject);
  });
}


async function exportMultiClip({ clips, outputPath, resolution, overlay, audioOverlays, onProgress }) {
  const os   = require('os');
  const ffmpeg = getFfmpegPath();
  const tempFiles = [];

  for (let i = 0; i < clips.length; i++) {
    const clip    = clips[i];
    const tmpFile = path.join(os.tmpdir(), `midiaplayer_${Date.now()}_${i}.mp4`);
    tempFiles.push(tmpFile);

    const effects = {
      speed: clip.speed || 1,
      fadeIn: !!clip.fadeIn,
      fadeOut: !!clip.fadeOut,
      fadeInDuration: clip.fadeInDuration,
      fadeOutDuration: clip.fadeOutDuration,
      fadeDuration: clip.fadeDuration,
      zoomAnim: !!clip.zoomAnim,
      audioVolume: typeof clip.volume === 'number' ? clip.volume : 100,
    };
    const plan    = await getExportPlan(clip.path, tmpFile, clip.trimStart, clip.trimEnd, resolution, effects);
    const args    = buildArgs({ inputPath: clip.path, outputPath: tmpFile,
                                startTime: clip.trimStart, endTime: clip.trimEnd,
                                resolution, plan, effects });

    await new Promise((resolve, reject) => {
      const proc = spawn(ffmpeg, args, { windowsHide: true });
      let stderr  = '';
      proc.on('spawn', () => setLowPriority(proc.pid));
      proc.stderr.on('data', (d) => {
        stderr += d.toString();
        if (onProgress) {
          const clipDur = (clip.trimEnd - clip.trimStart) / effects.speed;
          const p       = parseProgress(stderr, clipDur);
          onProgress(Math.round((i / clips.length) * 80 + (p * 0.8) / clips.length));
        }
      });
      proc.on('error', reject);
      proc.on('close', (code) => code === 0 ? resolve() : reject(new Error(stderr.slice(-400) || `Clip ${i} falhou`)));
    });
  }

  // Gera arquivo de lista para concat
  const listFile    = path.join(require('os').tmpdir(), `midiaplayer_list_${Date.now()}.txt`);
  const listContent = tempFiles.map(f => `file '${f.replace(/\\/g, '/')}'`).join('\n');
  fs.writeFileSync(listFile, listContent);

  // Normaliza lista de overlays de áudio (suporta array audioOverlays ou objeto overlay legado)
  let overlayList = [];
  if (Array.isArray(audioOverlays) && audioOverlays.length > 0) {
    overlayList = audioOverlays;
  } else if (overlay?.overlayAudio) {
    overlayList = [{
      path: overlay.overlayAudio,
      trimStart: overlay.audioClip?.sourceStart ?? 0,
      trimEnd: overlay.audioClip?.sourceEnd ?? 0,
      timelineStart: overlay.audioClip?.timelineStart ?? 0,
      volume: overlay.overlayVolume ?? 100,
    }];
  }

  const hasAudioOverlays = overlayList.length > 0;
  const concatOut = hasAudioOverlays ? path.join(os.tmpdir(), `midiaplayer_concat_${Date.now()}.mp4`) : outputPath;

  // Concatena os clipes
  const concatArgs = [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'concat', '-safe', '0', '-i', listFile,
    '-c', 'copy', concatOut,
  ];
  await new Promise((resolve, reject) => {
    const proc = spawn(ffmpeg, concatArgs, { windowsHide: true });
    let stderr  = '';
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => code === 0 ? resolve() : reject(new Error(stderr.slice(-400) || 'Concat falhou')));
  });

  // Se houver overlays de áudio (MP3 ou Faixa de Áudio separada), faz mix com o vídeo concatenado
  if (hasAudioOverlays) {
    tempFiles.push(concatOut);
    const info = await probeVideo(concatOut);

    const mixArgs = ['-y', '-hide_banner', '-loglevel', 'error', '-i', concatOut];
    const filterParts = [];
    const mixInputs = [];

    if (info.hasAudio) {
      filterParts.push(`[0:a]volume=1,aresample=48000[a0]`);
      mixInputs.push('[a0]');
    }

    for (let idx = 0; idx < overlayList.length; idx++) {
      const ovl = overlayList[idx];
      const streamIdx = idx + 1;
      const dur = Math.max(0.1, (ovl.trimEnd || 0) - (ovl.trimStart || 0));
      mixArgs.push('-ss', String(ovl.trimStart || 0), '-i', ovl.path, '-t', String(dur));

      const delayMs = Math.max(0, Math.round((ovl.timelineStart || 0) * 1000));
      const vol = Math.max(0, (ovl.volume ?? 100) / 100);
      filterParts.push(`[${streamIdx}:a]volume=${vol},aresample=48000,adelay=${delayMs}:all=1[a${streamIdx}]`);
      mixInputs.push(`[a${streamIdx}]`);
    }

    if (mixInputs.length > 1) {
      filterParts.push(`${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=0:normalize=0[aout]`);
    } else if (mixInputs.length === 1) {
      filterParts.push(`${mixInputs[0]}anull[aout]`);
    }

    mixArgs.push(
      '-filter_complex', filterParts.join(';'),
      '-map', '0:v:0',
      '-map', '[aout]',
      '-c:v', 'copy',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-movflags', '+faststart',
      outputPath
    );

    await new Promise((resolve, reject) => {
      const proc = spawn(ffmpeg, mixArgs, { windowsHide: true });
      let stderr = '';
      proc.stderr.on('data', (d) => { stderr += d.toString(); });
      proc.on('error', reject);
      proc.on('close', (code) => code === 0 ? resolve() : reject(new Error(stderr.slice(-400) || 'Mixagem de faixas de áudio falhou')));
    });
  }

  // Limpeza
  for (const f of tempFiles) { try { fs.unlinkSync(f); } catch { /* ignore */ } }
  try { fs.unlinkSync(listFile); } catch { /* ignore */ }

  if (onProgress) onProgress(100);
  return { outputPath, size: fs.statSync(outputPath).size };
}

module.exports = { probeVideo, probeMedia, estimateSize, getExportPlan, exportVideo, exportMultiClip };

