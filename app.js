
const selectButton = document.getElementById("select-folder");
const nextButton = document.getElementById("next-video");
const videoCount = document.getElementById("video-count");

let videos = [];
let shuffledVideos = [];
let currentIndex = -1;
let currentVideoElement = null;
let currentObjectURL = null;

const fileInput = document.createElement("input");
fileInput.type = "file";
fileInput.accept = "video/*";
fileInput.multiple = true;
fileInput.style.display = "none";

document.body.appendChild(fileInput);

// Vytvoření přehrávače
function createPlayer() {
  const placeholder = document.querySelector(".video-placeholder");

  const video = document.createElement("video");

  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";

  video.style.width = "100%";
  video.style.height = "100%";
  video.style.objectFit = "contain";
  video.style.background = "#000";
  video.style.borderRadius = "15px";

  placeholder.replaceWith(video);

  return video;
}

function shufflePlaylist() {
  shuffledVideos = [...videos];

  for (let i = shuffledVideos.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffledVideos[i], shuffledVideos[j]] =
      [shuffledVideos[j], shuffledVideos[i]];
  }

  currentIndex = -1;
}

function selectVideos() {
  fileInput.click();
}

function loadVideos() {
  videos = Array.from(fileInput.files);

  if (videos.length === 0) return;

  shufflePlaylist();

  if (!currentVideoElement) {
    currentVideoElement = createPlayer();
    currentVideoElement.addEventListener("ended", nextVideo);
  }

  videoCount.textContent = `Načteno ${videos.length} videí`;

  nextVideo();
}

function getVideoKey(video) {
  return `shuffle-position-${video.name}-${video.size}-${video.lastModified}`;
}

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

  const video = shuffledVideos[currentIndex];

  if (currentObjectURL) {
    URL.revokeObjectURL(currentObjectURL);
  }

  currentObjectURL = URL.createObjectURL(video);

  currentVideoElement.src = currentObjectURL;
  currentVideoElement.load();

  videoCount.textContent =
    `${currentIndex + 1} / ${shuffledVideos.length} · ${video.name}`;

  currentVideoElement.onloadedmetadata = () => {
    const savedPosition = Number(
      localStorage.getItem(getVideoKey(video))
    );

    if (
      savedPosition > 0 &&
      savedPosition < currentVideoElement.duration - 2
    ) {
      currentVideoElement.currentTime = savedPosition;
    }

    currentVideoElement.play().catch(error => {
      console.log("Přehrávání čeká na uživatele:", error);
    });
  };

  currentVideoElement.ontimeupdate = () => {
    if (currentVideoElement.currentTime > 0) {
      localStorage.setItem(
        getVideoKey(video),
        currentVideoElement.currentTime
      );
    }
  };

  console.log("Přehrávám:", video.name);
}

selectButton.addEventListener("click", selectVideos);
nextButton.addEventListener("click", nextVideo);
fileInput.addEventListener("change", loadVideos);
