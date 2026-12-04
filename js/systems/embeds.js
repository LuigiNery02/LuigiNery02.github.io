const YOUTUBE_ID_PATTERN = /^[\w-]{11}$/;
const SKETCHFAB_ID_PATTERN = /[0-9a-f]{32}/i;

export const EMBED_TYPES = ["youtube", "sketchfab", "soundcloud"];

export const EMBED_SERVICES = {
    youtube: "YouTube",
    sketchfab: "Sketchfab",
    soundcloud: "SoundCloud"
};

function parseUrl(url) {
    try {
        return new URL(url);
    } catch {
        return null;
    }
}

export function getYouTubeId(url) {
    if (typeof url !== "string") {
        return null;
    }

    if (YOUTUBE_ID_PATTERN.test(url)) {
        return url;
    }

    const parsed = parseUrl(url);

    if (!parsed) {
        return null;
    }

    const host = parsed.hostname.replace(/^www\.|^m\./, "");
    let id = null;

    if (host === "youtu.be") {
        id = parsed.pathname.slice(1).split("/")[0];
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
        const [, section, value] = parsed.pathname.split("/");
        id = section === "watch" ? parsed.searchParams.get("v") : value;
    }

    return YOUTUBE_ID_PATTERN.test(id ?? "") ? id : null;
}

export function getSketchfabId(url) {
    if (typeof url !== "string") {
        return null;
    }

    if (/^[0-9a-f]{32}$/i.test(url)) {
        return url;
    }

    const parsed = parseUrl(url);

    if (!parsed || parsed.hostname.replace(/^www\./, "") !== "sketchfab.com") {
        return null;
    }

    return parsed.pathname.match(SKETCHFAB_ID_PATTERN)?.[0] ?? null;
}

export function getSoundCloudUrl(url) {
    if (typeof url !== "string") {
        return null;
    }

    const parsed = parseUrl(url);

    if (!parsed || parsed.hostname.replace(/^www\.|^m\./, "") !== "soundcloud.com") {
        return null;
    }

    const path = parsed.pathname.replace(/\/+$/, "");

    return path.split("/").filter(Boolean).length >= 2 ? `https://soundcloud.com${path}` : null;
}

export function getEmbedId(item) {
    if (item.type === "youtube") {
        return getYouTubeId(item.src);
    }

    if (item.type === "sketchfab") {
        return getSketchfabId(item.src);
    }

    if (item.type === "soundcloud") {
        return getSoundCloudUrl(item.src);
    }

    return null;
}

function getEmbedConfig(item) {
    const id = getEmbedId(item);

    if (!id) {
        return null;
    }

    if (item.type === "youtube") {
        return {
            src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
            title: "YouTube video",
            allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        };
    }

    if (item.type === "soundcloud") {
        const params = new URLSearchParams({
            url: id,
            color: "#3a3a3a",
            auto_play: "false",
            hide_related: "true",
            show_comments: "false",
            show_reposts: "false",
            show_teaser: "false",
            visual: "true"
        });

        return {
            src: `https://w.soundcloud.com/player/?${params}`,
            title: "SoundCloud track",
            loadingLabel: "Loading track",
            icon: "fa-brands fa-soundcloud",
            allow: "autoplay",
            className: "embed-frame-audio"
        };
    }

    return {
        src: `https://sketchfab.com/models/${id}/embed?ui_theme=dark&dnt=1&ui_hint=2`,
        title: "Sketchfab 3D model",
        loadingLabel: "Loading 3D model",
        icon: "fa-solid fa-cube",
        allow: "autoplay; fullscreen; xr-spatial-tracking"
    };
}

function createLoader(config) {
    const loader = document.createElement("div");
    loader.className = "embed-loader secondary-texts";

    const icon = document.createElement("i");
    icon.className = `${config.icon} embed-loader-icon`;
    icon.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.textContent = config.loadingLabel;

    const bar = document.createElement("span");
    bar.className = "embed-loader-bar";

    loader.append(icon, label, bar);

    return loader;
}

export function createEmbed(item) {
    const config = getEmbedConfig(item);

    if (!config) {
        return null;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "embed-frame";

    if (config.className) {
        wrapper.classList.add(config.className);
    }

    const iframe = document.createElement("iframe");
    iframe.src = config.src;
    iframe.title = item.caption ?? config.title;
    iframe.loading = "lazy";
    iframe.allow = config.allow;
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";

    if (config.loadingLabel) {
        wrapper.classList.add("embed-frame-pending");
        wrapper.appendChild(createLoader(config));
        iframe.addEventListener("load", () => wrapper.classList.remove("embed-frame-pending"), { once: true });
    }

    wrapper.appendChild(iframe);

    return wrapper;
}
