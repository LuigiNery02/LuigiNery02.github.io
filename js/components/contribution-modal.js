import { renderRichContent } from "../systems/rich-text.js";
import { createAreaTag } from "./area-tag.js";
import { createStepNavigation } from "./step-navigation.js";
import { createEmbed, EMBED_TYPES } from "../systems/embeds.js";

export function getContributionTabs(contribution) {
    return (contribution.tabs ?? [])
        .filter(tab => (tab.content?.length ?? 0) > 0 || (tab.media?.length ?? 0) > 0)
        .map((tab, index) => ({ ...tab, label: tab.title || `Part ${index + 1}` }));
}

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

function createIconButton(className, label, icon) {
    const button = createElement("button", className);
    button.type = "button";
    button.setAttribute("aria-label", label);

    const iconElement = createElement("i", `fa-solid ${icon}`);
    iconElement.setAttribute("aria-hidden", "true");
    button.appendChild(iconElement);

    return button;
}

const EXPANDABLE_TYPES = ["image", "video"];

function createVideo(item, { controls } = {}) {
    const video = createElement("video");
    video.src = item.src;
    video.playsInline = true;

    if (item.autoplay) {
        video.muted = true;
        video.loop = true;
        video.autoplay = true;
        video.preload = "auto";
    } else {
        video.preload = "metadata";
    }

    video.controls = controls ?? !item.autoplay;

    if (item.poster) {
        video.poster = item.poster;
    }

    return video;
}

function createImage(item) {
    const image = createElement("img");
    image.src = item.src;
    image.alt = item.caption ?? "";
    return image;
}

function createLightbox() {
    let items = [];
    let currentIndex = 0;

    const lightbox = createElement("dialog", "gallery-lightbox contribution-lightbox");
    lightbox.setAttribute("aria-label", "Expanded media");

    const closeButton = createIconButton("gallery-close", "Close", "fa-xmark");
    const stage = createElement("div", "contribution-lightbox-stage");
    const caption = createElement("p", "gallery-caption secondary-texts");
    const previousButton = createIconButton("gallery-nav gallery-previous", "Previous media", "fa-chevron-left");
    const nextButton = createIconButton("gallery-nav gallery-next", "Next media", "fa-chevron-right");

    lightbox.append(closeButton, stage, caption, previousButton, nextButton);

    function show(index) {
        currentIndex = (index + items.length) % items.length;
        const item = items[currentIndex];

        const media = item.type === "video"
            ? createVideo(item, { controls: true })
            : createImage(item);

        media.className = "gallery-lightbox-image";

        if (item.type === "video") {
            media.autoplay = true;
        }

        stage.replaceChildren(media);
        caption.textContent = item.caption ?? "";
        caption.hidden = !item.caption;
    }

    function open(mediaItems, index) {
        items = mediaItems;

        const hasMultiple = items.length > 1;
        previousButton.hidden = !hasMultiple;
        nextButton.hidden = !hasMultiple;

        show(index);
        lightbox.showModal();
    }

    function close() {
        if (lightbox.open) {
            lightbox.close();
        }
    }

    closeButton.addEventListener("click", close);
    previousButton.addEventListener("click", () => show(currentIndex - 1));
    nextButton.addEventListener("click", () => show(currentIndex + 1));

    lightbox.addEventListener("click", event => {
        event.stopPropagation();

        if (event.target === lightbox) {
            close();
        }
    });

    lightbox.addEventListener("keydown", event => {
        event.stopPropagation();

        if (items.length < 2) {
            return;
        }

        if (event.key === "ArrowLeft") {
            event.preventDefault();
            show(currentIndex - 1);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            show(currentIndex + 1);
        }
    });

    lightbox.addEventListener("close", () => {
        stage.replaceChildren();
    });

    return { element: lightbox, open, close };
}

function createMedia(item, onExpand) {
    const figure = createElement("figure", "contribution-media-item");

    if (EXPANDABLE_TYPES.includes(item.type)) {
        const frame = createElement("div", "contribution-media-frame");
        const media = item.type === "video" ? createVideo(item) : createImage(item);

        if (item.type === "image") {
            media.loading = "lazy";
        }

        if (item.type === "image" || item.autoplay) {
            media.classList.add("contribution-media-expandable");
            media.addEventListener("click", onExpand);
        }

        const expandButton = createIconButton("contribution-media-expand", "Expand media", "fa-expand");
        expandButton.addEventListener("click", onExpand);

        frame.append(media, expandButton);
        figure.appendChild(frame);
    } else if (EMBED_TYPES.includes(item.type)) {
        const embed = createEmbed(item);

        if (embed) {
            figure.appendChild(embed);
        }
    } else if (item.type === "audio") {
        figure.classList.add("contribution-media-audio");

        const audio = createElement("audio");
        audio.src = item.src;
        audio.controls = true;
        audio.preload = "metadata";
        figure.appendChild(audio);
    }

    if (item.caption) {
        figure.appendChild(createElement("figcaption", "secondary-texts", item.caption));
    }

    return figure;
}

export function createContributionModal(areas) {
    let tabs = [];

    const dialog = createElement("dialog", "contribution-modal");
    const panel = createElement("div", "contribution-modal-panel");

    const header = createElement("div", "contribution-modal-header");
    const headerText = createElement("div", "contribution-modal-heading");
    const tags = createElement("div", "contribution-modal-tags");
    const title = createElement("h2", "contribution-modal-title title-texts");
    const closeButton = createIconButton("contribution-modal-close", "Close", "fa-xmark");

    headerText.append(tags, title);
    header.append(headerText, closeButton);

    const body = createElement("div", "contribution-modal-body");
    const textColumn = createElement("div", "contribution-modal-text secondary-texts");
    const tabTitle = createElement("h3", "contribution-modal-tab-title code-texts");
    const textContent = createElement("div", "contribution-modal-content");
    textColumn.append(tabTitle, textContent);

    const mediaColumn = createElement("div", "contribution-modal-media");
    body.append(textColumn, mediaColumn);

    const navigation = createStepNavigation(showTab, {
        previousLabel: "Previous tab",
        nextLabel: "Next tab"
    });

    const footer = createElement("div", "contribution-modal-footer");
    footer.appendChild(navigation.element);

    const lightbox = createLightbox();

    panel.append(header, body, footer);
    dialog.append(panel, lightbox.element);

    function showTab(index) {
        const tab = tabs[index];

        tabTitle.textContent = `// ${tab.label}`;
        textContent.replaceChildren(renderRichContent(tab.content ?? []));
        textColumn.scrollTop = 0;
        body.scrollTop = 0;

        const media = tab.media ?? [];
        const expandable = media.filter(item => EXPANDABLE_TYPES.includes(item.type));

        mediaColumn.replaceChildren(...media.map(item =>
            createMedia(item, () => lightbox.open(expandable, expandable.indexOf(item)))
        ));
        mediaColumn.hidden = media.length === 0;
        body.classList.toggle("contribution-modal-body-text-only", media.length === 0);

        navigation.setIndex(index);
    }

    function open(contribution) {
        tabs = getContributionTabs(contribution);

        if (tabs.length === 0) {
            return;
        }

        title.textContent = contribution.title;

        tags.replaceChildren();
        const primaryArea = areas.find(area => area.id === contribution.primaryArea);

        if (primaryArea) {
            tags.appendChild(createAreaTag(primaryArea, "primary"));
        }

        (contribution.relatedAreas ?? []).forEach(id => {
            const area = areas.find(item => item.id === id);

            if (area) {
                tags.appendChild(createAreaTag(area, "related"));
            }
        });

        navigation.setSteps(tabs.map(tab => tab.label));
        footer.hidden = tabs.length < 2;

        showTab(0);
        dialog.showModal();
    }

    closeButton.addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", event => {
        if (event.target === dialog) {
            dialog.close();
        }
    });

    dialog.addEventListener("keydown", navigation.handleKey);

    dialog.addEventListener("close", () => {
        lightbox.close();
        mediaColumn.replaceChildren();
    });

    return { element: dialog, open };
}
