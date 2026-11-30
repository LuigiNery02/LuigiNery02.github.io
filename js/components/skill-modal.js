import { fillSkillIcon } from "./skill-icon.js";

const COLLECTIONS = [
    { id: "projects", label: "Projects" },
    { id: "side-projects", label: "Side Projects" }
];

const VISIBLE_CONTRIBUTIONS = 3;

let instance = null;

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

function createProjectItem(project) {
    const item = createElement("li", "skill-modal-project");

    const link = createElement("a", "skill-modal-project-link");
    link.href = `project.html?id=${project.id}`;

    const cover = createElement("div", "skill-modal-project-cover");
    const image = createElement("img");
    image.src = project.cover;
    image.alt = "";
    image.loading = "lazy";
    cover.appendChild(image);

    const info = createElement("div", "skill-modal-project-info");
    info.appendChild(createElement("h4", "skill-modal-project-title title-texts", project.title));

    if (project.year) {
        info.appendChild(createElement("span", "skill-modal-project-year secondary-texts", String(project.year)));
    }

    if (project.contributions.length > 0) {
        const contributions = createElement("ul", "skill-modal-project-contributions secondary-texts");
        project.contributions
            .slice(0, VISIBLE_CONTRIBUTIONS)
            .forEach(title => contributions.appendChild(createElement("li", "", title)));
        info.appendChild(contributions);

        const hidden = project.contributions.length - VISIBLE_CONTRIBUTIONS;

        if (hidden > 0) {
            info.appendChild(createElement("span", "skill-modal-project-more secondary-texts", `+${hidden} more`));
        }
    }

    link.append(cover, info);
    item.appendChild(link);

    return item;
}

function createModal() {
    const dialog = createElement("dialog", "skill-modal");
    dialog.setAttribute("aria-labelledby", "skill-modal-title");

    const panel = createElement("div", "skill-modal-panel");

    const header = createElement("div", "skill-modal-header");
    const icon = createElement("div", "skill-card-icon skill-modal-icon");
    const heading = createElement("div", "skill-modal-heading");
    const title = createElement("h2", "skill-modal-title title-texts");
    title.id = "skill-modal-title";
    const subtitle = createElement("span", "skill-modal-subtitle secondary-texts");
    heading.append(title, subtitle);

    const level = createElement("span", "skill-modal-level title-texts");

    const closeButton = createElement("button", "skill-modal-close");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close");
    const closeIcon = createElement("i", "fa-solid fa-xmark");
    closeIcon.setAttribute("aria-hidden", "true");
    closeButton.appendChild(closeIcon);

    header.append(icon, heading, level, closeButton);

    const body = createElement("div", "skill-modal-body");

    panel.append(header, body);
    dialog.appendChild(panel);
    document.body.appendChild(dialog);

    function open(skill, areaColor) {
        if (areaColor) {
            dialog.style.setProperty("--area-color", areaColor);
        } else {
            dialog.style.removeProperty("--area-color");
        }

        fillSkillIcon(icon, skill);

        title.textContent = skill.name;

        const total = skill.projects.length;
        subtitle.textContent = `Used in ${total} ${total === 1 ? "project" : "projects"}`;

        level.textContent = skill.enabled ? `LVL ${skill.progress.level}` : "";
        level.hidden = !skill.enabled;

        body.replaceChildren();

        COLLECTIONS.forEach(collection => {
            const projects = skill.projects
                .filter(project => project.collection === collection.id)
                .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));

            if (projects.length === 0) {
                return;
            }

            const section = createElement("section", "skill-modal-section");
            const sectionTitle = createElement("h3", "skill-modal-section-title secondary-texts", collection.label);
            sectionTitle.appendChild(createElement("span", "skill-modal-section-count", String(projects.length)));

            const list = createElement("ul", "skill-modal-projects");
            projects.forEach(project => list.appendChild(createProjectItem(project)));

            section.append(sectionTitle, list);
            body.appendChild(section);
        });

        if (total === 0) {
            body.appendChild(createElement("p", "skill-modal-empty secondary-texts", "Not used in any project yet."));
        }

        body.scrollTop = 0;
        dialog.showModal();
    }

    closeButton.addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", event => {
        if (event.target === dialog) {
            dialog.close();
        }
    });

    return { open };
}

export function openSkillModal(skill, areaColor) {
    if (!instance) {
        instance = createModal();
    }

    instance.open(skill, areaColor);
}
