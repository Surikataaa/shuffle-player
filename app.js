
const selectButton = document.getElementById("select-folder");
const nextButton = document.getElementById("next-video");
const videoCount = document.getElementById("video-count");

let videos = [];
let shuffledVideos = [];
let currentIndex = -1;

const fileInput = document.createElement("input");
fileInput.type = "file";
fileInput.accept = "video/*";
fileInput.multiple = true;
fileInput.style.display = "none";

document.body.appendChild(fileInput);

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

  videoCount.textContent =
    `Načteno ${videos.length} videí`;

  nextVideo();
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

  videoCount.textContent =
    `${currentIndex + 1} / ${shuffledVideos.length} · ${video.name}`;

  console.log("Vybrané video:", video.name);
}

selectButton.addEventListener("click", selectVideos);
nextButton.addEventListener("click", nextVideo);
fileInput.addEventListener("change", loadVideos);
