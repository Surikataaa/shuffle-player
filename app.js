const videoCount = document.getElementById("video-count");
const videoTitle = document.querySelector(".video-info h2");
const videoList = document.getElementById("video-list");
const libraryCount = document.getElementById("library-count");

const spotifyButton = document.getElementById("spotify-button");
const shuffleButton = document.getElementById("shuffle-button");
const manageButton = document.getElementById("manage-button");

const manageMenu = document.getElementById("manage-menu");
const addFilesButton = document.getElementById("add-files");
const addStreamButton = document.getElementById("add-stream");
const removeCurrentButton = document.getElementById("remove-current");

const fileInput = document.getElementById("file-input");

const urlModal = document.getElementById("url-modal");
const urlForm = document.getElementById("url-form");
const streamUrlInput = document.getElementById("stream-url");
const cancelUrlButton = document.getElementById("cancel-url");

const zipInput = document.getElementById("zip-input");
const addZipButton = document.getElementById("add-zip");

let videos = [];
let cycleOrder = [];
let playedIds = new Set();

let currentId = null;
let currentVideo = null;
let currentObjectURL = null;

let silentMode = localStorage.getItem("shuffle-silent") === "true";
let shuffleMode = localStorage.getItem("shuffle-mode") !== "false";

// Pomocné funkce

function createId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2);
}

function shuffle(items) {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function getFileKey(file) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function getPositionKey(entry) {
  return `shuffle-position-${entry.key}`;
}

function getCurrentEntry() {
  return videos.find(item => item.id === currentId) || null;
}

// Vytvoření přehrávače

function createPlayer() {
  const placeholder = document.querySelector(".video-placeholder");
  const video = document.createElement("video");

  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.muted = silentMode;

  video.addEventListener("ended", nextVideo);

  placeholder.replaceWith(video);

  return video;
}

// Spotify režim

function updateSpotifyButton() {
  spotifyButton.textContent = silentMode
    ? "🔇 Spotify: ZAP"
    : "🔊 Spotify: VYP";

  spotifyButton.classList.toggle("active", silentMode);
}

spotifyButton.addEventListener("click", () => {
  silentMode = !silentMode;

  localStorage.setItem("shuffle-silent", silentMode);

  if (currentVideo) {
    currentVideo.muted = silentMode;
  }

  updateSpotifyButton();
});

// Shuffle režim

function updateShuffleButton() {
  shuffleButton.textContent = shuffleMode
    ? "🔀 Shuffle: ZAP"
    : "➡️ Shuffle: VYP";

  shuffleButton.classList.toggle("active", shuffleMode);
}

shuffleButton.addEventListener("click", () => {
  shuffleMode = !shuffleMode;

  localStorage.setItem("shuffle-mode", shuffleMode);

  const alreadyPlayed = cycleOrder.filter(id =>
    playedIds.has(id)
  );

  const remaining = cycleOrder.filter(id =>
    !playedIds.has(id)
  );

  cycleOrder = [
    ...alreadyPlayed,
    ...(shuffleMode ? shuffle(remaining) : remaining)
  ];

  updateShuffleButton();
});

// Nabídka přidat / odebrat

manageButton.addEventListener("click", () => {
  manageMenu.classList.toggle("hidden");
});

function closeMenu() {
  manageMenu.classList.add("hidden");
}

addFilesButton.addEventListener("click", () => {
  closeMenu();
  fileInput.click();
});

addStreamButton.addEventListener("click", () => {
  closeMenu();
  urlModal.classList.remove("hidden");
  streamUrlInput.focus();
});

removeCurrentButton.addEventListener("click", () => {
  closeMenu();
  removeCurrentVideo();
});

document.addEventListener("click", event => {
  if (
    !manageButton.contains(event.target) &&
    !manageMenu.contains(event.target)
  ) {
    closeMenu();
  }
});

// Přidání místních videí

function addFiles() {
  const selectedFiles = Array.from(fileInput.files);

  const newEntries = selectedFiles
    .filter(file => file.type.startsWith("video/"))
    .filter(file => !videos.some(entry =>
      entry.type === "file" &&
      entry.key === getFileKey(file)
    ))
    .map(file => ({
      id: createId(),
      type: "file",
      file,
      key: getFileKey(file)
    }));

  addEntries(newEntries);

  fileInput.value = "";
}

fileInput.addEventListener("change", addFiles);

// Přidání streamu přes URL

urlForm.addEventListener("submit", event => {
  event.preventDefault();

  const url = streamUrlInput.value.trim();

  let parsedUrl;

  try {
    parsedUrl = new URL(url);
  } catch {
    alert("Zadej platnou adresu videa.");
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    alert("Odkaz musí začínat na http:// nebo https://");
    return;
  }

  const key = `stream-${url}`;

  if (videos.some(entry => entry.key === key)) {
    alert("Tento stream už v knihovně máš.");
    return;
  }

  const entry = {
    id: createId(),
    type: "stream",
    url,
    key
  };

  addEntries([entry]);

  streamUrlInput.value = "";
  urlModal.classList.add("hidden");
});

cancelUrlButton.addEventListener("click", () => {
  urlModal.classList.add("hidden");
  streamUrlInput.value = "";
});

urlModal.addEventListener("click", event => {
  if (event.target === urlModal) {
    urlModal.classList.add("hidden");
  }
});

// Společné přidávání do knihovny

function addEntries(entries) {
  if (entries.length === 0) return;

  const wasEmpty = videos.length === 0;

  videos.push(...entries);

  const newIds = entries.map(entry => entry.id);

  if (shuffleMode) {
    const playedOrder = cycleOrder.filter(id =>
      playedIds.has(id)
    );

    const remaining = cycleOrder.filter(id =>
      !playedIds.has(id)
    );

    cycleOrder = [
      ...playedOrder,
      ...shuffle([...remaining, ...newIds])
    ];
  } else {
    cycleOrder.push(...newIds);
  }

  if (wasEmpty) {
    nextVideo();
  }

  renderLibrary();
}
// Načítání ZIP archivů

addZipButton.addEventListener("click", () => {
  alert("ZIP tlačítko funguje!");
  closeMenu();
  zipInput.click();
});

zipInput.addEventListener("change", async () => {
  const file = zipInput.files[0];

  if (!file) return;

  videoCount.textContent = "Prohledávám ZIP archiv...";

  try {
    const zip = await import(
      "https://cdn.jsdelivr.net/npm/@zip.js/zip.js@2.7.57/+esm"
    );

    const reader = new zip.ZipReader(
      new zip.BlobReader(file)
    );

    const entries = await reader.getEntries();

    const videoExtensions = [
      ".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"
    ];

    const foundVideos = entries.filter(entry => {
      if (entry.directory) return false;

      const name = entry.filename.toLowerCase();

      return videoExtensions.some(extension =>
        name.endsWith(extension)
      );
    });

    const totalBytes = foundVideos.reduce(
      (total, entry) => total + entry.uncompressedSize,
      0
    );

    const totalGB = (totalBytes / 1024 ** 3).toFixed(2);

    await reader.close();

    alert(
      `ZIP archiv načten!\n\n` +
      `Nalezená videa: ${foundVideos.length}\n` +
      `Celková velikost videí: ${totalGB} GB\n\n` +
      `Přehrávání doplníme v další etapě.`
    );

    videoCount.textContent =
      `ZIP: ${foundVideos.length} nalezených videí`;

  } catch (error) {
    console.error(error);

    alert(
      "ZIP se nepodařilo načíst. " +
      "Zkontroluj archiv a zkus to znovu."
    );

    videoCount.textContent = "Načtení ZIPu se nezdařilo.";
  }

  zipInput.value = "";
});

// Spuštění videa

function playEntry(entry) {
  if (!currentVideo) {
    currentVideo = createPlayer();
  }

  currentVideo.pause();

  if (currentObjectURL) {
    URL.revokeObjectURL(currentObjectURL);
    currentObjectURL = null;
  }

  currentId = entry.id;
  playedIds.add(entry.id);

  currentVideo.muted = silentMode;

  if (entry.type === "file") {
    currentObjectURL = URL.createObjectURL(entry.file);
    currentVideo.src = currentObjectURL;
  } else {
    currentVideo.src = entry.url;
  }

  currentVideo.load();

  videoTitle.textContent = "Právě se přehrává";

  const index = videos.findIndex(item => item.id === entry.id);

  videoCount.textContent =
    `Video ${index + 1} · ${playedIds.size} z ${videos.length}`;

  currentVideo.onloadedmetadata = () => {
    if (currentId !== entry.id) return;

    const savedPosition = Number(
      localStorage.getItem(getPositionKey(entry))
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
    if (
      currentId === entry.id &&
      currentVideo.currentTime > 0
    ) {
      localStorage.setItem(
        getPositionKey(entry),
        currentVideo.currentTime
      );
    }
  };

  currentVideo.onerror = () => {
    if (currentId === entry.id) {
      videoCount.textContent =
        "Video se nepodařilo načíst. Zkontroluj odkaz nebo formát.";
    }
  };

  renderLibrary();
}

// Další video

function nextVideo() {
  if (videos.length === 0) {
    videoCount.textContent = "Nejdříve přidej videa";
    videoTitle.textContent = "Žádné video";
    return;
  }

  let nextId = cycleOrder.find(id =>
    !playedIds.has(id) &&
    videos.some(entry => entry.id === id)
  );

  // Konec cyklu: začíná nové kolo

  if (!nextId) {
    playedIds.clear();

    const validIds = videos.map(entry => entry.id);

    cycleOrder = shuffleMode
      ? shuffle(validIds)
      : validIds;

    nextId = cycleOrder[0];
  }

  const entry = videos.find(item => item.id === nextId);

  if (entry) {
    playEntry(entry);
  }
}

// Odebrání aktuálního videa

function removeCurrentVideo() {
  if (!currentId) {
    alert("Právě se nepřehrává žádné video.");
    return;
  }

  const entry = getCurrentEntry();

  if (!entry) return;

  localStorage.removeItem(getPositionKey(entry));

  videos = videos.filter(item => item.id !== currentId);

  cycleOrder = cycleOrder.filter(id => id !== currentId);
  playedIds.delete(currentId);

  if (currentVideo) {
    currentVideo.pause();
    currentVideo.removeAttribute("src");
    currentVideo.load();
  }

  if (currentObjectURL) {
    URL.revokeObjectURL(currentObjectURL);
    currentObjectURL = null;
  }

  currentId = null;

  if (videos.length > 0) {
    nextVideo();
  } else {
    videoTitle.textContent = "Žádné video";
    videoCount.textContent = "Zatím nebyla načtena videa";
    renderLibrary();
  }
}

// Knihovna

function renderLibrary() {
  videoList.innerHTML = "";

  libraryCount.textContent = `${videos.length} položek`;

  if (videos.length === 0) {
    videoList.innerHTML =
      '<p class="empty-library">Zatím nemáš přidaná žádná videa.</p>';

    return;
  }

  videos.forEach((entry, index) => {
    const item = document.createElement("div");
    item.className = "video-item";

    const icon = document.createElement("div");
    icon.className = "video-item-icon";
    icon.textContent = entry.type === "stream" ? "🌐" : "🎬";

    const info = document.createElement("div");
    info.className = "video-item-info";

    const name = document.createElement("div");
    name.className = "video-item-name";
    name.textContent = `Video ${index + 1}`;

    const status = document.createElement("div");
    status.className = "video-item-status";

    status.textContent = entry.id === currentId
      ? "▶ Právě se přehrává"
      : entry.type === "stream"
        ? "Stream"
        : "V knihovně";

    info.appendChild(name);
    info.appendChild(status);

    item.appendChild(icon);
    item.appendChild(info);

    videoList.appendChild(item);
  });
}

// Inicializace

updateSpotifyButton();
updateShuffleButton();
renderLibrary();
