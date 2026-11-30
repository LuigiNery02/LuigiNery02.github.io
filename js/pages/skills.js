import { loadAreas, loadAreaGroups } from "../systems/data-loader.js";
import { loadSkills } from "../systems/skills.js";
import { createSkillGroup } from "../components/skill-card.js";
import "../components/navigation.js";
import "../systems/particles.js";
import "../systems/image-fallback.js";

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

function createNavItem(area, count, onSelect) {
    const item = document.createElement("li");

    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("skills-nav-item", "secondary-texts");
    button.style.setProperty("--area-color", area.color);
    button.dataset.area = area.id;
    button.setAttribute("aria-pressed", "false");

    const name = document.createElement("span");
    name.classList.add("skills-nav-name");
    name.textContent = area.name;

    const total = document.createElement("span");
    total.classList.add("skills-nav-count");
    total.textContent = count;

    button.append(name, total);
    button.addEventListener("click", () => onSelect(area.id));

    item.appendChild(button);

    return item;
}

async function initializeSkillsPage() {
    const [areas, areaGroups, skills] = await Promise.all([
        loadAreas(),
        loadAreaGroups(),
        loadSkills()
    ]);

    const container = document.querySelector(".skills-areas");
    const fallbackGroup = [...areaGroups].sort(byOrder)[0]?.id;

    const nav = document.createElement("nav");
    nav.classList.add("skills-nav", "side-panel");
    nav.setAttribute("aria-label", "Skill areas");

    const content = document.createElement("div");
    content.classList.add("skills-content");

    const groupElements = new Map();
    const buttons = [];

    function select(areaId) {
        if (!groupElements.has(areaId)) {
            return;
        }

        groupElements.forEach((element, id) => {
            element.hidden = id !== areaId;
        });

        buttons.forEach(button => {
            const active = button.dataset.area === areaId;
            button.classList.toggle("skills-nav-item-active", active);
            button.setAttribute("aria-pressed", String(active));
        });

        if (window.location.hash !== `#${areaId}`) {
            history.replaceState(null, "", `#${areaId}`);
        }
    }

    [...areaGroups].sort(byOrder).forEach(areaGroup => {
        const entries = [...areas]
            .filter(area => (area.group ?? fallbackGroup) === areaGroup.id)
            .sort(byOrder)
            .map(area => ({ area, items: skills.filter(skill => skill.area === area.id) }))
            .filter(({ items }) => items.length > 0);

        if (entries.length === 0) {
            return;
        }

        const groupTitle = document.createElement("h2");
        groupTitle.classList.add("skills-nav-title", "secondary-texts");
        groupTitle.textContent = areaGroup.name;

        const list = document.createElement("ul");
        list.classList.add("skills-nav-list");

        entries.forEach(({ area, items }) => {
            const navItem = createNavItem(area, items.length, select);
            buttons.push(navItem.querySelector("button"));
            list.appendChild(navItem);

            const group = createSkillGroup(area, items);
            group.hidden = true;
            groupElements.set(area.id, group);
            content.appendChild(group);
        });

        nav.append(groupTitle, list);
    });

    container.append(nav, content);

    const initial = window.location.hash.slice(1);
    select(groupElements.has(initial) ? initial : groupElements.keys().next().value);

    window.addEventListener("hashchange", () => select(window.location.hash.slice(1)));
}

initializeSkillsPage();
