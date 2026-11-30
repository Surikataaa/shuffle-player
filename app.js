
const selectButton = document.getElementById("select-folder");
const nextButton = document.getElementById("next-video");
const videoCount = document.getElementById("video-count");
const videoList = document.getElementById("video-list");
const libraryCount = document.getElementById("library-count");
const videoTitle = document.querySelector(".video-info h2");

let videos = [];
let shuffledVideos = [];
let currentIndex = -1;
let currentVideo = null;
let currentObjectURL = null;

let silentMode = localStorage.getItem("shuffle-silent") === "true";

const fileInput = document.createElement("input");
fileInput.type = "file";
fileInput.accept = "video/*";
fileInput.multiple = true;
fileInput.style.display = "none";

document.body.appendChild(fileInput);

// Spotify režim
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

// Přehrávač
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

function getVideoKey(file) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

// Náhodné pořadí
function shuffle(items) {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function selectVideos() {
  fileInput.click();
}

// Přidávání videí
function loadVideos() {
  const selectedFiles = Array.from(fileInput.files);

  const newFiles = selectedFiles.filter(file =>
    file.type.startsWith("video/") &&
    !videos.some(existing =>
      getVideoKey(existing) === getVideoKey(file)
    )
  );

  videos.push(...newFiles);
  fileInput.value = "";

  if (videos.length === 0) return;

  if (!currentVideo) {
    currentVideo = createPlayer();
    shuffledVideos = shuffle(videos);
    currentIndex = -1;
    nextVideo();
  } else if (newFiles.length > 0) {
    const newOrder = shuffle(newFiles);
    shuffledVideos.splice(currentIndex + 1, 0, ...newOrder);
  }

  renderLibrary();
}

// Knihovna bez názvů souborů
function renderLibrary() {
  videoList.innerHTML = "";
  libraryCount.textContent = `${videos.length} videí`;

  if (videos.length === 0) {
    videoList.textContent = "Zatím nemáš přidaná žádná videa.";
    return;
  }

  videos.forEach((file, index) => {
    const item = document.createElement("div");
    item.className = "video-item";

    const icon = document.createElement("div");
    icon.textContent = "🎬";

    const info = document.createElement("div");
    info.className = "video-item-info";

    const name = document.createElement("div");
    name.className = "video-item-name";
    name.textContent = `Video ${index + 1}`;

    const status = document.createElement("div");
    status.className = "video-item-status";

    const isPlaying =
      currentIndex >= 0 &&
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
  const playingFile = shuffledVideos[currentIndex];

  const wasPlaying =
    playingFile && getVideoKey(playingFile) === key;

  const removedIndex = shuffledVideos.findIndex(
    item => getVideoKey(item) === key
  );

  videos = videos.filter(
    item => getVideoKey(item) !== key
  );

  shuffledVideos = shuffledVideos.filter(
    item => getVideoKey(item) !== key
  );

  localStorage.removeItem(`shuffle-position-${key}`);

  if (wasPlaying) {
    if (videos.length > 0) {
      shuffledVideos = shuffle(videos);
      currentIndex = -1;
      nextVideo();
    } else {
      currentVideo.pause();
      currentVideo.removeAttribute("src");
      currentVideo.load();

      currentIndex = -1;
      videoCount.textContent = "Žádné video";
      videoTitle.textContent = "Žádné video";
    }
  } else if (removedIndex >= 0 && removedIndex < currentIndex) {
    currentIndex--;
  }

  renderLibrary();
}

// Další video
function nextVideo() {
  if (videos.length === 0) {
    videoCount.textContent = "Nejdříve vyber videa";
    return;
  }

  currentIndex++;

  if (currentIndex >= shuffledVideos.length) {
    shuffledVideos = shuffle(videos);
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

  videoTitle.textContent = "Právě se přehrává";
  videoCount.textContent =
    `Video ${videos.indexOf(file) + 1} · ${currentIndex + 1} z ${shuffledVideos.length}`;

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

selectButton.addEventListener("click", selectVideos);
nextButton.addEventListener("click", nextVideo);
fileInput.addEventListener("change", loadVideos);

renderLibrary();
