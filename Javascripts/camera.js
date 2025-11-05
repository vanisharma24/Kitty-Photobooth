// constants
const WIDTH = 1100, HEIGHT = 1300, HALF = HEIGHT / 2;

// cap liveVideo visible width
const MAX_VIDEO_WIDTH = 640.5;

// moved DOM queries into DOMContentLoaded to avoid null refs
document.addEventListener('DOMContentLoaded', () => {
  // dom elements (populate after DOM ready)
  const elements = {
    video: document.getElementById('liveVideo'),
    canvas: document.getElementById('finalCanvas'),
    ctx: null,
    takePhotoBtn: document.getElementById('takePhoto'),
    downloadBtn: document.getElementById('downloadBtn'),
    countdownEl: document.querySelector('.countdown-timer')
  };

  // defensive: ensure canvas/context exist
  if (elements.canvas) {
    elements.canvas.width = WIDTH;
    elements.canvas.height = HEIGHT;
    elements.canvas.style.width = '100%';
    elements.canvas.style.height = 'auto';
    elements.canvas.style.display = 'block';
    elements.canvas.style.position = 'relative';
    elements.ctx = elements.canvas.getContext('2d');
    // ensure parent is positioned so absolute video aligns correctly
    const parent = elements.canvas.parentElement;
    if (parent) parent.style.position = 'relative';
  } else {
    console.warn('finalCanvas not found');
  }

  // defensive: ensure video is present and positioned
  if (elements.video) {
    elements.video.style.position = 'absolute';
    elements.video.style.left = '0';
    elements.video.style.width = '100%';
    elements.video.style.height = '50%';
    elements.video.style.objectFit = 'cover';
    elements.video.style.display = 'none';
  } else {
    console.warn('liveVideo element not found');
  }

  let photoStage = 0; // 0=top,1=bottom,2=done

  // move video to half
  const moveVideoToHalf = i => {
    const { video } = elements;
    if (!video) return;
    video.style.display = 'block';
    video.style.top = i === 0 ? '0' : '50%';
    video.style.left = '0';
    video.style.width = '100%';
    video.style.height = '50%';
  };

  // replace the old moveVideoToSlot with a width-capped implementation
  const moveVideoToSlot = slotIndex => {
    const { video, canvas } = elements;
    if (!video || !canvas) return;

    const container = canvas.parentElement;
    if (!container) return;

    // actual displayed size of the canvas container
    const rect = container.getBoundingClientRect();
    const displayHeight = rect.height;
    const displayWidth = rect.width;

    // compute slot top and height in displayed pixels
    const slotTopPx = (TOP_BLANK / HEIGHT) * displayHeight + slotIndex * (SLOT / HEIGHT) * displayHeight;
    const slotHeightPx = (SLOT / HEIGHT) * displayHeight;

    // enforce maximum visible video width
    const desiredWidth = Math.min(displayWidth, MAX_VIDEO_WIDTH);

    // center horizontally if width was reduced
    const leftAdjusted = Math.round((displayWidth - desiredWidth) / 2);

    // keep slot height so video fills vertically; object-fit: cover will crop horizontally if needed
    const desiredHeight = Math.round(slotHeightPx);

    video.style.position = 'absolute';
    video.style.left = `${leftAdjusted}px`;
    video.style.top = `${Math.round(slotTopPx)}px`;
    video.style.width = `${Math.round(desiredWidth)}px`;
    video.style.height = `${desiredHeight}px`;
    video.style.objectFit = 'cover';
    video.style.display = 'block';
    video.style.zIndex = '2';
    video.style.transform = 'scaleX(-1)'; // selfie mirror
  };

  // countdown
  const startCountdown = callback => {
    let count = 3;
    const { countdownEl } = elements;
    if (!countdownEl) {
      setTimeout(callback, 3000);
      return;
    }
    countdownEl.textContent = count;
    countdownEl.style.display = 'flex';
    const intervalId = setInterval(() => {
      count--;
      if (count > 0) countdownEl.textContent = count;
      else {
        clearInterval(intervalId);
        countdownEl.style.display = 'none';
        callback();
      }
    }, 1000);
  };

  // capture photo
  const capturePhoto = () => {
    const { video, ctx, takePhotoBtn } = elements;
    if (!video || !ctx) return;
    const yOffset = photoStage === 0 ? 0 : HALF;
    const vW = video.videoWidth, vH = video.videoHeight;
    const targetAspect = WIDTH / HALF, vAspect = vW / vH;
    let sx, sy, sw, sh;

    if (vAspect > targetAspect) { sh = vH; sw = vH * targetAspect; sx = (vW - sw) / 2; sy = 0; }
    else { sw = vW; sh = vW / targetAspect; sx = 0; sy = (vH - sh) / 2; }

    ctx.save();
    ctx.translate(WIDTH, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, sw, sh, 0, yOffset, WIDTH, HALF);
    ctx.restore();

    photoStage++;
    if (photoStage === 1) { moveVideoToHalf(1); if (takePhotoBtn) takePhotoBtn.disabled = false; }
    else if (photoStage === 2) finalizePhotoStrip();
  };

  // finalize photo strip
  const finalizePhotoStrip = () => {
    const { video, ctx, canvas } = elements;
    if (video) video.style.display = 'none';
    if (!ctx || !canvas) return;
    const frame = new Image();
    frame.src = '../Assets/camerapage/frame.png';
    frame.onload = () => {
      ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
      localStorage.setItem('photoStrip', canvas.toDataURL('image/png'));
      setTimeout(() => window.location.href = 'final.html', 50);
    };
    if (frame.complete) frame.onload();
  };

  // download photo
  const downloadPhoto = () => {
    const { canvas } = elements;
    if (!canvas) return;
    canvas.toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = 'photo-strip.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  // setup camera
  const setupCamera = () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Camera API not supported in this browser.');
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 2560 }, height: { ideal: 1440 }, facingMode: 'user' }, audio: false })
      .then(stream => { if (elements.video) { elements.video.srcObject = stream; elements.video.play().catch(()=>{}); moveVideoToHalf(0); } })
      .catch(err => alert('Camera access failed: ' + err));
  };

  // setup events (guard nulls)
  const setupEventListeners = () => {
    const { takePhotoBtn, downloadBtn } = elements;

    if (takePhotoBtn) {
      takePhotoBtn.addEventListener('click', () => {
        if (photoStage > 1) return;
        takePhotoBtn.disabled = true;
        startCountdown(capturePhoto);
      });
    } else console.warn('takePhoto button not found');

    if (downloadBtn) downloadBtn.addEventListener('click', downloadPhoto);
    else console.warn('downloadBtn not found');

    window.addEventListener('resize', () => {
      if (photoStage === 0) moveVideoToHalf(0);
      else if (photoStage === 1) moveVideoToHalf(1);
    });
  };

  // initialize photo booth
  const initPhotoBooth = () => { setupCamera(); setupEventListeners(); };
  initPhotoBooth();

  // logo redirect
  const logo = document.querySelector('.logo');
  if (logo) logo.addEventListener('click', () => window.location.href = 'index.html');
});
