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

    const fullscreen = createElement("button", "game-embed-button secondary-texts");
    fullscreen.type = "button";
    fullscreen.disabled = true;
    fullscreen.append(createIcon("fa-solid fa-expand"), document.createTextNode("Fullscreen"));

    bar.append(hint, fullscreen);
    embed.append(stage, bar);

    let frame;

    cover.addEventListener("click", () => {
        frame = createElement("iframe", "game-embed-frame");
        frame.src = game.src;
        frame.title = game.title;
        frame.allow = "fullscreen; autoplay; gamepad";
        frame.allowFullscreen = true;
        frame.addEventListener("load", () => frame.focus());

        stage.appendChild(frame);
        cover.remove();
        fullscreen.disabled = false;
    });

    fullscreen.addEventListener("click", () => {
        if (frame?.requestFullscreen) {
            frame.requestFullscreen();
            frame.focus();
        }
    });

    return embed;
}
