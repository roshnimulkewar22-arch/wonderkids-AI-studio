
/* ==========================================
   WONDERKIDS AI STUDIO
   Complete app.js - Part 1
   ========================================== */

const $ = id => document.getElementById(id);

const canvas = $("videoCanvas");
const ctx = canvas.getContext("2d");

let scenes = [];
let currentScene = 0;
let isPlaying = false;
let animationFrame = null;
let mediaRecorder = null;
let recordedChunks = [];
let sceneStartedAt = 0;
let lastSceneIndex = -1;
let projectTitle = "My WonderKids Story";

let camera = {
  zoom: 1,
  x: 0,
  y: 0
};

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 2500);
}

function setStatus(message) {
  if ($("exportStatus")) {
    $("exportStatus").textContent = message;
  }
}

function updateSceneCount() {
  if ($("sceneCount")) {
    $("sceneCount").textContent = scenes.length;
  }
}

function resizeCanvas() {
  const width = 960;
  const height = 540;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  if (!isPlaying) drawScene();
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

/* STORY GENERATOR */

function makeStory() {
  const idea = $("idea").value.trim();

  if (!idea) {
    showToast("Please enter a story idea!");
    return;
  }

  $("title").value = idea;

  $("storyText").value =
`Once upon a time, in a beautiful little world, there lived a friendly hero.

One sunny morning, an exciting adventure began.

During the journey, our hero met some wonderful friends.

Together, they faced a little challenge and discovered the power of teamwork.

They helped each other, laughed together, and learned something important.

From that day onward, they always remembered to be kind and helpful.

And they all lived happily ever after!`;

  showToast("Your story is ready!");
}

$("generateStory").onclick = makeStory;

/* CREATE SCENES FROM STORY */

function splitIntoScenes() {
  const story = $("storyText").value.trim();

  if (!story) {
    showToast("Write a story first!");
    return;
  }

  const paragraphs = story
    .split(/\n+/)
    .map(p => p.trim())
    .filter(Boolean);

  scenes = paragraphs.map((text, index) => ({
    id: Date.now() + index,
    text,
    image: null,
    imageData: null,
    duration: Number($("duration").value) || 5,
    effect: index % 3 === 0 ? "zoom" :
            index % 3 === 1 ? "pan" : "float"
  }));

  currentScene = 0;
  renderSceneList();
  drawScene();

  showToast("Scenes created!");
}

$("makeScenes").onclick = splitIntoScenes;

/* SCENE EDITOR */

function renderSceneList() {
  const list = $("sceneList");
  list.innerHTML = "";

  scenes.forEach((scene, index) => {
    const item = document.createElement("div");
    item.className = "scene-item";

    if (index === currentScene) {
      item.classList.add("active");
    }

    const heading = document.createElement("strong");
    heading.textContent = "Scene " + (index + 1);

    const description = document.createElement("p");
    description.textContent = scene.text;

    const upload = document.createElement("input");
    upload.type = "file";
    upload.accept = "image/*";

    upload.onchange = event => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();

      reader.onload = () => {
        const img = new Image();

        img.onload = () => {
          scene.image = img;
          scene.imageData = reader.result;
          drawScene();
          showToast("Image added!");
        };

        img.src = reader.result;
      };

      reader.readAsDataURL(file);
    };

    const select = document.createElement("button");
    select.textContent = "Select";

    select.onclick = () => {
      currentScene = index;
      $("narration").value = scene.text;
      renderSceneList();
      drawScene();
    };

    const remove = document.createElement("button");
    remove.textContent = "Delete";

    remove.onclick = () => {
      scenes.splice(index, 1);
      currentScene = Math.max(0, Math.min(currentScene, scenes.length - 1));
      renderSceneList();
      drawScene();
    };

    item.append(heading, description, upload, select, remove);
    list.appendChild(item);
  });

  updateSceneCount();
}

/* ADD NEW SCENE */

$("addScene").onclick = () => {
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
  drawScene();

  showToast("New scene added!");
};
