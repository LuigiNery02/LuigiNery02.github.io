function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function createIcon(className) {
    const icon = createElement("i", className);
    icon.setAttribute("aria-hidden", "true");
    return icon;
}

export function createGameEmbed(game) {
    const embed = createElement("div", "game-embed");
    const stage = createElement("div", "game-embed-stage");
    stage.style.setProperty("--game-aspect-ratio", game.aspectRatio ?? "16 / 9");

    const cover = createElement("button", "game-embed-cover");
    cover.type = "button";
    cover.setAttribute("aria-label", `Play ${game.title}`);

    if (game.cover) {
        const image = createElement("img", "game-embed-cover-image");
        image.src = game.cover;
        image.alt = "";
        cover.appendChild(image);
    }

    const play = createElement("span", "game-embed-play");
    play.appendChild(createIcon("fa-solid fa-play"));

    const label = createElement("span", "game-embed-label secondary-texts", "Click to play");
    cover.append(play, label);
    stage.appendChild(cover);

    const bar = createElement("div", "game-embed-bar");
    const hint = createElement("span", "game-embed-hint secondary-texts", "Runs best on desktop");

    const fullscreenButton = createElement("button", "game-embed-fullscreen");
    fullscreenButton.type = "button";
    fullscreenButton.setAttribute("aria-label", "Enter fullscreen");
    fullscreenButton.title = "Enter fullscreen";

    const fullscreenIcon = createIcon("fa-solid fa-expand");
    fullscreenButton.appendChild(fullscreenIcon);

    bar.append(hint, fullscreenButton);
    embed.append(stage, bar);

    fullscreenButton.addEventListener("click", async () => {
        try {
            if (!document.fullscreenElement) {
                await embed.requestFullscreen();

                try {
                    await screen.orientation.lock("landscape");
                } catch (error) {
                    console.info("Landscape orientation lock is not supported.", error);
                }
            } else {
                await document.exitFullscreen();
            }
        } catch (error) {
            console.error("Could not enter fullscreen mode.", error);
        }
    });

    document.addEventListener("fullscreenchange", () => {
        const isFullscreen = document.fullscreenElement === embed;

        fullscreenButton.setAttribute(
            "aria-label",
            isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
        );

        fullscreenButton.title = isFullscreen ? "Exit fullscreen" : "Enter fullscreen";

        fullscreenIcon.className = isFullscreen
            ? "fa-solid fa-compress"
            : "fa-solid fa-expand";

        if (!isFullscreen) {
            try {
                screen.orientation.unlock();
            } catch (error) {
                // Orientation unlock is not supported on every browser.
            }
        }
    });

    cover.addEventListener("click", () => {
        const frame = createElement("iframe", "game-embed-frame");
        frame.src = game.src;
        frame.title = game.title;
        frame.allow = "fullscreen; autoplay; gamepad";
        frame.allowFullscreen = true;
        frame.addEventListener("load", () => frame.focus());

        stage.appendChild(frame);
        cover.remove();
    });

    return embed;
}
