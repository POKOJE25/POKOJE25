let video;
let detailStep;
let thresholdVal = 175;
let isMobileDevice;
let facingMode = 'user'; // 'user' = přední kamera, 'environment' = zadní
let videoPlaying = true;
let canvas;
let screenshotImage;

function isMobile() {
  let check = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent);
  return check || window.innerWidth <= 540;
}

function startVideo(cameraFacing) {
  if (video) {
    video.remove();
  }
  video = createCapture({
    video: {
      facingMode: cameraFacing,
      width: isMobileDevice ? 320 : windowWidth,
      height: isMobileDevice ? 240 : windowHeight
    },
    audio: false
  }, () => {
    videoPlaying = true;
    screenshotImage = null; // zrušení screenshotu
  });
  video.size(isMobileDevice ? 320 : windowWidth, isMobileDevice ? 240 : windowHeight);
  video.hide();
}

function setup() {
  pixelDensity(2);
  smooth();
  frameRate(120);

  isMobileDevice = isMobile();

  if (isMobileDevice) {
    detailStep = 3;
    canvas = createCanvas(min(windowWidth, 480), min(windowHeight, 640));
    startVideo(facingMode);
  } else {
    detailStep = 1;
    canvas = createCanvas(windowWidth, windowHeight);
    startVideo('user');
  }
}

function draw() {
  background('#9361ff');

  if (screenshotImage) {
    image(screenshotImage, 0, 0, width, height);
    return;
  }

  video.loadPixels();
  loadPixels();

  const w = video.width;
  const h = video.height;

  const videoAspect = w / h;
  const canvasAspect = width / height;

  let scale;
  let offsetX = 0;
  let offsetY = 0;

  if (canvasAspect > videoAspect) {
    scale = height / h;
    offsetX = (width - w * scale) / 2;
  } else {
    scale = width / w;
    offsetY = (height - h * scale) / 2;
  }

  noStroke();

  // Oranžové plochy - NE zrcadlově, proto přímo x bez převrácení
  fill('#ff5642');
  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      let idx = (y * w + x) * 4;
      let r = video.pixels[idx];
      let g = video.pixels[idx + 1];
      let b = video.pixels[idx + 2];
      let bright = (r * 0.4 + g * 0.4 + b * 0.2);
      if (bright > thresholdVal) {
        rect(offsetX + x * scale, offsetY + y * scale, detailStep * scale, detailStep * scale);
      }
    }
  }

  // Žluté jemné obrysy
  stroke('#ffff00');
  strokeWeight(0.7);
  noFill();

  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      let idx = (y * w + x) * 4;
      let r = video.pixels[idx];
      let g = video.pixels[idx + 1];
      let b = video.pixels[idx + 2];
      let bright = (r * 0.4 + g * 0.4 + b * 0.2);
      if (bright > thresholdVal) {
        let edge = false;
        const neighbors = [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1]
        ];
        for (let i = 0; i < neighbors.length; i++) {
          let nx = neighbors[i][0];
          let ny = neighbors[i][1];
          let nidx = (ny * w + nx) * 4;
          let nr = video.pixels[nidx];
          let ng = video.pixels[nidx + 1];
          let nb = video.pixels[nidx + 2];
          let nbright = (nr * 0.4 + ng * 0.4 + nb * 0.2);
          if (nbright <= thresholdVal) {
            edge = true;
            break;
          }
        }
        if (edge) {
          rect(offsetX + x * scale, offsetY + y * scale, detailStep * scale, detailStep * scale);
        }
      }
    }
  }

  if (isMobileDevice) {
    drawButtons();
  }
}

function drawButtons() {
  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos = height - btnSize - 20;

  function drawButton(x, y) {
    fill(0);
    rect(x, y, btnSize, btnSize, 20);
    fill(255);
    const innerSize = btnSize * 0.6;
    const offset = (btnSize - innerSize) / 2;
    rect(x + offset, y + offset, innerSize, innerSize, 12);
  }

  drawButton(xPos, yPos);

  yPos -= (btnSize + spacing);
  drawButton(xPos, yPos);
}

function mousePressed() {
  if (!isMobileDevice) return;

  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos1 = height - btnSize - 20;
  let yPos2 = yPos1 - (btnSize + spacing);

  // Přepínač kamery (horní tlačítko)
  if (mouseX >= xPos && mouseX <= xPos + btnSize &&
      mouseY >= yPos1 && mouseY <= yPos1 + btnSize) {
    facingMode = (facingMode === 'user') ? 'environment' : 'user';
    startVideo(facingMode);
  }

  // Tlačítko pro screenshot (spodní tlačítko)
  else if (mouseX >= xPos && mouseX <= xPos + btnSize &&
           mouseY >= yPos2 && mouseY <= yPos2 + btnSize) {
    if (videoPlaying) {
      screenshotImage = get();
      videoPlaying = false;
      screenshotImage.loadPixels();
      screenshotImage.save('snapshot', 'png');
    }
  }
}

function windowResized() {
  if (isMobileDevice) {
    resizeCanvas(min(windowWidth, 480), min(windowHeight, 640));
    if (video) video.size(320, 240);
    detailStep = 3;
  } else {
    resizeCanvas(windowWidth, windowHeight);
    if (video) video.size(windowWidth, windowHeight);
    detailStep = 1;
  }
}
