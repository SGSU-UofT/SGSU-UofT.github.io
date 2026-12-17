(() => {
  "use strict";

  const root = document.getElementById("doss-fc");
  const table = root.querySelector(".roster");
  const headers = Array.from(table.tHead.rows[0].cells);
  const body = table.tBodies[0];
  const status = root.querySelector('[role="status"]');

  // Start each sort in roster order so ties stay consistent across columns.
  const rows = Array.from(body.rows);
  headers.forEach((header, index) => {
    header.querySelector("button").addEventListener("click", () => {
      const current = header.getAttribute("aria-sort");
      const ascending = current ? current === "descending" : index === 0;
      const direction = ascending ? "ascending" : "descending";
      const sorted = rows.slice().sort((a, b) => {
        const left = a.cells[index].textContent.trim();
        const right = b.cells[index].textContent.trim();
        const difference = index === 0
          ? left.localeCompare(right, "en")
          : Number(left) - Number(right);
        return ascending ? difference : -difference;
      });

      headers.forEach(column => column.removeAttribute("aria-sort"));
      header.setAttribute("aria-sort", direction);
      body.append(...sorted);
      status.textContent = `Sorted by ${header.textContent.trim()}, ${direction}.`;
    });
  });

  const seasonButtons = root.querySelectorAll(".kit-picker button");
  function selectSeason(selected) {
    seasonButtons.forEach(button => {
      const active = button === selected;
      button.setAttribute("aria-pressed", String(active));
      document.getElementById(button.getAttribute("aria-controls")).hidden = !active;
    });
  }
  seasonButtons.forEach(button => {
    button.addEventListener("click", () => selectSeason(button));
  });

  const zoomSign = root.querySelector(".zoomSign");
  zoomSign.addEventListener("click", () => {
    const zoomed = zoomSign.closest(".supporters").classList.toggle("closeup");
    zoomSign.setAttribute("aria-pressed", String(zoomed));
    zoomSign.querySelector("span").textContent = zoomed ? "Show all fans" : "Zoom in on sign";
  });

  const dialog = document.getElementById("viewer");
  const title = dialog.querySelector("#viewer-title");
  const stage = dialog.querySelector(".stage");
  const message = dialog.querySelector(".message");
  const download = message.querySelector("a");

  function show(label, media) {
    title.textContent = label;
    stage.replaceChildren(media);
    dialog.showModal();
  }

  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right ||
        event.clientY < top || event.clientY > bottom) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    const video = stage.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    stage.replaceChildren();
    stage.classList.remove("large");
    message.hidden = true;
    download.removeAttribute("href");
    download.removeAttribute("download");
  });

  function showPhoto(source, label) {
    const photo = source.cloneNode();
    photo.style.setProperty("--size", `${Math.max(source.naturalWidth, 800)}px`);
    photo.tabIndex = 0;
    photo.setAttribute("role", "button");
    photo.setAttribute("aria-label", `Zoom image. ${source.alt}`);
    photo.setAttribute("aria-pressed", "false");

    function toggleZoom() {
      const zoomed = stage.classList.toggle("large");
      photo.setAttribute("aria-pressed", String(zoomed));
      if (zoomed) {
        stage.scrollTo(
          (stage.scrollWidth - stage.clientWidth) * 0.5,
          (stage.scrollHeight - stage.clientHeight) * 0.55
        );
      }
    }

    photo.addEventListener("click", toggleZoom);
    photo.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) toggleZoom();
    });
    show(label, photo);
  }

  root.querySelectorAll(".photo").forEach(button => {
    button.addEventListener("click", () => showPhoto(button.querySelector("img"), button.dataset.photoTitle));
  });
  root.querySelector(".showcard").addEventListener("click", () => {
    showPhoto(root.querySelector(".roster-source img"), "Team roster");
  });

  const aspectRatios = { huddle: 4 / 5, highlights: 9 / 16, quarterfinal: 404 / 720 };
  root.querySelectorAll(".clip").forEach(button => {
    const name = button.dataset.movie;
    const heading = button.querySelector(".cname").textContent.trim();
    const duration = button.querySelector(".time").textContent.trim();
    button.setAttribute("aria-label", `Play ${heading}, ${duration}`);

    button.addEventListener("click", () => {
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.muted = name === "huddle";
      video.setAttribute("aria-label", heading);
      video.style.setProperty("--ratio", aspectRatios[name]);
      video.poster = button.querySelector("img").src;
      video.addEventListener("error", () => {
        if (!stage.contains(video)) return;
        download.href = video.src;
        download.download = `chebyshev-${name}.mp4`;
        message.hidden = false;
      });
      video.src = `chebyshev-fc/${name}.mp4`;
      show(heading, video);
      video.play().catch(() => {
        // The native controls remain available if the browser blocks playback.
      });
    });
  });
})();
