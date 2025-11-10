// renderer.js
const axios = require("axios");

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "anitracker_watchlist";
  const statusEl = document.getElementById("statusMsg");
  const watchlistContainer = document.getElementById("watchlist");
  const animeDataDiv = document.getElementById("animeData");

  // Status messages
  function showStatus(message, success = true, ms = 2000) {
    statusEl.textContent = message;
    statusEl.style.background = success ? "#2b8a3e" : "#b03a2e";
    statusEl.classList.add("show");
    setTimeout(() => statusEl.classList.remove("show"), ms);
  }

  // LocalStorage helpers
  function readWatchlist() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  }

  function writeWatchlist(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function generateId() {
    return Date.now() + "_" + Math.floor(Math.random() * 1000);
  }

  // Dark Theme
  const themeToggle = document.getElementById("themeToggle");
  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
  });

  // Add to Watchlist
  function addToWatchlist({ title, image = "", note = "", watched = false }) {
    if (!title.trim()) return showStatus("Title cannot be empty", false);
    const list = readWatchlist();
    if (list.some((i) => i.title.toLowerCase() == title.toLowerCase())) {
      return showStatus("Already in watchlist", false);
    }
    const newItem = {
      id: generateId(),
      title,
      image,
      note,
      watched,
      review: "",
      episodes: "",
      chapters: "",
      updatedAt: new Date().toLocaleString(),
    };
    list.push(newItem);
    writeWatchlist(list);
    showStatus("Added to watchlist ✔");
    displayWatchlist();
  }

  // Remove from Watchlist
  function removeFromWatchlist(id) {
    const list = readWatchlist();
    const item = list.find((i) => i.id === id);
    if (!item) return;
    if (!confirm(`Are you sure you want to delete "${item.title}"?`)) return;
    const updated = list.filter((i) => i.id !== id);
    writeWatchlist(updated);
    showStatus("Item removed ✔");
    displayWatchlist();
  }

  // Toggle Watched
  function toggleWatched(id) {
    const list = readWatchlist();
    const item = list.find((i) => i.id === id);
    if (!item) return;
    item.watched = !item.watched;
    item.updatedAt = new Date().toLocaleString();
    writeWatchlist(list);
    showStatus("Status updated ✔");
    displayWatchlist();
  }

  // Edit Modal
  const modal = document.getElementById("editModal");
  const editTitle = document.getElementById("editTitle");
  const editImage = document.getElementById("editImage");
  const editReview = document.getElementById("editReview");
  const editEpisodes = document.getElementById("editEpisodes");
  const editChapters = document.getElementById("editChapters");
  const saveEditBtn = document.getElementById("saveEditBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  let editingId = null;

  function openEditModal(id) {
    const list = readWatchlist();
    const item = list.find((i) => i.id === id);
    if (!item) return showStatus("Item not found", false);

    editingId = id;
    editTitle.value = item.title;
    editImage.value = item.image || "";
    editReview.value = item.review || "";
    editEpisodes.value = item.episodes || "";
    editChapters.value = item.chapters || "";

    modal.style.display = "flex";
  }

  saveEditBtn.addEventListener("click", () => {
    const list = readWatchlist();
    const item = list.find((i) => i.id === editingId);
    if (!item) return;

    const newTitle = editTitle.value.trim();
    if (!newTitle) return showStatus("Title cannot be empty", false);

    item.title = newTitle;
    item.image = editImage.value.trim();
    item.review = editReview.value.trim();
    item.episodes = editEpisodes.value.trim();
    item.chapters = editChapters.value.trim();
    item.updatedAt = new Date().toLocaleString();

    writeWatchlist(list);
    showStatus("Anime updated ✔");
    displayWatchlist();
    modal.style.display = "none";
  });

  cancelEditBtn.addEventListener("click", () => {
    modal.style.display = "none";
  });

  // Display Watchlist
  function displayWatchlist() {
    const list = readWatchlist();
    watchlistContainer.innerHTML = "";
    if (!list.length) {
      watchlistContainer.innerHTML =
        '<div class="card"><em>Your watchlist is empty.</em></div>';
      return;
    }

    list.forEach((item) => {
      const card = document.createElement("div");
      card.className = "card";
      card.dataset.id = item.id;
      card.innerHTML = `
        ${item.image ? `<img class="poster" src="${item.image}" alt="${item.title}">` : ""}
        <h3>${item.title}</h3>
        <p class="meta">Updated: ${item.updatedAt}</p>
        <span class="badge">${item.watched ? "Watched" : "Not Watched"}</span>
        ${item.episodes ? `<p><strong>Episodes:</strong> ${item.episodes}</p>` : ""}
        ${item.chapters ? `<p><strong>Chapters:</strong> ${item.chapters}</p>` : ""}
        ${item.review ? `<p><strong>Review:</strong> ${item.review}</p>` : ""}
        ${item.note ? `<p>${item.note}</p>` : ""}
        <div class="watch-actions">
          <button class="toggle">Mark as ${item.watched ? "Unwatched" : "Watched"}</button>
          <button class="edit secondary">Edit</button>
          <button class="remove danger">Remove</button>
        </div>
      `;
      watchlistContainer.appendChild(card);
    });
  }

  // Watchlist Buttons
  watchlistContainer.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const id = card.dataset.id;
    if (e.target.classList.contains("remove")) removeFromWatchlist(id);
    if (e.target.classList.contains("toggle")) toggleWatched(id);
    if (e.target.classList.contains("edit")) openEditModal(id);
  });

  // Search Anime (API)
  document.getElementById("fetchDataBtn").addEventListener("click", async () => {
    const query = document.getElementById("animeSearch").value.trim();
    if (!query) return showStatus("Enter an anime name", false);
    animeDataDiv.innerHTML = "<div class='card'><em>Loading...</em></div>";
    try {
      const res = await axios.get(
        `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=5`
      );
      const results = res.data.data;
      animeDataDiv.innerHTML = "";

      results.forEach((anime) => {
        const genres = anime.genres?.map((g) => g.name).join(", ") || "N/A";
        const producers = anime.producers?.map((p) => p.name).join(", ") || "N/A";
        const releaseDate = anime.aired?.string || "N/A";
        const malLink = anime.url || "#";
        const schedules = anime.broadcast?.string || "N/A";

        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <img class="poster" src="${anime.images.jpg.large_image_url}" alt="${anime.title}">
          <h3>${anime.title}</h3>
          <p><strong>Score:</strong> ${anime.score || "N/A"}</p>
          <p><strong>Rank:</strong> ${anime.rank || "N/A"}</p>
          <p><strong>Popularity:</strong> ${anime.popularity || "N/A"}</p>
          <p><strong>Genres:</strong> ${genres}</p>
          <p><strong>Producers:</strong> ${producers}</p>
          <p><strong>Source:</strong> ${anime.source || "N/A"}</p>
          <p><strong>Rating:</strong> ${anime.rating || "N/A"}</p>
          <p><strong>Releases:</strong> ${releaseDate}</p>
          <p><strong>Schedules:</strong> ${schedules}</p>
          <p><strong>Synopsis:</strong> ${
            anime.synopsis ? anime.synopsis.slice(0, 250) + "..." : "No synopsis available."
          }</p>
          <p><a href="${malLink}" target="_blank">🔗 View on MyAnimeList</a></p>
          <button class="addApiBtn">+ Add to Watchlist</button>
        `;

        card.querySelector(".addApiBtn").addEventListener("click", () => {
          addToWatchlist({
            title: anime.title,
            image: anime.images.jpg.large_image_url,
            note: anime.synopsis ? anime.synopsis.slice(0, 120) + "..." : "",
          });
        });

        animeDataDiv.appendChild(card);
      });
    } catch (error) {
      console.error(error);
      animeDataDiv.innerHTML = `<div class='card'><em>API Error: Could not fetch data.</em></div>`;
    }
  });

  // Manual Add
  document.getElementById("manualAddBtn").addEventListener("click", () => {
    const title = document.getElementById("manualTitle").value.trim();
    const image = document.getElementById("manualImage").value.trim();
    const note = document.getElementById("manualNote").value.trim();
    if (!title) return showStatus("Title is required", false);
    addToWatchlist({ title, image, note });
    document.getElementById("manualTitle").value = "";
    document.getElementById("manualImage").value = "";
    document.getElementById("manualNote").value = "";
  });

  // Tabs Navigation
  document.getElementById("searchTab").addEventListener("click", () => showScreen("searchScreen"));
  document.getElementById("watchlistTab").addEventListener("click", () => showScreen("watchlistScreen"));
  document.getElementById("manualAddTab").addEventListener("click", () => showScreen("manualAddScreen"));

  function showScreen(screenId) {
    const screens = document.querySelectorAll(".screen");
    screens.forEach((screen) => (screen.style.display = "none"));
    document.getElementById(screenId).style.display = "block";
  }

  // Init
  displayWatchlist();
  showScreen("searchScreen");
});
