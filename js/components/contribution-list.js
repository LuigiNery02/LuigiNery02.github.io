import { createAreaTag } from "./area-tag.js";
import { createContributionModal, getContributionTabs } from "./contribution-modal.js";
import { formatInline, isSafeUrl, isExternalUrl, renderRichContent } from "../systems/rich-text.js";
import { getContributionSkills, sortByAreaOrder } from "../systems/project-data.js";
import { createSkillTags } from "./skill-tags.js";

const VISIBLE_CONTRIBUTIONS = 5;

let listCount = 0;

function createExpandToggle(items, list) {
    const hiddenItems = items.slice(VISIBLE_CONTRIBUTIONS);
    let expanded = false;

    listCount++;
    list.id = `contribution-items-${listCount}`;

    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("contribution-toggle", "secondary-texts");
    button.setAttribute("aria-controls", list.id);

    const label = document.createElement("span");
    const icon = document.createElement("i");
    icon.setAttribute("aria-hidden", "true");
    button.append(label, icon);

    function update() {
        hiddenItems.forEach(item => {
            item.hidden = !expanded;
        });

        button.setAttribute("aria-expanded", String(expanded));
        label.textContent = expanded
            ? "Show less"
            : `Show all (${items.length})`;
        icon.className = `fa-solid ${expanded ? "fa-chevron-up" : "fa-chevron-down"}`;
    }

    button.addEventListener("click", () => {
        expanded = !expanded;
        update();

        if (!expanded) {
            list.closest(".contribution-group").scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    });

    update();

    return button;
}

function groupByPrimaryArea(contributions, areas) {
    const groups = new Map();

    contributions.forEach(contribution => {
        if (!groups.has(contribution.primaryArea)) {
            groups.set(contribution.primaryArea, []);
        }

        groups.get(contribution.primaryArea).push(contribution);
    });

    const orderOf = id => areas.find(area => area.id === id)?.order ?? Infinity;

    return [...groups.entries()].sort(([a], [b]) => orderOf(a) - orderOf(b));
}

function createSkillList(contribution, skillDefinitions, areas) {
    return createSkillTags(getContributionSkills(contribution), skillDefinitions, areas);
}

function createLinkList(contribution) {
    const links = (contribution.links ?? []).filter(link => link.label && isSafeUrl(link.href));

    if (links.length === 0) {
        return null;
    }

    const list = document.createElement("ul");
    list.classList.add("contribution-links");

    links.forEach(link => {
        const item = document.createElement("li");

        const anchor = document.createElement("a");
        anchor.classList.add("contribution-link", "secondary-texts");
        anchor.href = link.href;
        anchor.textContent = link.label;

        if (isExternalUrl(link.href)) {
            anchor.target = "_blank";
            anchor.rel = "noopener noreferrer";
        }

        const icon = document.createElement("i");
        icon.className = "fa-solid fa-arrow-up-right-from-square";
        icon.setAttribute("aria-hidden", "true");
        anchor.appendChild(icon);

        item.appendChild(anchor);
        list.appendChild(item);
    });

    return list;
}

function createContributionItem(contribution, areas, skillDefinitions, modal) {
    const item = document.createElement("li");
    item.classList.add("contribution-item");

    const header = document.createElement("div");
    header.classList.add("contribution-header");

    const title = document.createElement("h4");
    title.classList.add("contribution-title", "secondary-texts");
    title.textContent = contribution.title;
    header.appendChild(title);

    const relatedAreas = sortByAreaOrder(
        (contribution.relatedAreas ?? [])
            .map(id => areas.find(area => area.id === id))
            .filter(Boolean)
    );

    if (relatedAreas.length > 0) {
        const tags = document.createElement("div");
        tags.classList.add("contribution-related");
        relatedAreas.forEach(area => tags.appendChild(createAreaTag(area, "primary")));
        header.appendChild(tags);
    }

    item.appendChild(header);

    if (contribution.summary) {
        const summary = document.createElement("p");
        summary.classList.add("contribution-summary", "secondary-texts");
        summary.innerHTML = formatInline(contribution.summary);
        item.appendChild(summary);
    }

    const linkList = createLinkList(contribution);

    if (linkList) {
        item.appendChild(linkList);
    }

    const skillList = createSkillList(contribution, skillDefinitions, areas);

    if (skillList) {
        item.appendChild(skillList);
    }

    if (getContributionTabs(contribution).length > 0) {
        item.classList.add("contribution-item-expandable");

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.classList.add("contribution-trigger", "secondary-texts");
        trigger.setAttribute("aria-label", `View details: ${contribution.title}`);
        trigger.addEventListener("click", () => modal.open(contribution));

        const label = document.createElement("span");
        label.textContent = "View details";

        const icon = document.createElement("i");
        icon.className = "fa-solid fa-up-right-and-down-left-from-center contribution-trigger-icon";
        icon.setAttribute("aria-hidden", "true");

        trigger.append(label, icon);
        item.appendChild(trigger);

        item.addEventListener("click", event => {
            if (!event.target.closest("a, button")) {
                modal.open(contribution);
            }
        });
    }

    return item;
}

function getAreaOverview(overviews, areaId) {
    const content = overviews?.[areaId];

    if (typeof content === "string") {
        return content.trim() ? [content] : [];
    }

    return Array.isArray(content) ? content : [];
}

function createOverviewToggle(group, tab, areaName, overview, toggle) {
    const panel = document.createElement("div");
    panel.classList.add("contribution-overview", "secondary-texts");
    panel.appendChild(renderRichContent(overview));
    panel.hidden = true;

    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("contribution-overview-button");
    button.setAttribute("aria-label", `About my ${areaName} work`);
    button.setAttribute("aria-pressed", "false");
    button.title = `About my ${areaName} work`;

    const icon = document.createElement("i");
    icon.className = "fa-solid fa-info";
    icon.setAttribute("aria-hidden", "true");
    button.appendChild(icon);

    function setOpen(open) {
        panel.hidden = !open;
        group.querySelector(".contribution-items").hidden = open;

        if (toggle) {
            toggle.hidden = open;
        }

        group.classList.toggle("contribution-group-overview-open", open);
        button.setAttribute("aria-pressed", String(open));
        tab.setAttribute("aria-pressed", String(!open));
    }

    button.addEventListener("click", () => setOpen(panel.hidden));

    tab.classList.add("contribution-group-tab-button");
    tab.tabIndex = 0;
    tab.setAttribute("role", "button");
    tab.setAttribute("aria-pressed", "true");
    tab.addEventListener("click", () => setOpen(false));
    tab.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen(false);
        }
    });

    return { button, panel };
}

export function createContributionList(contributions, areas, skillDefinitions = [], overviews = {}) {
    const container = document.createElement("div");
    container.classList.add("contributions");

    const modal = createContributionModal(areas, skillDefinitions);

    groupByPrimaryArea(contributions, areas).forEach(([areaId, entries]) => {
        const group = document.createElement("section");
        group.classList.add("contribution-group");

        const area = areas.find(item => item.id === areaId);

        if (area) {
            group.style.setProperty("--area-color", area.color);
        }

        const tab = document.createElement("h3");
        tab.classList.add("contribution-group-tab");
        tab.textContent = area?.name ?? areaId;

        const count = document.createElement("span");
        count.classList.add("contribution-group-count", "secondary-texts");
        count.textContent = String(entries.length).padStart(2, "0");
        tab.appendChild(count);

        const groupHeader = document.createElement("div");
        groupHeader.classList.add("contribution-group-header");
        groupHeader.appendChild(tab);
        group.appendChild(groupHeader);

        const list = document.createElement("ul");
        list.classList.add("contribution-items");

        const items = entries.map(entry => createContributionItem(entry, areas, skillDefinitions, modal));
        items.forEach(item => list.appendChild(item));

        group.appendChild(list);

        let toggle = null;

        if (items.length > VISIBLE_CONTRIBUTIONS) {
            group.classList.add("contribution-group-collapsible");
            toggle = createExpandToggle(items, list);
            group.appendChild(toggle);
        }

        const overview = getAreaOverview(overviews, areaId);

        if (overview.length > 0) {
            const { button, panel } = createOverviewToggle(group, tab, area?.name ?? areaId, overview, toggle);
            groupHeader.appendChild(button);
            list.after(panel);
        }

        container.appendChild(group);
    });

    container.appendChild(modal.element);

    return container;
}
