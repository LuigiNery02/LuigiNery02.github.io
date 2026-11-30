const players = new Set();

function formatTime(seconds) {
    if (!Number.isFinite(seconds)) {
        return "0:00";
    }

    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function getFileName(src) {
    const name = decodeURIComponent(src.split("/").pop() ?? "");
    return name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
}

export function createAudioPlayer(item, className = "audio-player") {
    const figure = document.createElement("figure");
    figure.className = className;

    const audio = document.createElement("audio");
    audio.src = item.src;
    audio.preload = "metadata";

    const playButton = document.createElement("button");
    playButton.type = "button";
    playButton.className = "audio-player-play";
    playButton.setAttribute("aria-label", "Play");

    const playIcon = document.createElement("i");
    playIcon.className = "fa-solid fa-play";
    playIcon.setAttribute("aria-hidden", "true");
    playButton.appendChild(playIcon);

    const body = document.createElement("div");
    body.className = "audio-player-body";

    const title = document.createElement("figcaption");
    title.className = "audio-player-title secondary-texts";
    title.textContent = item.caption ?? getFileName(item.src);

    const timeline = document.createElement("div");
    timeline.className = "audio-player-timeline";

    const seek = document.createElement("input");
    seek.type = "range";
    seek.className = "audio-player-seek";
    seek.min = "0";
    seek.max = "1000";
    seek.step = "1";
    seek.value = "0";
    seek.setAttribute("aria-label", `Seek ${title.textContent}`);

    const time = document.createElement("span");
    time.className = "audio-player-time secondary-texts";
    time.textContent = "0:00 / 0:00";

    timeline.append(seek, time);
    body.append(title, timeline);
    figure.append(audio, playButton, body);

    function updateProgress() {
        const ratio = audio.duration ? audio.currentTime / audio.duration : 0;
        seek.value = String(Math.round(ratio * 1000));
        seek.style.setProperty("--progress", `${ratio * 100}%`);
        time.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
    }

    function updateState() {
        const playing = !audio.paused;
        playIcon.className = `fa-solid ${playing ? "fa-pause" : "fa-play"}`;
        playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
        figure.classList.toggle("audio-player-playing", playing);
    }

    playButton.addEventListener("click", () => {
        if (audio.paused) {
            players.forEach(other => {
                if (!other.isConnected) {
                    players.delete(other);
                } else if (other !== audio) {
                    other.pause();
                }
            });
            audio.play();
        } else {
            audio.pause();
        }
    });

    seek.addEventListener("input", () => {
        if (audio.duration) {
            audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
        }
    });

    audio.addEventListener("loadedmetadata", updateProgress);
    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("play", updateState);
    audio.addEventListener("pause", updateState);
    audio.addEventListener("ended", () => {
        audio.currentTime = 0;
        updateState();
    });

    players.add(audio);

    return figure;
}
