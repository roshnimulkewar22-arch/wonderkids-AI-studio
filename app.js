

/* WONDERKIDS AI STUDIO — complete app.js */
"use strict";

const $ = (id) => document.getElementById(id);
const canvas = $("videoCanvas");
const ctx = canvas.getContext("2d");

let scenes = [];
let currentScene = 0;
let isPlaying = false;
let animationFrame = null;
let recordedChunks = [];
let projectTitle = "My WonderKids Story";
let voices = [];

const W = 1280;
const H = 720;

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function setStatus(message) {
  const status = $("exportStatus");
  if (status) status.textContent = message;
}

function updateSceneCount() {
  const count = $("sceneCount");
  if (count) count.textContent = `${scenes.length} ${scenes.length === 1 ? "scene" : "scenes"}`;
}

/* Navigation */
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".page").forEach((page) => page.classList.remove("active"));
    tab.classList.add("active");
    const page = $(tab.dataset.tab);
    if (page) page.classList.add("active");
    if (tab.dataset.tab === "video") drawScene(0);
  });
});

/* Story writer */
function makeStory() {
  const idea = $("idea").value.trim();
  if (!idea) {
    showToast("Please enter a story idea first.");
    $("idea").focus();
    return;
  }

  const age = $("age").value;
  const title = $("title").value.trim() || "A Little Adventure";
  const match = idea.match(/(?:a|an|the)\s+([a-z]+(?:\s+[a-z]+)?)/i);
  const character = match ? match[1] : "our little hero";

  const paragraphs = [
    `Once upon a time, in a bright and beautiful place, there lived ${character}.`,
    `One sunny morning, ${character} discovered something surprising. It was the beginning of a wonderful adventure!`,
    `As the adventure continued, ${character} met new friends who needed a little help.`,
    `At first, the challenge seemed difficult. But ${character} took a deep breath, thought carefully, and tried again.`,
    `With kindness, courage, and teamwork, the friends solved the problem together.`,
    `Everyone cheered. ${character} discovered that helping others can make an ordinary day magical.`,
    `And from that day on, the friends shared many more happy adventures. The End!`
  ];

  if (age === "3–5 years") {
    paragraphs[3] = "Oh dear! There was a little problem. But the friends did not give up.";
    paragraphs[4] = "They helped one another and solved the problem. Hooray!";
  }

  $("title").value = title;
  $("storyText").value = paragraphs.join("\n\n");
  projectTitle = title;
  showToast("Your story is ready!");
}

$("generateStory").addEventListener("click", makeStory);

document.querySelectorAll("[data-idea]").forEach((button) => {
  button.addEventListener("click", () => {
    $("idea").value = button.dataset.idea;
    $("idea").focus();
  });
});

/* Storyboard */
function splitIntoScenes() {
  const story = $("storyText").value.trim();
  if (!story) {
    showToast("Create or write a story first.");
    return;
  }

  projectTitle = $("title").value.trim() || "My WonderKids Story";
  const paragraphs = story.split(/\n+/).map((p) => p.trim()).filter(Boolean);

  scenes = paragraphs.map((text, index) => ({
    id: Date.now() + index,
    text,
    image: null,
    imageData: null,
    duration: Number($("duration").value) || 5,
    effect: ["zoom", "pan", "float", "zoom-out"][index % 4]
  }));

  currentScene = 0;
  renderSceneList();
  $("narration").value = scenes[0] ? scenes[0].text : story;
  drawScene(0);
  showToast(`${scenes.length} scenes created!`);
  document.querySelector('[data-tab="scenes"]').click();
}

$("makeScenes").addEventListener("click", splitIntoScenes);

function renderSceneList() {
  const list = $("sceneList");
  list.innerHTML = "";

  if (!scenes.length) {
    list.innerHTML = '<div class="empty">Your storyboard is waiting for its first scene.</div>';
    updateSceneCount();
    return;
  }

  scenes.forEach((scene, index) => {
    const item = document.createElement("article");
    item.className = "scene-item" + (index === currentScene ? " active" : "");

    const title = document.createElement("strong");
    title.textContent = `Scene ${index + 1}`;

    const preview = document.createElement("div");
    preview.className = "scene-thumb";
    if (scene.imageData) {
      const img = document.createElement("img");
      img.src = scene.imageData;
      img.alt = `Scene ${index + 1}`;
      img.style.maxWidth = "100%";
      img.style.maxHeight = "130px";
      preview.appendChild(img);
    } else {
      preview.textContent = "🌟 Add a picture";
    }

    const text = document.createElement("textarea");
    text.rows = 3;
    text.value = scene.text;
    text.setAttribute("aria-label", `Scene ${index + 1} caption`);
    text.addEventListener("change", () => {
      scene.text = text.value.trim();
      drawScene(0);
    });

    const upload = document.createElement("input");
    upload.type = "file";
    upload.accept = "image/*";
    upload.setAttribute("aria-label", `Upload image for scene ${index + 1}`);
    upload.addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        showToast("Please choose an image.");
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          scene.image = image;
          scene.imageData = reader.result;
          renderSceneList();
          drawScene(0);
          showToast(`Picture added to scene ${index + 1}`);
        };
        image.onerror = () => showToast("That image could not be opened.");
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    const actions = document.createElement("div");
    actions.className = "scene-actions";

    const select = document.createElement("button");
    select.type = "button";
    select.textContent = "Preview";
    select.addEventListener("click", () => {
      currentScene = index;
      $("narration").value = scene.text;
      renderSceneList();
      drawScene(0);
      document.querySelector('[data-tab="video"]').click();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      scenes.splice(index, 1);
      currentScene = Math.max(0, Math.min(currentScene, scenes.length - 1));
      renderSceneList();
      drawScene(0);
    });

    actions.append(select, remove);
    item.append(title, preview, text, upload, actions);
    list.appendChild(item);
  });

  updateSceneCount();
}

$("addScene").addEventListener("click", () => {
  scenes.push({
    id: Date.now(),
    text: "A new adventure begins!",
    image: null,
    imageData: null,
    duration: Number($("duration").value) || 5,
    effect: "zoom"
  });
  currentScene = scenes.length - 1;
  renderSceneList();
  drawScene(0);
  showToast("New scene added.");
});

/* Canvas drawing and gentle motion effects */
function drawCover(image, progress, effect) {
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  const baseScale = Math.max(W / iw, H / ih);
  let zoom = 1.06;
  let offsetX = 0;
  let offsetY = 0;

  if (effect === "zoom-out") {
    zoom = 1.18 - progress * 0.12;
  } else if (effect === "pan") {
    zoom = 1.13;
    offsetX = (progress - 0.5) * 70;
    offsetY = Math.sin(progress * Math.PI) * 12;
  } else if (effect === "float") {
    zoom = 1.09;
    offsetX = Math.sin(progress * Math.PI * 2) * 18;
    offsetY = Math.cos(progress * Math.PI * 2) * 12;
  } else {
    zoom = 1.04 + progress * 0.13;
    offsetX = (0.5 - progress) * 18;
  }

  const scale = baseScale * zoom;
  const width = iw * scale;
  const height = ih * scale;
  ctx.drawImage(image, (W - width) / 2 + offsetX, (H - height) / 2 + offsetY, width, height);
}

function wrapLines(text, maxWidth) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawScene(progress = 0) {
  progress = Math.max(0, Math.min(1, Number(progress) || 0));
  ctx.clearRect(0, 0, W, H);

  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, "#d8f3ff");
  gradient.addColorStop(1, "#f8e8ff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  const scene = scenes[currentScene];

  if (scene && scene.image) {
    drawCover(scene.image, progress, scene.effect);
  } else {
    ctx.fillStyle = "#8bcf9b";
    ctx.beginPath();
    ctx.arc(170, 650, 280, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1100, 680, 360, Math.PI, 0);
    ctx.fill();
    ctx.font = "150px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🌳", 260, 430);
    ctx.fillText("🐿️", 880, 470);
    ctx.font = "72px sans-serif";
    ctx.fillText("✨", 1060, 190);
    ctx.fillText("🌼", 560, 590);
  }

  if (scene) {
    const boxHeight = 150;
    ctx.fillStyle = "rgba(22, 24, 48, 0.66)";
    ctx.fillRect(0, H - boxHeight, W, boxHeight);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 34px Arial, sans-serif";
    const lines = wrapLines(scene.text, W - 120).slice(0, 3);
    const lineHeight = 43;
    const startY = H - boxHeight / 2 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, i) => ctx.fillText(line, W / 2, startY + i * lineHeight));
    ctx.textBaseline = "alphabetic";
  } else {
    ctx.fillStyle = "#563d9b";
    ctx.textAlign = "center";
    ctx.font = "bold 56px Arial, sans-serif";
    ctx.fillText("Your WonderKids story", W / 2, H / 2);
    ctx.font = "30px Arial, sans-serif";
    ctx.fillText("Create a story and turn it into scenes", W / 2, H / 2 + 55);
  }
}

/* Preview animation */
function stopPreview() {
  isPlaying = false;
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = null;
}

function animatePreview(now) {
  if (!isPlaying || !scenes.length) return;
  if (!animatePreview.startedAt) animatePreview.startedAt = now;

  const elapsed = now - animatePreview.startedAt;
  const duration = (Number(scenes[currentScene].duration) || Number($("duration").value) || 5) * 1000;
  const progress = Math.min(1, elapsed / duration);
  drawScene(progress);

  if (progress >= 1) {
    currentScene += 1;
    if (currentScene >= scenes.length) {
      stopPreview();
      currentScene = 0;
      animatePreview.startedAt = 0;
      drawScene(0);
      renderSceneList();
      setStatus("Preview finished.");
      return;
    }
    animatePreview.startedAt = now;
    renderSceneList();
  }
  animationFrame = requestAnimationFrame(animatePreview);
}

$("previewVideo").addEventListener("click", () => {
  if (!scenes.length) {
    showToast("Create scenes first.");
    return;
  }
  stopPreview();
  currentScene = 0;
  animatePreview.startedAt = 0;
  isPlaying = true;
  renderSceneList();
  setStatus("Playing animated scene preview…");
  animationFrame = requestAnimationFrame(animatePreview);
});

/* Voice narration */
function loadVoices() {
  if (!("speechSynthesis" in window)) return;
  voices = speechSynthesis.getVoices();
  const select = $("voiceSelect");
  const previous = select.value;
  select.innerHTML = '<option value="">Default device voice</option>';

  voices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${voice.name}${voice.lang ? ` (${voice.lang})` : ""}`;
    select.appendChild(option);
  });

  if (previous) select.value = previous;
}

if ("speechSynthesis" in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

$("speak").addEventListener("click", () => {
  if (!("speechSynthesis" in window)) {
    showToast("Voice playback is not supported in this browser.");
    return;
  }

  const text = $("narration").value.trim() || $("storyText").value.trim();
  if (!text) {
    showToast("Add narration text first.");
    return;
  }

  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voiceIndex = $("voiceSelect").value;
  if (voiceIndex !== "" && voices[Number(voiceIndex)]) {
    utterance.voice = voices[Number(voiceIndex)];
  }
  utterance.rate = Number($("rate").value) || 0.9;
  utterance.pitch = Number($("pitch").value) || 1.1;
  speechSynthesis.speak(utterance);
});

$("stopVoice").addEventListener("click", () => {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
});

/* WebM video export */
function getSupportedMimeType() {
  if (!window.MediaRecorder) return "";
  const types = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

$("exportVideo").addEventListener("click", () => {
  if (!scenes.length) {
    showToast("Create scenes before exporting.");
    return;
  }
  if (!canvas.captureStream || !window.MediaRecorder) {
    showToast("Video export is not supported here. Try Chrome.");
    return;
  }

  stopPreview();
  recordedChunks = [];
  currentScene = 0;
  renderSceneList();
  drawScene(0);

  const stream = canvas.captureStream(30);
  const mimeType = getSupportedMimeType();
  let recorder;

  try {
    recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    showToast("This browser cannot start video export.");
    return;
  }

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size) recordedChunks.push(event.data);
  };

  recorder.onerror = () => {
    setStatus("Export failed. Please try Chrome.");
    stream.getTracks().forEach((track) => track.stop());
  };

  recorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: mimeType || "video/webm" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (projectTitle || "wonderkids-story").replace(/[^\w-]+/g, "-") + ".webm";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    stream.getTracks().forEach((track) => track.stop());
    setStatus("Video exported. Check your Downloads folder.");
    showToast("Your video is ready!");
    currentScene = 0;
    drawScene(0);
    renderSceneList();
  };

  recorder.start();
  setStatus("Recording animated scenes…");

  const durations = scenes.map((scene) =>
    (Number(scene.duration) || Number($("duration").value) || 5) * 1000
  );
  const totalDuration = durations.reduce((sum, value) => sum + value, 0);
  const startedAt = performance.now();

  function exportFrame(now) {
    const elapsed = now - startedAt;
    let remaining = elapsed;
    let index = 0;

    while (index < durations.length - 1 && remaining >= durations[index]) {
      remaining -= durations[index];
      index++;
    }

    currentScene = index;
    drawScene(Math.min(1, remaining / durations[index]));

    if (elapsed >= totalDuration) {
      drawScene(1);
      setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, 120);
      return;
    }

    requestAnimationFrame(exportFrame);
  }

  requestAnimationFrame(exportFrame);
});

/* Project save, open, import and export */
function projectData() {
  return {
    title: $("title").value,
    idea: $("idea").value,
    story: $("storyText").value,
    scenes: scenes.map((scene) => ({
      text: scene.text,
      imageData: scene.imageData || null,
      duration: scene.duration,
      effect: scene.effect
    }))
  };
}

function loadProject(data) {
  $("title").value = data.title || "My WonderKids Story";
  $("idea").value = data.idea || "";
  $("storyText").value = data.story || "";
  projectTitle = $("title").value;

  scenes = (data.scenes || []).map((scene, index) => {
    const item = {
      id: Date.now() + index,
      text: scene.text || "",
      image: null,
      imageData: scene.imageData || null,
      duration: Number(scene.duration) || 5,
      effect: scene.effect || "zoom"
    };

    if (item.imageData) {
      const img = new Image();
      img.onload = () => {
        item.image = img;
        drawScene(0);
        renderSceneList();
      };
      img.src = item.imageData;
    }
    return item;
  });

  currentScene = 0;
  $("narration").value = scenes[0] ? scenes[0].text : $("storyText").value;
  renderSceneList();
  drawScene(0);
}

function savedProjects() {
  try {
    return JSON.parse(localStorage.getItem("wonderkidsProjects") || "[]");
  } catch (error) {
    return [];
  }
}

function renderProjects() {
  const list = $("projectList");
  list.innerHTML = "";

  savedProjects().forEach((project, index) => {
    const row = document.createElement("div");
    row.className = "project-item";

    const name = document.createElement("strong");
    name.textContent = project.title || "Untitled project";

    const open = document.createElement("button");
    open.textContent = "Open";
    open.addEventListener("click", () => {
      loadProject(project);
      document.querySelector('[data-tab="story"]').click();
      showToast("Project opened.");
    });

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      const items = savedProjects();
      items.splice(index, 1);
      localStorage.setItem("wonderkidsProjects", JSON.stringify(items));
      renderProjects();
    });

    row.append(name, open, remove);
    list.appendChild(row);
  });
}

$("saveProject").addEventListener("click", () => {
  const items = savedProjects();
  items.unshift(projectData());

  try {
    localStorage.setItem("wonderkidsProjects", JSON.stringify(items.slice(0, 20)));
    renderProjects();
    showToast("Project saved on this device.");
  } catch (error) {
    showToast("Storage is full. Try removing large scene images.");
  }
});

$("newProject").addEventListener("click", () => {
  stopPreview();
  scenes = [];
  currentScene = 0;
  $("title").value = "My WonderKids Story";
  $("idea").value = "";
  $("storyText").value = "";
  $("narration").value = "";
  projectTitle = "My WonderKids Story";
  renderSceneList();
  drawScene(0);
  document.querySelector('[data-tab="story"]').click();
  showToast("New project started.");
});

$("exportProject").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(projectData(), null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "wonderkids-project.json";
  link.click();
  URL.revokeObjectURL(url);
});

$("importProject").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      loadProject(JSON.parse(reader.result));
      showToast("Project imported.");
    } catch (error) {
      showToast("That project file is not valid.");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
});

/* Initial setup */
renderSceneList();
drawScene(0);
renderProjects();
setStatus("Create scenes and add pictures to make an animated  video.");