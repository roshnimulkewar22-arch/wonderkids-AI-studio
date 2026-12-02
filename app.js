const $ = id => document.getElementById(id);

let scenes = [];
let projectTitle = "Ruby and the Magical Acorn";
let deferredPrompt = null;
let animTimer = null;

function toast(message) {
  const t = $("toast");
  t.textContent = message;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2400);
}

// Navigation
function tab(name) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === name);
  });

  document.querySelectorAll(".tab").forEach(button => {
    button.classList.toggle("active", button.dataset.tab === name);
  });

  if (name === "video") drawFrame(0);
  if (name === "projects") renderProjects();
}

document.querySelectorAll(".tab").forEach(button => {
  button.onclick = () => tab(button.dataset.tab);
});

// Story suggestions
document.querySelectorAll("[data-idea]").forEach(button => {
  button.onclick = () => {
    $("idea").value = button.dataset.idea;
  };
});

// Create a children's story
function makeStory() {
  const idea = $("idea").value.trim() ||
    "A little squirrel discovers a magical acorn and learns about friendship.";

  const title = $("title").value.trim() || "A Little Adventure";

  const sentences = [
    `Once upon a time, in a bright green forest, there lived a curious little friend. ${idea}`,
    `At first, the little friend did not know what to do. A kind friend came along and said, "We can try together!"`,
    `They explored, asked questions, and helped one another. When something felt difficult, they took a deep breath and tried again.`,
    `At last, they discovered that kindness, courage, and teamwork made every adventure brighter.`,
    `From that day on, they shared their smiles and helped their friends whenever they could. And they all lived happily ever after!`
  ];

  $("storyText").value = title + "\n\n" + sentences.join(" ");
  $("narration").value = sentences.join(" ");

  projectTitle = title;
  toast("Your story is ready!");
}

$("generateStory").onclick = makeStory;

// Split story into scenes
function getSentences(text) {
  return (text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [])
    .map(s => s.trim())
    .filter(Boolean);
}

function splitScenes() {
  const text = $("storyText").value
    .replace(/^.*?\n\n/s, "");

  const list = getSentences(text);

  if (!list.length) {
    toast("Write or create a story first.");
    return;
  }

  const count = Math.min(8, Math.max(3, Math.ceil(list.length / 1.2)));

  const groups = Array.from({ length: count }, () => []);

  list.forEach((sentence, index) => {
    const position = Math.min(
      count - 1,
      Math.floor(index * count / list.length)
    );
    groups[position].push(sentence);
  });

  scenes = groups.map(group => ({
    text: group.join(" "),
    prompt: "Children's storybook illustration: " + group.join(" "),
    image: ""
  }));

  renderScenes();
  $("narration").value = list.join(" ");
  tab("scenes");

  toast("Storyboard created!");
}

$("makeScenes").onclick = splitScenes;

// Display storyboard
function renderScenes() {
  const root = $("sceneList");
  root.innerHTML = "";

  $("sceneCount").textContent = scenes.length + " scenes";

  if (!scenes.length) {
    root.innerHTML = '<div class="empty">Your storyboard is waiting for its first scene.</div>';
    return;
  }

  scenes.forEach((scene, index) => {
    const card = document.createElement("article");
    card.className = "sceneCard";

    card.innerHTML = `
      <div class="sceneHead">
        <span>Scene ${index + 1}</span>
        <span>${index + 1} / ${scenes.length}</span>
      </div>

      <label>Scene narration
        <textarea data-text="${index}"></textarea>
      </label>

      <label>Illustration prompt
        <textarea data-prompt="${index}" rows="2"></textarea>
      </label>

      <div class="sceneImage" id="img${index}">
        ${scene.image ? `<img src="${scene.image}">` : "🖼️ Add a scene picture"}
      </div>

      <div class="sceneTools">
        <button class="secondary" data-upload="${index}">＋ Add picture</button>
        <button class="secondary" data-up="${index}">↑ Move</button>
        <button class="secondary" data-down="${index}">↓ Move</button>
        <button class="secondary" data-remove="${index}">Remove</button>
        <input hidden type="file" accept="image/*" id="file${index}">
      </div>
    `;

    root.appendChild(card);

    card.querySelector("[data-text]").value = scene.text;
    card.querySelector("[data-prompt]").value = scene.prompt;

    card.querySelector("[data-text]").oninput = e => {
      scenes[index].text = e.target.value;
    };

    card.querySelector("[data-prompt]").oninput = e => {
      scenes[index].prompt = e.target.value;
    };

    card.querySelector("[data-upload]").onclick = () => {
      $("file" + index).click();
    };

    $("file" + index).onchange = e => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();

      reader.onload = () => {
        scenes[index].image = reader.result;
        renderScenes();
      };

      reader.readAsDataURL(file);
    };

    card.querySelector("[data-up]").onclick = () => moveScene(index, -1);
    card.querySelector("[data-down]").onclick = () => moveScene(index, 1);

    card.querySelector("[data-remove]").onclick = () => {
      scenes.splice(index, 1);
      renderScenes();
    };
  });
}

// Move scenes
function moveScene(index, direction) {
  const next = index + direction;

  if (next < 0 || next >= scenes.length) return;

  [scenes[index], scenes[next]] =
    [scenes[next], scenes[index]];

  renderScenes();
}

// Add a scene
$("addScene").onclick = () => {
  scenes.push({
    text: "A new adventure begins...",
    prompt: "Colorful friendly children's storybook illustration",
    image: ""
  });

  renderScenes();
};

// Voice generation using device speech
function loadVoices() {
  if (!("speechSynthesis" in window)) return;

  const voices = speechSynthesis.getVoices();

  $("voiceSelect").innerHTML =
    '<option value="">Default device voice</option>';

  voices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = voice.name + " (" + voice.lang + ")";
    $("voiceSelect").appendChild(option);
  });
}

if ("speechSynthesis" in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

$("speak").onclick = () => {
  const text = $("narration").value.trim() ||
    $("storyText").value.trim();

  if (!text) {
    toast("Create or type a narration first.");
    return;
  }

  if (!("speechSynthesis" in window)) {
    toast("Speech is not supported on this device.");
    return;
  }

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  const selected = $("voiceSelect").value;

  if (selected !== "") {
    utterance.voice = voices[Number(selected)];
  }

  utterance.rate = Number($("rate").value);
  utterance.pitch = Number($("pitch").value);

  speechSynthesis.speak(utterance);
};

$("stopVoice").onclick = () => {
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }
};

// Video preview
const canvas = $("videoCanvas");
const ctx = canvas.getContext("2d");

function drawCaption(scene) {
  ctx.fillStyle = "rgba(35,27,56,.72)";
  ctx.fillRect(0, 530, 1280, 190);

  ctx.fillStyle = "white";
  ctx.font = "bold 35px system-ui";
  ctx.textAlign = "center";

  wrapText(scene.text, 640, 590, 1120, 48);
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  const lines = [];

  words.forEach(word => {
    const test = line + word + " ";

    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word + " ";
    } else {
      line = test;
    }
  });

  lines.push(line);

  lines.slice(0, 2).forEach((line, index) => {
    ctx.fillText(line.trim(), x, y + index * lineHeight);
  });
}

function drawFrame(index) {
  ctx.fillStyle = "#f3efff";
  ctx.fillRect(0, 0, 1280, 720);

  const scene = scenes[index];

  if (!scene) {
    ctx.fillStyle = "#6b55b5";
    ctx.font = "bold 58px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("WonderKids AI Studio", 640, 330);
    ctx.font = "30px system-ui";
    ctx.fillText("Create a story to preview your video", 640, 390);
    return;
  }

  if (scene.image) {
    const image = new Image();

    image.onload = () => {
      ctx.drawImage(image, 0, 0, 1280, 720);
      drawCaption(scene);
    };

    image.src = scene.image;
  } else {
    ctx.fillStyle = "#d9cdfa";
    ctx.fillRect(0, 0, 1280, 720);

    ctx.font = "100px system-ui";
    ctx.textAlign = "center";

    ctx.fillText(["🌳", "🐿️", "🐰", "🐦", "🌱"][index % 5], 640, 280);

    drawCaption(scene);
  }
}

$("previewVideo").onclick = () => {
  if (!scenes.length) {
    toast("Create scenes first.");
    return;
  }

  clearInterval(animTimer);

  let index = 0;
  drawFrame(index);

  animTimer = setInterval(() => {
    index = (index + 1) % scenes.length;
    drawFrame(index);
  }, Number($("duration").value) * 1000);
};

// Optional locally synthesized background tone
function musicTone() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;

  if (!AudioContext) return null;

  const audio = new AudioContext();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = 392;
  gain.gain.value = 0.025;

  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();

  return () => {
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      audio.currentTime + 0.3
    );

    setTimeout(() => {
      oscillator.stop();
      audio.close();
    }, 350);
  };
}

// Export slideshow as WebM
$("exportVideo").onclick = () => {
  if (!scenes.length) {
    toast("Create scenes first.");
    return;
  }

  if (!canvas.captureStream || !window.MediaRecorder) {
    toast("Video export is not supported. Try Chrome.");
    return;
  }

  clearInterval(animTimer);

  const stream = canvas.captureStream(24);
  let recorder;

  try {
    recorder = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp9"
    });
  } catch (error) {
    try {
      recorder = new MediaRecorder(stream);
    } catch (error2) {
      toast("Could not start video recording.");
      return;
    }
  }

  const chunks = [];

  recorder.ondataavailable = event => {
    if (event.data.size) chunks.push(event.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, {
      type: recorder.mimeType || "video/webm"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "wonderkids-video.webm";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 2000);

    $("exportStatus").textContent = "Your video is ready!";
    toast("Video exported!");

    stream.getTracks().forEach(track => track.stop());
  };

  recorder.start();

  let stopTune = null;

  if ($("music").checked) {
    stopTune = musicTone();
  }

  let index = 0;
  const duration = Number($("duration").value) * 1000;

  drawFrame(index);
  index++;

  const timer = setInterval(() => {
    if (index >= scenes.length) {
      clearInterval(timer);

      if (stopTune) stopTune();

      recorder.stop();
      return;
    }

    drawFrame(index);
    index++;
  }, duration);

  $("exportStatus").textContent =
    "Recording your slideshow... Keep this page open.";
};

// Project saving
function snapshot() {
  return {
    title: $("title").value,
    idea: $("idea").value,
    age: $("age").value,
    story: $("storyText").value,
    narration: $("narration").value,
    scenes: scenes,
    updated: new Date().toISOString()
  };
}

function applyProject(project) {
  $("title").value = project.title || "My story";
  $("idea").value = project.idea || "";
  $("age").value = project.age || "5–7 years";
  $("storyText").value = project.story || "";
  $("narration").value = project.narration || "";

  scenes = project.scenes || [];
  projectTitle = project.title || "My story";

  renderScenes();
  toast("Project opened!");
}

function getProjects() {
  try {
    return JSON.parse(localStorage.getItem("wk_projects") || "[]");
  } catch (error) {
    return [];
  }
}

function renderProjects() {
  const projects = getProjects();
  const root = $("projectList");

  root.innerHTML = projects.length
    ? ""
    : '<div class="empty">No saved projects yet.</div>';

  projects.forEach((project, index) => {
    const item = document.createElement("div");
    item.className = "projectItem";

    const name = document.createElement("b");
    name.textContent = project.title || "Untitled";

    const open = document.createElement("button");
    open.className = "secondary";
    open.textContent = "Open";
    open.onclick = () => applyProject(project);

    const remove = document.createElement("button");
    remove.className = "secondary";
    remove.textContent = "Delete";

    remove.onclick = () => {
      const list = getProjects();
      list.splice(index, 1);
      localStorage.setItem("wk_projects", JSON.stringify(list));
      renderProjects();
    };

    const actions = document.createElement("span");
    actions.append(open, remove);

    item.append(name, actions);
    root.append(item);
  });
}

$("saveProject").onclick = () => {
  const projects = getProjects();
  const current = snapshot();

  const index = projects.findIndex(
    project => project.title === current.title
  );

  if (index >= 0) {
    projects[index] = current;
  } else {
    projects.unshift(current);
  }

  try {
    localStorage.setItem("wk_projects", JSON.stringify(projects));
    toast("Project saved on this device.");
    renderProjects();
  } catch (error) {
    toast("Storage full. Try using smaller pictures.");
  }
};

$("newProject").onclick = () => {
  if (!confirm("Start a new project? Save your current work first.")) {
    return;
  }

  $("title").value = "My new story";
  $("idea").value = "";
  $("storyText").value = "";
  $("narration").value = "";

  scenes = [];
  projectTitle = "My new story";

  renderScenes();
  tab("story");
};

// Export project backup
$("exportProject").onclick = () => {
  const blob = new Blob(
    [JSON.stringify(snapshot(), null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "wonderkids-project.json";
  link.click();

  URL.revokeObjectURL(url);
};

// Import project backup
$("importProject").onchange = event => {
  const file = event.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      applyProject(JSON.parse(reader.result));
    } catch (error) {
      toast("Could not open this project file.");
    }
  };

  reader.readAsText(file);
};

// Installable app support
if ("serviceWorker" in navigator &&
    location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredPrompt = event;
  $("installBtn").hidden = false;
});

$("installBtn").onclick = async () => {
  if (!deferredPrompt) {
    toast("Use Chrome menu → Add to Home screen.");
    return;
  }

  deferredPrompt.prompt();
  await deferredPrompt.userChoice;

  deferredPrompt = null;
  $("installBtn").hidden = true;
};

// Initial screen
renderScenes();
drawFrame(0);
