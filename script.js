// ==============================
// 주요 엘리먼트
// ==============================
const form = document.getElementById("question-form");
const input = document.getElementById("question");
const webcamVideo = document.getElementById("webcam-video");
const webcamOverlay = document.getElementById("webcam-overlay");
const webcamContainer = document.getElementById("webcam-container");
const textItems = document.querySelectorAll(".grid-item:not(.webcam):not(.image)");

// ==============================
// 상태 플래그/타이머
// ==============================
let contaminationTimer = null;
let isContaminated = false;
let gestureInterval = null;
let webcamStream = null, prevFrame = null;
let motionBuffer = [];
const motionWindow = 12;

// ==============================
// 웹캠 초기화
// ==============================
async function initWebcam() {
  try {
    webcamStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      audio: false
    });
    webcamVideo.srcObject = webcamStream;
    await webcamVideo.play();
    webcamOverlay.style.display = "none";
    console.log("✅ Webcam ready");
  } catch (err) {
    console.error("❌ Webcam error:", err);
    webcamOverlay.innerHTML =
      "CAMERA<br/>ACCESS DENIED<br/><small>브라우저 설정에서 카메라 허용을 확인하세요.</small>";
  }
}

// ==============================
// 닦는 제스처 감지
// ==============================
let prevMotionFrame = null;
function detectWebcamGesture() {
  if (!webcamStream || !webcamVideo.videoWidth) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = webcamVideo.videoWidth;
  canvas.height = webcamVideo.videoHeight;
  ctx.drawImage(webcamVideo, 0, 0, canvas.width, canvas.height);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);

  if (prevMotionFrame) {
    let diffSumTop = 0, diffSumBottom = 0;
    const total = frame.data.length / 4;
    const half = total / 2;

    for (let i = 0; i < total; i++) {
      const diff = Math.abs(frame.data[i * 4] - prevMotionFrame[i * 4]);
      if (i < half) diffSumTop += diff;
      else diffSumBottom += diff;
    }

    const avgTop = diffSumTop / half;
    const avgBottom = diffSumBottom / half;
    const diffBetweenZones = Math.abs(avgTop - avgBottom);
    motionBuffer.push(diffBetweenZones);
    if (motionBuffer.length > motionWindow) motionBuffer.shift();

    const max = Math.max(...motionBuffer);
    const min = Math.min(...motionBuffer);
    const verticalShake = max - min;

    if (verticalShake > 6.5) {
      handleShakeGesture();
      motionBuffer = [];
    }
  }
  prevMotionFrame = frame.data.slice();
}

function startWebcamGestureDetection() {
  if (!gestureInterval) gestureInterval = setInterval(detectWebcamGesture, 120);
}

function handleShakeGesture() {
  if (isContaminated) cleanText();
  webcamContainer.classList.add("shake-detected");
  webcamContainer.style.filter = "brightness(1.4) contrast(1.2)";
  setTimeout(() => {
    webcamContainer.classList.remove("shake-detected");
    webcamContainer.style.filter = "brightness(1) contrast(1)";
  }, 400);
}

// ==============================
// 오염 / 복원
// ==============================
function contaminateText() {
  if (isContaminated) return;
  textItems.forEach((it) => it.classList.add("contaminated", "contamination-animation"));
  isContaminated = true;
}

function scheduleRecontaminate() {
  if (contaminationTimer) clearTimeout(contaminationTimer);
  contaminationTimer = setTimeout(() => {
    isContaminated = false;
    contaminateText();
  }, 1500);
}

function cleanText() {
  textItems.forEach((it) => {
    it.classList.remove("contaminated", "contamination-animation");
    it.classList.add("cleaning");
    setTimeout(() => it.classList.remove("cleaning"), 400);
  });
  isContaminated = false;
  scheduleRecontaminate();
}

// ==============================
// GPT 답변 요청
// ==============================
// ==============================
// 고정형 철학적 답변 버전
// ==============================
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = input.value.trim();
  if (!q) {
    alert("⚠️ 질문을 입력해주세요.");
    return;
  }

  if (contaminationTimer) clearTimeout(contaminationTimer);
  isContaminated = false;
  textItems.forEach((it) => it.classList.add("loading"));

  let loadingInterval;
  let dotCount = 1;

  textItems.forEach((it) => {
    if (!it.classList.contains("image") && !it.classList.contains("webcam")) {
      it.textContent = "VANITAS IS THINKING.";
      fitTextToBox();
    }
  });

  loadingInterval = setInterval(() => {
    dotCount = (dotCount % 3) + 1;
    const dots = ".".repeat(dotCount);
    textItems.forEach((it) => {
      if (!it.classList.contains("image") && !it.classList.contains("webcam")) {
        it.textContent = `VANITAS IS THINKING${dots}`;
      }
    });
  }, 300);

  // ✳️ 여기서부터 실제 고정 답변 표시
  clearInterval(loadingInterval);

  const answerText = `
I believe that silence is not empty but full of unseen echoes and forgotten dreams that drift through time like dust over glass reminding us that everything we hold will fade and every light we praise will fall into another dawn where nothing truly ends but quietly begins again.
  `.trim();

  const words = answerText.split(" ").filter(Boolean);

  textItems.forEach((it) => {
    if (!it.classList.contains("image") && !it.classList.contains("webcam")) {
      it.textContent = "";
    }
  });

    // 즉시 전체 출력 버전
  textItems.forEach((it, i) => {
    if (!it.classList.contains("image") && !it.classList.contains("webcam")) {
      const word = words[i % words.length];
      it.textContent = word.toUpperCase();
      fitTextToBox();
    }
  });

  // 블러 타이머 바로 시작
  scheduleRecontaminate();

  // 입력창 초기화
  input.value = "";
});


// ==============================
// ✅ 화면 깜빡임 효과 함수 + 이미지 클릭
// ==============================
function flashScreen() {
  const flash = document.createElement("div");
  flash.className = "flash-overlay";
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 600);
}

document.querySelectorAll(".grid-item.image img").forEach((img) => {
  img.addEventListener("click", () => {
    flashScreen();
    form.dispatchEvent(new Event("submit", { cancelable: true }));
  });
});

// ==============================
// 폰트 자동 맞춤
// ==============================
function fitTextToBox() {
  textItems.forEach((item, index) => {
    if (item.classList.contains("image")) return;
    const text = item.textContent.trim();
    if (!text) return;

    const boxW = item.clientWidth * 0.9;
    const boxH = item.clientHeight * 0.9;

    const test = document.createElement("span");
    Object.assign(test.style, {
      position: "absolute",
      visibility: "hidden",
      whiteSpace: "nowrap",
      fontFamily: getComputedStyle(item).fontFamily,
      fontWeight: getComputedStyle(item).fontWeight,
      lineHeight: "1",
    });
    test.textContent = text;
    document.body.appendChild(test);

    const baseFactor = text.length > 10 ? 0.6 : text.length > 6 ? 0.8 : 1.0;
    const flowFactor = 1 - (index / textItems.length) * 0.3;

    let s = 300;
    test.style.fontSize = `${s}px`;
    while ((test.offsetWidth > boxW || test.offsetHeight > boxH) && s > 5) {
      s -= 1;
      test.style.fontSize = `${s}px`;
    }

    const finalSize = s * baseFactor * flowFactor;
    item.style.fontSize = `${finalSize}px`;
    document.body.removeChild(test);
  });
}

// ✅ 엔터 키로도 제출 가능하게
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    form.dispatchEvent(new Event("submit", { cancelable: true }));
  }
});

window.addEventListener("resize", () => setTimeout(fitTextToBox, 50));

// ==============================
// 페이지 로드 시 실행
// ==============================
window.addEventListener("DOMContentLoaded", () => {
  initWebcam();
  startWebcamGestureDetection();
});
