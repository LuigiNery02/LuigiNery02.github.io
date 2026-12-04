import { fitTextToWidth } from "../systems/fit-text.js";
import { getProjectAreas, isProjectPlayable, sortByAreaOrder } from "../systems/project-data.js";

const STATUS_ICONS = {
    completed: { image: "assets/icons/status/completed.svg", label: "Completed" },
    working: { image: "assets/icons/status/working.svg", label: "In development" },
    abandoned: { image: "assets/icons/status/abandoned.svg", label: "Discontinued" }
};

const PLAYABLE_ICON = "assets/icons/status/playable.svg";

const ENGINE_CATEGORY = "engine";
const LANGUAGE_CATEGORY = "language programming";

const VISIBLE_CARD_AREAS = 3;

function createBadge(className, label, image) {
    const badge = document.createElement("span");
    badge.classList.add("project-card-badge", className);
    badge.title = label;
    badge.setAttribute("aria-hidden", "true");

    const icon = document.createElement("span");
    icon.classList.add("project-card-badge-icon");
    icon.style.setProperty("-webkit-mask-image", `url("${image}")`);
    icon.style.setProperty("mask-image", `url("${image}")`);
    badge.appendChild(icon);

    return badge;
}

function getCardTechnologies(project, technologies) {
    const projectTechnologies = project.general.technologies
        .map(id => technologies.find(item => item.id === id))
        .filter(technology => technology?.icon);

    const engine = projectTechnologies.find(technology => technology.category === ENGINE_CATEGORY);
    const language = projectTechnologies.find(technology => technology.category === LANGUAGE_CATEGORY);

    return [engine, language].filter(Boolean);
}

export function createProjectCard(project, technologies, areas) {
    const card = document.createElement("article");
    const projectLink = document.createElement("a");
    projectLink.href = `project.html?id=${project.id}`;
    const status = STATUS_ICONS[project.general.status];
    const isPlayable = isProjectPlayable(project);
    const labelDetails = [status?.label, isPlayable ? "Playable" : null].filter(Boolean);

    projectLink.setAttribute(
        "aria-label",
        `View details of ${project.title}${labelDetails.length > 0 ? ` (${labelDetails.join(", ")})` : ""}`
    );

    card.classList.add("project-card");

    const imageContainer = document.createElement("div");
    imageContainer.classList.add("project-card-image");

    const technologyContainer = document.createElement("div");
    technologyContainer.classList.add("project-card-technologies");

    getCardTechnologies(project, technologies).forEach(technology => {
        const icon = document.createElement("img");
        icon.src = technology.icon;
        icon.alt = technology.name;
        icon.title = technology.name;

        technologyContainer.appendChild(icon);
    });

    const infoContainer = document.createElement("div");
    infoContainer.classList.add("project-card-info");

    const areaContainer = document.createElement("div");
    areaContainer.classList.add("project-card-areas");

    const projectAreas = sortByAreaOrder(
        getProjectAreas(project)
            .map(areaId => areas.find(item => item.id === areaId))
            .filter(Boolean)
    );

    projectAreas.slice(0, VISIBLE_CARD_AREAS).forEach(area => {
        const tag = document.createElement("span");
        tag.classList.add("project-card-area");
        tag.textContent = area.name;
        tag.style.backgroundColor = area.color;

        areaContainer.appendChild(tag);
    });

    const hiddenAreas = projectAreas.slice(VISIBLE_CARD_AREAS);

    if (hiddenAreas.length > 0) {
        const more = document.createElement("span");
        more.classList.add("project-card-area", "project-card-area-more");
        more.textContent = `+${hiddenAreas.length}`;
        more.title = hiddenAreas.map(area => area.name).join(", ");

        areaContainer.appendChild(more);
    }

    const metaContainer = document.createElement("div");
    metaContainer.classList.add("project-card-meta");

    const projectType = document.createElement("span");
    projectType.classList.add("project-card-type");
    projectType.textContent = project.classification.type;

    metaContainer.appendChild(projectType);

    if (project.organization?.name) {
        const organization = document.createElement("span");
        organization.classList.add("project-card-organization");
        organization.textContent = project.organization.name;

        metaContainer.appendChild(organization);
    }

    const image = document.createElement("img");
    image.src = project.cover;
    image.alt = project.title;

    const title = document.createElement("h3");
    title.classList.add("project-card-title");
    title.textContent = project.title;

    const overlayTitle = document.createElement("h3");
    overlayTitle.classList.add("project-card-overlay-title");
    overlayTitle.textContent = project.cardTitle ?? project.title;
    overlayTitle.setAttribute("aria-hidden", "true");

    imageContainer.append(image, technologyContainer, overlayTitle);

    if (status) {
        const badge = createBadge("project-card-status", status.label, status.image);
        badge.dataset.status = project.general.status;
        imageContainer.appendChild(badge);
    }

    if (isPlayable) {
        imageContainer.appendChild(createBadge("project-card-playable", "Playable", PLAYABLE_ICON));
    }

    infoContainer.append(title, metaContainer, areaContainer);

    fitTextToWidth(title, metaContainer, areaContainer);

    projectLink.append(imageContainer, infoContainer);
    card.appendChild(projectLink);

    return card;
}