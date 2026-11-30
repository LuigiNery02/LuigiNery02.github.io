const monthFormatter = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });

function parseMonth(value) {
    const [year, month] = value.split("-").map(Number);
    return new Date(year, month - 1);
}

function formatPeriod(experience) {
    const start = parseMonth(experience.start);
    const end = experience.end ? parseMonth(experience.end) : new Date();

    const months =
        (end.getFullYear() - start.getFullYear()) * 12 +
        (end.getMonth() - start.getMonth()) + 1;

    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const parts = [];

    if (years > 0) {
        parts.push(`${years} ${years === 1 ? "year" : "years"}`);
    }

    if (remainingMonths > 0) {
        parts.push(`${remainingMonths} ${remainingMonths === 1 ? "month" : "months"}`);
    }

    const endLabel = experience.end ? monthFormatter.format(end) : "Present";

    return `${monthFormatter.format(start)} – ${endLabel} · ${parts.join(" and ")}`;
}

function formatRole(role) {
    return Array.isArray(role) ? role.join(" / ") : role;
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

function createPreview() {
    const preview = createElement("div", "experience-preview");

    const imageContainer = createElement("a", "experience-preview-image");
    const image = createElement("img");
    imageContainer.appendChild(image);

    const title = createElement("h3", "experience-preview-title title-texts");
    const meta = createElement("p", "experience-preview-meta secondary-texts");
    const period = createElement("p", "experience-preview-period secondary-texts");
    const summary = createElement("p", "experience-preview-summary secondary-texts");

    preview.append(imageContainer, title, meta, period, summary);

    function show(experience) {
        image.src = experience.image;
        image.alt = experience.project;
        title.textContent = experience.project;
        meta.textContent = [formatRole(experience.role), experience.type, experience.organization]
            .filter(Boolean)
            .join(" · ");
        period.textContent = formatPeriod(experience);
        summary.textContent = experience.summary ?? "";
        summary.hidden = !experience.summary;

        if (experience.projectId) {
            imageContainer.href = `project.html?id=${experience.projectId}`;
            imageContainer.setAttribute("aria-label", `View ${experience.project}`);
        } else {
            imageContainer.removeAttribute("href");
            imageContainer.removeAttribute("aria-label");
        }
    }

    return { element: preview, show };
}

export function createExperienceTimeline(experiences, areas) {
    const sorted = [...experiences].sort((a, b) => parseMonth(b.start) - parseMonth(a.start));

    const container = createElement("div", "experience");
    const preview = createPreview();

    const timeline = createElement("ol", "experience-timeline");
    const entries = [];
    let previousYear = null;

    sorted.forEach(experience => {
        const year = experience.start.split("-")[0];
        const area = areas.find(item => item.id === experience.area);

        const entry = createElement("li", "experience-entry");

        if (area) {
            entry.style.setProperty("--accent-color", area.color);
        }

        const yearLabel = createElement("span", "experience-year secondary-texts", year === previousYear ? "" : year);
        previousYear = year;

        const button = createElement("button", "experience-entry-button");
        button.type = "button";
        button.setAttribute("aria-pressed", "false");

        button.append(
            createElement("span", "experience-entry-type secondary-texts", `${experience.type} · ${experience.organization}`),
            createElement("span", "experience-entry-title secondary-texts", experience.project),
            createElement("span", "experience-entry-detail secondary-texts", formatRole(experience.role))
        );

        const selectEntry = () => select(entries.indexOf(entry));
        button.addEventListener("mouseenter", selectEntry);
        button.addEventListener("focus", selectEntry);
        button.addEventListener("click", selectEntry);

        entry.append(yearLabel, button);
        timeline.appendChild(entry);
        entries.push(entry);
    });

    function select(index) {
        entries.forEach((entry, entryIndex) => {
            const active = entryIndex === index;
            entry.classList.toggle("experience-entry-active", active);
            entry.querySelector("button").setAttribute("aria-pressed", String(active));
        });

        preview.show(sorted[index]);
    }

    timeline.addEventListener("keydown", event => {
        const currentIndex = entries.findIndex(entry => entry.contains(document.activeElement));

        if (currentIndex === -1) {
            return;
        }

        let nextIndex = null;

        if (event.key === "ArrowDown") {
            nextIndex = Math.min(currentIndex + 1, entries.length - 1);
        } else if (event.key === "ArrowUp") {
            nextIndex = Math.max(currentIndex - 1, 0);
        }

        if (nextIndex !== null) {
            event.preventDefault();
            entries[nextIndex].querySelector("button").focus();
            select(nextIndex);
        }
    });

    container.append(preview.element, timeline);

    if (sorted.length > 0) {
        select(0);
    }

    return container;
}
