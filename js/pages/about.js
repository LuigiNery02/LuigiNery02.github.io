import { loadAbout } from "../systems/data-loader.js";
import { renderRichContent } from "../systems/rich-text.js";
import { createStepNavigation } from "../components/step-navigation.js";
import "../components/navigation.js";
import "../systems/particles.js";
import "../systems/image-fallback.js";

function createContact(contact) {
    const item = document.createElement("li");

    const link = document.createElement("a");
    link.classList.add("about-contact");
    link.href = contact.href;

    if (/^https?:/.test(contact.href)) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    }

    const icon = document.createElement("i");
    icon.className = `about-contact-icon ${contact.icon ?? "fa-solid fa-link"}`;
    icon.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.classList.add("about-contact-text");

    const label = document.createElement("span");
    label.classList.add("about-contact-label", "secondary-texts");
    label.textContent = contact.label;

    const value = document.createElement("span");
    value.classList.add("about-contact-value", "secondary-texts");
    contact.value.split("@").forEach((part, index) => {
        if (index > 0) {
            value.append(document.createElement("wbr"), "@");
        }
        value.append(part);
    });

    text.append(label, value);
    link.append(icon, text);
    item.appendChild(link);

    if (contact.href.startsWith("mailto:")) {
        enableCopyOnClick(link, value, contact.href.slice("mailto:".length));
    }

    return item;
}

const COPY_FEEDBACK_DURATION = 2000;

function enableCopyOnClick(link, valueElement, address) {
    const originalText = valueElement.textContent;
    let resetTimeout;

    link.addEventListener("click", () => {
        navigator.clipboard?.writeText(address).then(() => {
            valueElement.textContent = "Email copied to clipboard";
            clearTimeout(resetTimeout);
            resetTimeout = setTimeout(() => {
                valueElement.textContent = originalText;
            }, COPY_FEEDBACK_DURATION);
        }).catch(() => {});
    });
}

function createResume(resume) {
    const card = document.createElement("div");
    card.classList.add("about-resume", "secondary-texts");

    const icon = document.createElement("i");
    icon.className = "fa-solid fa-file-lines";
    icon.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.classList.add("about-resume-label");
    label.textContent = resume.label ?? "Resume";

    const options = document.createElement("div");
    options.classList.add("about-resume-options");

    resume.files.forEach(file => {
        const link = document.createElement("a");
        link.classList.add("about-resume-option");
        link.href = file.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.setAttribute("aria-label", `${label.textContent} (${file.label}, PDF)`);
        link.textContent = file.label;

        if (file.language) {
            link.hreflang = file.language;
        }

        options.appendChild(link);
    });

    card.append(icon, label, options);

    return card;
}

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

const measureContext = document.createElement("canvas").getContext("2d");

function alignResumeWithTitle() {
    const section = document.querySelector(".about-page .title-section");
    const title = section.querySelector(".title-texts");
    const slot = section.querySelector(".about-resume-slot");

    if (getComputedStyle(section).flexDirection !== "row") {
        slot.style.marginTop = "";
        return;
    }

    const style = getComputedStyle(title);
    measureContext.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

    const metrics = measureContext.measureText(title.textContent);
    const fontHeight = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
    const lineHeight = style.lineHeight === "normal" ? fontHeight : parseFloat(style.lineHeight);
    const capTop = (lineHeight - fontHeight) / 2 + metrics.fontBoundingBoxAscent - metrics.actualBoundingBoxAscent;

    slot.style.marginTop = `${parseFloat(style.marginTop) + capTop}px`;
}

function renderLinkGroups(about) {
    const container = document.querySelector(".about-links");
    const groups = [...(about.linkGroups ?? [])].sort(byOrder);
    const links = about.links ?? [];

    groups.forEach(group => {
        const items = links.filter(link => link.group === group.id).sort(byOrder);

        if (items.length === 0) {
            return;
        }

        const section = document.createElement("section");
        section.classList.add("about-link-group");

        const title = document.createElement("h2");
        title.classList.add("about-section-title", "secondary-texts");
        title.textContent = group.title;

        const list = document.createElement("ul");
        list.classList.add("about-contacts");
        items.forEach(link => list.appendChild(createContact(link)));

        section.append(title, list);
        container.appendChild(section);
    });
}

function renderSlideshow(slides) {
    const slide = document.querySelector(".about-slide");
    const photo = slide.querySelector(".about-slide-photo img");
    const counter = slide.querySelector(".about-slide-counter");
    const title = slide.querySelector(".about-slide-title");
    const content = slide.querySelector(".about-slide-content");
    const textColumn = slide.querySelector(".about-slide-text");

    const pad = number => String(number).padStart(2, "0");

    const navigation = createStepNavigation(showSlide, {
        previousLabel: "Previous",
        nextLabel: "Next"
    });

    function showSlide(index) {
        const data = slides[index];

        photo.src = data.photo;
        photo.alt = data.title ?? "";

        counter.textContent = `${pad(index + 1)} / ${pad(slides.length)}`;
        counter.hidden = slides.length < 2;

        title.textContent = data.title ?? "";
        title.hidden = !data.title;

        content.replaceChildren(renderRichContent(data.content ?? []));
        textColumn.scrollTop = 0;

        slide.classList.remove("about-slide-enter");
        void slide.offsetWidth;
        slide.classList.add("about-slide-enter");

        navigation.setIndex(index);
    }

    slides.forEach(data => {
        const preload = new Image();
        preload.src = data.photo;
    });

    navigation.setSteps(slides.map((data, index) => data.title ?? `Slide ${index + 1}`));
    document.querySelector(".about-slide-navigation").appendChild(navigation.element);

    document.addEventListener("keydown", event => {
        if (!document.querySelector("dialog[open]")) {
            navigation.handleKey(event);
        }
    });

    showSlide(0);
}

async function initializeAboutPage() {
    const about = await loadAbout();

    const slides = about.slides ?? [];

    if (slides.length > 0) {
        renderSlideshow(slides);
    } else {
        document.querySelector(".about-slideshow").hidden = true;
    }

    renderLinkGroups(about);

    if ((about.resume?.files?.length ?? 0) > 0) {
        document.querySelector(".about-resume-slot").appendChild(createResume(about.resume));
        document.fonts.ready.then(alignResumeWithTitle);
        window.addEventListener("resize", alignResumeWithTitle);
    }

    document.querySelector(".about-layout").hidden = false;
}

initializeAboutPage();
