import {
    findProjectCollection,
    loadProject,
    loadTechnologies,
    loadAreas,
    loadPlatforms,
    loadGenres,
    loadSkillDefinitions,
    loadStores
} from "../systems/data-loader.js";
import { isSafeUrl, isExternalUrl } from "../systems/rich-text.js";
import { getProjectAreas, getProjectSkills, sortByAreaOrder } from "../systems/project-data.js";
import { renderRichContent, formatInline } from "../systems/rich-text.js";
import { createGallery } from "../components/gallery.js";
import { createAreaTag } from "../components/area-tag.js";
import { createContributionList } from "../components/contribution-list.js";
import "../components/navigation.js";
import "../systems/particles.js";
import "../systems/image-fallback.js";

function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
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

function findById(list, id) {
    return list.find(item => item.id === id);
}

function showSection(name) {
    document.querySelector(`[data-section="${name}"]`).hidden = false;
}

function showComingSoon(name) {
    const section = document.querySelector(`[data-section="${name}"]`);
    section.appendChild(createElement("p", "project-coming-soon secondary-texts", "Coming soon"));
    section.hidden = false;
}

function renderHeading(project) {
    const cover = document.querySelector(".project-cover img");
    cover.src = project.cover;
    cover.alt = project.title;

    document.querySelector(".project-title").textContent = project.title;

    const meta = document.querySelector(".project-meta");
    const classification = [project.classification.type, project.classification.subtype]
        .filter(Boolean)
        .map(value => value.replace(/-/g, " "))
        .join(" · ");

    if (classification) {
        meta.appendChild(createElement("span", "project-type", classification));
    }

    if (project.organization?.name) {
        const organization = createElement("span", "project-organization");
        const iconName = project.organization.icon ?? "fa-solid fa-building";
        let icon;

        if (iconName.includes("/")) {
            icon = createElement("img", "project-organization-logo");
            icon.src = iconName;
            icon.alt = "";
        } else {
            icon = createElement("i", iconName);
        }

        icon.setAttribute("aria-hidden", "true");
        organization.append(icon, document.createTextNode(project.organization.name));
        meta.appendChild(organization);
    }
}

function renderPlayLinks(project, stores) {
    const links = (project.playLinks ?? []).filter(link => isSafeUrl(link.href));

    if (links.length === 0) {
        return;
    }

    const container = document.querySelector(".project-play");

    links.forEach(link => {
        const store = findById(stores, link.store);
        const anchor = createElement("a", "project-play-link");
        anchor.href = link.href;

        if (isExternalUrl(link.href)) {
            anchor.target = "_blank";
            anchor.rel = "noopener noreferrer";
        }

        const iconName = store?.icon ?? "fa-solid fa-gamepad";
        let icon;

        if (iconName.includes("/")) {
            icon = createElement("img", "project-play-icon");
            icon.src = iconName;
            icon.alt = "";
        } else {
            icon = createElement("i", iconName);
        }

        icon.setAttribute("aria-hidden", "true");

        const label = link.label ?? (store ? `Play on ${store.name}` : "Play");
        anchor.append(icon, document.createTextNode(label));
        container.appendChild(anchor);
    });

    container.hidden = false;
}

function renderAbout(project) {
    const paragraphs = project.details.about;

    if (paragraphs.length === 0) {
        showComingSoon("about");
        return;
    }

    document.querySelector(".project-about").appendChild(renderRichContent(paragraphs));
    showSection("about");
}

function renderContributions(project, areas, skillDefinitions) {
    const contributions = project.details.contributions;

    if (contributions.length === 0) {
        showComingSoon("contributions");
        return;
    }

    document
        .querySelector(".project-contributions")
        .appendChild(createContributionList(contributions, areas, skillDefinitions, project.details.areaOverviews));

    showSection("contributions");
}

function renderLearnings(project) {
    const learnings = project.details.learnings;

    if (learnings.length === 0) {
        showComingSoon("learnings");
        return;
    }

    const list = document.querySelector(".project-learnings");

    function createLearningItem(text) {
        const item = createElement("li");
        item.innerHTML = formatInline(text);
        return item;
    }

    learnings.forEach(learning => {
        if (typeof learning === "string") {
            list.appendChild(createLearningItem(learning));
            return;
        }

        const group = createElement("li", "project-learnings-group");
        group.appendChild(createElement("h3", "project-learnings-title", learning.title));

        const items = createElement("ul", "project-learnings-items");
        (learning.items ?? []).forEach(text => items.appendChild(createLearningItem(text)));
        group.appendChild(items);

        list.appendChild(group);
    });

    list.classList.toggle("project-learnings-grouped", learnings.some(learning => typeof learning !== "string"));
    showSection("learnings");
}

function renderGallery(project) {
    if (project.gallery.length === 0) {
        return;
    }

    document.querySelector(".project-gallery").appendChild(createGallery(project.gallery));
    showSection("gallery");
}

const VISIBLE_SKILLS = 6;

function createTagToggle(container, total) {
    const hiddenTags = [...container.children].slice(VISIBLE_SKILLS);
    let expanded = false;

    const button = createElement("button", "project-tags-toggle secondary-texts");
    button.type = "button";

    function update() {
        hiddenTags.forEach(tag => {
            tag.hidden = !expanded;
        });

        button.setAttribute("aria-expanded", String(expanded));
        button.textContent = expanded ? "Show less" : `Show all (${total})`;
    }

    button.addEventListener("click", () => {
        expanded = !expanded;
        update();
    });

    update();

    return button;
}

function addInfoRow(list, label, content) {
    const row = createElement("div", "project-info-row");
    row.appendChild(createElement("dt", "secondary-texts", label));

    const value = createElement("dd");

    if (typeof content === "string" || typeof content === "number") {
        value.textContent = content;
    } else {
        value.appendChild(content);
    }

    row.appendChild(value);
    list.appendChild(row);
}

function renderInfo(project, data) {
    const list = document.querySelector('[data-info="project"] .project-info');
    const areaOf = id => findById(data.areas, id);
    const workGroup = document.querySelector('[data-info="work"]');
    const workList = workGroup.querySelector(".project-info");
    const general = project.general;

    addInfoRow(list, "Year", general.year);
    addInfoRow(list, "Status", capitalize(general.status));
    addInfoRow(list, "Team", general.teamSize === 1 ? "Solo" : `${general.teamSize} people`);

    const platforms = general.platforms
        .map(id => findById(data.platforms, id))
        .filter(Boolean);

    if (platforms.length > 0) {
        const container = createElement("div", "project-technologies");

        platforms.forEach(platform => {
            const item = createElement("span", "project-tag project-technology");

            if (platform.icon?.includes("/")) {
                const icon = createElement("img");
                icon.src = platform.icon;
                icon.alt = "";
                item.appendChild(icon);
            } else if (platform.icon) {
                const icon = createElement("i", platform.icon);
                icon.setAttribute("aria-hidden", "true");
                item.appendChild(icon);
            }

            item.appendChild(document.createTextNode(platform.name));
            container.appendChild(item);
        });

        addInfoRow(list, "Platforms", container);
    }

    const genres = (general.genres ?? [])
        .map(id => findById(data.genres, id)?.name)
        .filter(Boolean);

    if (genres.length > 0) {
        addInfoRow(list, "Genres", genres.join(", "));
    }

    const areas = sortByAreaOrder(
        getProjectAreas(project)
            .map(id => findById(data.areas, id))
            .filter(Boolean)
    );

    if (areas.length > 0) {
        const container = createElement("div", "project-areas");
        areas.forEach(area => container.appendChild(createAreaTag(area)));
        addInfoRow(workList, "Areas", container);
    }

    const technologies = general.technologies
        .map(id => findById(data.technologies, id))
        .filter(Boolean);

    if (technologies.length > 0) {
        const container = createElement("div", "project-technologies");

        technologies.forEach(technology => {
            const item = createElement("span", "project-tag project-technology");

            if (technology.icon) {
                const icon = createElement("img");
                icon.src = technology.icon;
                icon.alt = "";
                item.appendChild(icon);
            }

            item.appendChild(document.createTextNode(technology.name));
            container.appendChild(item);
        });

        addInfoRow(workList, "Technologies", container);
    }

    const skills = getProjectSkills(project)
        .map(id => findById(data.skillDefinitions, id))
        .filter(Boolean);

    if (skills.length > 0) {
        const container = createElement("div", "project-tags");
        skills.forEach(skill => {
            const tag = createElement("span", "project-tag", skill.name);
            const area = areaOf(skill.area);

            if (area) {
                tag.style.setProperty("--area-color", area.color);
            }

            container.appendChild(tag);
        });

        const wrapper = createElement("div", "project-tags-wrapper");
        wrapper.appendChild(container);

        if (skills.length > VISIBLE_SKILLS) {
            wrapper.appendChild(createTagToggle(container, skills.length));
        }

        addInfoRow(workList, "Skills", wrapper);
    }

    workGroup.hidden = workList.children.length === 0;
}

const COLLAPSED_HEIGHT = 320;
const COLLAPSE_MARGIN = 120;

function makeCollapsible(element) {
    if (!element || element.closest("[hidden]")) {
        return;
    }

    if (element.scrollHeight <= COLLAPSED_HEIGHT + COLLAPSE_MARGIN) {
        return;
    }

    element.classList.add("project-collapsible", "is-collapsed");
    element.style.maxHeight = `${COLLAPSED_HEIGHT}px`;

    const button = createElement("button", "project-expand-toggle secondary-texts");
    button.type = "button";

    const label = createElement("span");
    const icon = createElement("i", "fa-solid fa-chevron-down");
    icon.setAttribute("aria-hidden", "true");
    button.append(label, icon);

    let expanded = false;

    element.addEventListener("transitionend", event => {
        if (event.propertyName === "max-height" && expanded) {
            element.style.maxHeight = "none";
        }
    });

    function update() {
        element.classList.toggle("is-collapsed", !expanded);
        button.setAttribute("aria-expanded", String(expanded));
        label.textContent = expanded ? "Show less" : "Show more";

        if (expanded) {
            element.style.maxHeight = `${element.scrollHeight}px`;
            return;
        }

        if (element.style.maxHeight === "none") {
            element.style.maxHeight = `${element.scrollHeight}px`;
            element.offsetHeight;
        }

        element.style.maxHeight = `${COLLAPSED_HEIGHT}px`;
    }

    button.addEventListener("click", () => {
        expanded = !expanded;
        update();

        if (!expanded) {
            element.closest(".project-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    });

    update();
    element.after(button);
}

function collapseLongSections() {
    document.fonts.ready.then(() => {
        makeCollapsible(document.querySelector(".project-about"));
        makeCollapsible(document.querySelector(".project-learnings"));
    });
}

const SIDEBAR_GAP = 20;
const sidebarLayout = window.matchMedia("(min-width: 805px)");

function keepSidebarInView() {
    const sidebar = document.querySelector(".project-sidebar");

    function update() {
        if (!sidebarLayout.matches) {
            sidebar.style.removeProperty("top");
            return;
        }

        const headerHeight = document.querySelector("header")?.offsetHeight ?? 0;
        const topOffset = headerHeight + SIDEBAR_GAP;
        const bottomOffset = window.innerHeight - sidebar.offsetHeight - SIDEBAR_GAP;

        sidebar.style.top = `${Math.min(topOffset, bottomOffset)}px`;
    }

    new ResizeObserver(update).observe(sidebar);
    window.addEventListener("resize", update);
    sidebarLayout.addEventListener("change", update);
    update();
}

function showNotFound() {
    document.querySelector(".project-not-found").hidden = false;
}

async function initializeProjectPage() {
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
        showNotFound();
        return;
    }

    let project;

    try {
        const collection = await findProjectCollection(id);
        project = await loadProject(id);

        if (collection === "side-projects") {
            const backLink = document.querySelector(".project-back");
            backLink.href = "side-projects.html";
            backLink.querySelector(".project-back-label").textContent = "Back to Side Projects";
        }
    } catch (error) {
        console.error(error);
        showNotFound();
        return;
    }

    const [technologies, areas, platforms, genres, skillDefinitions, stores] = await Promise.all([
        loadTechnologies(),
        loadAreas(),
        loadPlatforms(),
        loadGenres(),
        loadSkillDefinitions(),
        loadStores()
    ]);

    document.title = `${project.title} | Luigi Nery Portfolio`;

    renderHeading(project);
    renderPlayLinks(project, stores);
    renderAbout(project);
    renderContributions(project, areas, skillDefinitions);
    renderLearnings(project);
    renderGallery(project);
    renderInfo(project, { technologies, areas, platforms, genres, skillDefinitions });

    document.querySelector(".project-body").hidden = false;
    collapseLongSections();
    keepSidebarInView();
}

initializeProjectPage();
