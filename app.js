
const selectButton = document.getElementById("select-folder");
const nextButton = document.getElementById("next-video");
const videoCount = document.getElementById("video-count");
const videoList = document.getElementById("video-list");
const libraryCount = document.getElementById("library-count");

let videos = [];
let shuffledVideos = [];
let currentIndex = -1;
let currentVideo = null;
let currentObjectURL = null;

let silentMode = localStorage.getItem("shuffle-silent") === "true";

// Výběr videosouborů
const fileInput = document.createElement("input");
fileInput.type = "file";
fileInput.accept = "video/*";
fileInput.multiple = true;
fileInput.style.display = "none";

document.body.appendChild(fileInput);

// Tlačítko Spotify režimu
const muteButton = document.createElement("button");
muteButton.className = "next-button";
muteButton.style.marginTop = "10px";
document.querySelector(".controls").appendChild(muteButton);

function updateMuteButton() {
  muteButton.textContent = silentMode
    ? "🔇 Spotify režim: ZAPNUTO"
    : "🔊 Spotify režim: VYPNUTO";
}

updateMuteButton();

muteButton.addEventListener("click", () => {
  silentMode = !silentMode;
  localStorage.setItem("shuffle-silent", silentMode);

  if (currentVideo) {
    currentVideo.muted = silentMode;
  }

  updateMuteButton();
});

// Vytvoření video přehrávače
function createPlayer() {
  const placeholder = document.querySelector(".video-placeholder");
  const video = document.createElement("video");

  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.muted = silentMode;

  video.style.width = "100%";
  video.style.height = "100%";
  video.style.objectFit = "contain";
  video.style.background = "#000";
  video.style.borderRadius = "15px";

  placeholder.replaceWith(video);

  video.addEventListener("ended", nextVideo);

  return video;
}

// Jednoznačné určení souboru
function getVideoKey(file) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

// Náhodné promíchání seznamu
function shufflePlaylist() {
  shuffledVideos = [...videos];

  for (let i = shuffledVideos.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffledVideos[i], shuffledVideos[j]] =
      [shuffledVideos[j], shuffledVideos[i]];
  }

  currentIndex = -1;
}

// Výběr dalších videí
function selectVideos() {
  fileInput.click();
}

// Přidání videí do knihovny
function loadVideos() {
  const selectedFiles = Array.from(fileInput.files);

  let added = 0;

  selectedFiles.forEach(file => {
    if (!file.type.startsWith("video/")) return;

    const alreadyExists = videos.some(
      existing => getVideoKey(existing) === getVideoKey(file)
    );

    if (!alreadyExists) {
      videos.push(file);
      added++;
    }
  });

  fileInput.value = "";

  if (videos.length === 0) return;

  // Zachování právě přehrávaného videa
  const oldCurrentVideo = currentVideo
    ? shuffledVideos[currentIndex]
    : null;

  if (oldCurrentVideo) {
    shuffledVideos = [
      oldCurrentVideo,
      ...videos.filter(file =>
        getVideoKey(file) !== getVideoKey(oldCurrentVideo)
      )
    ];

    currentIndex = 0;
  } else {
    shufflePlaylist();
  }

  if (!currentVideo) {
    currentVideo = createPlayer();
    nextVideo();
  }

  renderLibrary();

  videoCount.textContent =
    `Načteno ${videos.length} videí`;

  if (added === 0) {
    console.log("Žádná nová videa nebyla přidána.");
  }
}

// Zobrazení knihovny
function renderLibrary() {
  videoList.innerHTML = "";
  libraryCount.textContent = `${videos.length} videí`;

  if (videos.length === 0) {
    videoList.textContent =
      "Zatím nemáš přidaná žádná videa.";
    videoList.className = "video-list";
    return;
  }

  videos.forEach(file => {
    const item = document.createElement("div");
    item.className = "video-item";

    const icon = document.createElement("div");
    icon.textContent = "🎬";

    const info = document.createElement("div");
    info.className = "video-item-info";

    const name = document.createElement("div");
    name.className = "video-item-name";
    name.textContent = file.name;

    const status = document.createElement("div");
    status.className = "video-item-status";

    const isPlaying =
      currentVideo &&
      shuffledVideos[currentIndex] &&
      getVideoKey(shuffledVideos[currentIndex]) === getVideoKey(file);

    status.textContent = isPlaying
      ? "▶ Právě se přehrává"
      : "V knihovně";

    const removeButton = document.createElement("button");
    removeButton.className = "remove-video";
    removeButton.textContent = "Odebrat";

    removeButton.addEventListener("click", () => {
      removeVideo(file);
    });

    info.appendChild(name);
    info.appendChild(status);

    item.appendChild(icon);
    item.appendChild(info);
    item.appendChild(removeButton);

    videoList.appendChild(item);
  });
}

// Odebrání videa
function removeVideo(file) {
  const key = getVideoKey(file);

  const wasPlaying =
    currentVideo &&
    shuffledVideos[currentIndex] &&
    getVideoKey(shuffledVideos[currentIndex]) === key;

  videos = videos.filter(
    item => getVideoKey(item) !== key
  );

  shuffledVideos = shuffledVideos.filter(
    item => getVideoKey(item) !== key
  );

  localStorage.removeItem(`shuffle-position-${key}`);

  if (wasPlaying) {
    if (videos.length > 0) {
      shufflePlaylist();
      nextVideo();
    } else {
      currentVideo.pause();
      currentVideo.removeAttribute("src");
      currentVideo.load();

      currentIndex = -1;
      videoCount.textContent = "Žádné video";
    }
  } else if (currentVideo) {
    currentIndex = shuffledVideos.findIndex(
      item => getVideoKey(item) ===
        getVideoKey(shuffledVideos[currentIndex])
    );
  }

  if (videos.length === 0) {
    videoCount.textContent = "Zatím nebyla načtena videa";
  }

  renderLibrary();
}

// Přehrání dalšího videa
function nextVideo() {
  if (videos.length === 0) {
    videoCount.textContent = "Nejdříve vyber videa";
    return;
  }

  currentIndex++;

  if (currentIndex >= shuffledVideos.length) {
    shufflePlaylist();
    currentIndex = 0;
  }

  const file = shuffledVideos[currentIndex];

  if (currentObjectURL) {
    URL.revokeObjectURL(currentObjectURL);
  }

  currentObjectURL = URL.createObjectURL(file);

  currentVideo.muted = silentMode;
  currentVideo.src = currentObjectURL;
  currentVideo.load();

  videoCount.textContent =
    `${currentIndex + 1} / ${shuffledVideos.length} · ${file.name}`;

  currentVideo.onloadedmetadata = () => {
    const savedPosition = Number(
      localStorage.getItem(
        `shuffle-position-${getVideoKey(file)}`
      )
    );

    if (
      savedPosition > 0 &&
      savedPosition < currentVideo.duration - 2
    ) {
      currentVideo.currentTime = savedPosition;
    }

    currentVideo.play().catch(error => {
      console.log("Přehrávání čeká na uživatele:", error);
    });
  };

  currentVideo.ontimeupdate = () => {
    if (currentVideo.currentTime > 0) {
      localStorage.setItem(
        `shuffle-position-${getVideoKey(file)}`,
        currentVideo.currentTime
      );
    }
  };

  renderLibrary();
}

// Ovládání
selectButton.addEventListener("click", selectVideos);
nextButton.addEventListener("click", nextVideo);
fileInput.addEventListener("change", loadVideos);
