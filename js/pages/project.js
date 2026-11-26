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
import { getProjectAreas, getProjectSkills } from "../systems/project-data.js";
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
    section.appendChild(createElement("p", "project-coming-soon code-texts", "// Coming soon"));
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

    meta.appendChild(
        createElement("span", "project-type", classification)
    );

    if (project.organization?.name) {
        meta.appendChild(
            createElement("span", "project-organization", project.organization.name)
        );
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

        const icon = createElement("i", store?.icon ?? "fa-solid fa-gamepad");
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
        .appendChild(createContributionList(contributions, areas, skillDefinitions));

    showSection("contributions");
}

function renderLearnings(project) {
    const learnings = project.details.learnings;

    if (learnings.length === 0) {
        showComingSoon("learnings");
        return;
    }

    const list = document.querySelector(".project-learnings");
    learnings.forEach(text => {
        const item = createElement("li");
        item.innerHTML = formatInline(text);
        list.appendChild(item);
    });
    showSection("learnings");
}

function renderGallery(project) {
    if (project.gallery.length === 0) {
        return;
    }

    document.querySelector(".project-gallery").appendChild(createGallery(project.gallery));
    showSection("gallery");
}

function addInfoRow(list, label, content) {
    const row = createElement("div", "project-info-row");
    row.appendChild(createElement("dt", "code-texts", label));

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
    const workGroup = document.querySelector('[data-info="work"]');
    const workList = workGroup.querySelector(".project-info");
    const general = project.general;

    addInfoRow(list, "Year", general.year);
    addInfoRow(list, "Status", capitalize(general.status));
    addInfoRow(list, "Team", general.teamSize === 1 ? "Solo" : `${general.teamSize} people`);

    const platforms = general.platforms
        .map(id => findById(data.platforms, id)?.name)
        .filter(Boolean);

    if (platforms.length > 0) {
        addInfoRow(list, "Platforms", platforms.join(", "));
    }

    const genres = (general.genres ?? [])
        .map(id => findById(data.genres, id)?.name)
        .filter(Boolean);

    if (genres.length > 0) {
        addInfoRow(list, "Genres", genres.join(", "));
    }

    const areas = getProjectAreas(project)
        .map(id => findById(data.areas, id))
        .filter(Boolean);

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
        skills.forEach(skill => container.appendChild(createElement("span", "project-tag", skill.name)));
        addInfoRow(workList, "Skills", container);
    }

    workGroup.hidden = workList.children.length === 0;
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
            backLink.textContent = "// Back to Side Projects";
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
}

initializeProjectPage();
