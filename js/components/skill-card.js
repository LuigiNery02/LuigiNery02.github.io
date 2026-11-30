import { openSkillModal } from "./skill-modal.js";
import { fillSkillIcon } from "./skill-icon.js";
import { isSafeUrl } from "../systems/rich-text.js";

function createAreaLinks(area) {
    const links = (area.links ?? []).filter(link => link.name && isSafeUrl(link.url));

    if (links.length === 0) {
        return null;
    }

    const list = document.createElement("ul");
    list.classList.add("skill-group-links");

    links.forEach(link => {
        const item = document.createElement("li");

        const anchor = document.createElement("a");
        anchor.classList.add("skill-group-link", "secondary-texts");
        anchor.href = link.url;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.title = `${area.name} on ${link.name}`;

        if (link.icon?.includes("/")) {
            const image = document.createElement("img");
            image.src = link.icon;
            image.alt = "";
            anchor.appendChild(image);
        } else if (link.icon) {
            const icon = document.createElement("i");
            icon.className = link.icon;
            icon.setAttribute("aria-hidden", "true");
            anchor.appendChild(icon);
        }

        const text = document.createElement("span");
        text.classList.add("skill-group-link-text");

        const name = document.createElement("span");
        name.classList.add("skill-group-link-name", "title-texts");
        name.textContent = link.name;

        text.appendChild(name);

        const arrow = document.createElement("i");
        arrow.className = "fa-solid fa-square-arrow-up-right skill-group-link-arrow";
        arrow.setAttribute("aria-hidden", "true");

        anchor.append(text, arrow);
        item.appendChild(anchor);
        list.appendChild(item);
    });

    return list;
}

function makeClickable(card, skill, area) {
    card.classList.add("skill-card-clickable");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `See projects using ${skill.name}`);

    const open = () => openSkillModal(skill, area?.color);

    card.addEventListener("click", open);
    card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            open();
        }
    });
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

function pluralize(count, word) {
    return `${count} ${count === 1 ? word : `${word}s`}`;
}

export function getSkillLabel(skill, area) {
    if (skill.kind === "technology") {
        return skill.category;
    }

    return area?.subareas?.find(subarea => subarea.id === skill.subarea)?.name ?? "skill";
}

export function createSkillCard(skill, options = {}) {
    const { area, label } = options;
    const { name, enabled, progress } = skill;

    const card = createElement("article", `skill-card skill-card-${skill.kind}`);

    if (area) {
        card.style.setProperty("--area-color", area.color);
    }

    if ((skill.projects?.length ?? 0) > 0) {
        makeClickable(card, skill, area);
    }

    const header = createElement("div", "skill-card-header");

    const iconContainer = createElement("div", "skill-card-icon");
    fillSkillIcon(iconContainer, skill);

    const names = createElement("div", "skill-card-names");
    names.appendChild(createElement("h3", "skill-card-name secondary-texts", name));

    if (label) {
        names.appendChild(createElement("span", "skill-card-category secondary-texts", label));
    }

    header.append(iconContainer, names);

    if (enabled) {
        header.appendChild(createElement("span", "skill-card-level title-texts", `LVL ${progress.level}`));
    }

    card.appendChild(header);

    if (!enabled) {
        card.appendChild(createElement("p", "skill-card-untracked secondary-texts", "XP not tracked"));
        return card;
    }

    const bar = createElement("div", "skill-card-bar");
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", `${name} progress to level ${progress.level + 1}`);
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(progress.required));
    bar.setAttribute("aria-valuenow", String(progress.current));

    const fill = createElement("span", "skill-card-bar-fill");
    fill.style.width = `${progress.ratio * 100}%`;
    bar.appendChild(fill);

    const usage = createElement("div", "skill-card-usage");
    usage.appendChild(createElement("span", "", pluralize(progress.projectCount, "project")));

    if (progress.contributionCount !== undefined) {
        usage.appendChild(createElement("span", "", pluralize(progress.contributionCount, "contribution")));
    }

    const xp = createElement("div", "skill-card-xp secondary-texts");
    xp.append(
        usage,
        createElement("span", "skill-card-next", `${progress.current} / ${progress.required} to LVL ${progress.level + 1}`)
    );

    card.append(bar, xp);

    return card;
}

function createSkillSection(title, skills, getLabel, area) {
    const section = createElement("div", "skill-section");
    section.appendChild(createElement("h4", "skill-section-title secondary-texts", title));

    const cards = createElement("div", "skill-group-cards");
    skills.forEach(skill => cards.appendChild(createSkillCard(skill, { area, label: getLabel(skill) })));

    section.appendChild(cards);

    return section;
}

export function createSkillGroup(area, skills) {
    const group = createElement("section", "skill-group");
    group.style.setProperty("--area-color", area.color);

    const tools = skills.filter(skill => skill.kind === "technology");
    const abilities = skills.filter(skill => skill.kind === "skill");

    const header = createElement("div", "skill-group-header");
    const heading = createElement("div", "skill-group-heading");
    heading.appendChild(createElement("h3", "skill-group-title title-texts", area.name));

    const counts = [];

    if (tools.length > 0) {
        counts.push(pluralize(tools.length, "tool"));
    }

    if (abilities.length > 0) {
        counts.push(pluralize(abilities.length, "skill"));
    }

    heading.appendChild(createElement("span", "skill-group-count secondary-texts", counts.join(" · ")));
    header.appendChild(heading);

    const areaLinks = createAreaLinks(area);

    if (areaLinks) {
        header.appendChild(areaLinks);
    }

    group.appendChild(header);

    const content = createElement("div", "skill-group-body");

    if (tools.length > 0) {
        content.appendChild(createSkillSection("Tools", tools, skill => skill.category, area));
    }

    const subareas = area.subareas ?? [];

    const general = abilities.filter(
        skill => !subareas.some(subarea => subarea.id === skill.subarea)
    );

    if (general.length > 0) {
        content.appendChild(createSkillSection("Skills", general, () => null, area));
    }

    subareas.forEach(subarea => {
        const items = abilities.filter(skill => skill.subarea === subarea.id);

        if (items.length > 0) {
            content.appendChild(createSkillSection(`${subarea.name} Skills`, items, () => null, area));
        }
    });

    group.appendChild(content);

    return group;
}
