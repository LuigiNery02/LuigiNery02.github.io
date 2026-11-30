const VISIBLE_OPTIONS = 6;
const OPEN_GROUPS = [];

function createGroupToggle(items, checkboxes) {
    let expanded = false;

    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("project-filter-more", "secondary-texts");

    function update() {
        items.forEach((item, index) => {
            item.hidden = !expanded && index >= VISIBLE_OPTIONS && !checkboxes[index].checked;
        });

        button.setAttribute("aria-expanded", String(expanded));
        button.textContent = expanded ? "Show less" : `Show all (${items.length})`;
    }

    button.addEventListener("click", () => {
        expanded = !expanded;
        update();
    });

    update();

    return { element: button, update };
}

function createSummary(className, label) {
    const summary = document.createElement("summary");
    summary.classList.add(className, "secondary-texts");

    const text = document.createElement("span");
    text.textContent = label;

    const selectedCount = document.createElement("span");
    selectedCount.classList.add("project-filter-selected", "secondary-texts");

    summary.append(text, selectedCount);

    return { summary, selectedCount };
}

function formatSelected(size) {
    return size > 0 ? `${size} selected` : "";
}

export function createProjectFilter(groups, onChange) {
    const selection = new Map(groups.map(group => [group.key, new Set()]));
    const checkboxes = [];
    const refreshers = [];

    const filter = document.createElement("div");
    filter.classList.add("project-filter", "side-panel");

    const header = document.createElement("div");
    header.classList.add("project-filter-header");

    const title = document.createElement("h2");
    title.classList.add("side-panel-title", "title-texts");
    title.textContent = "Filters";

    const clearButton = document.createElement("button");
    clearButton.type = "button";
    clearButton.classList.add("project-filter-clear", "secondary-texts");
    clearButton.textContent = "Clear";
    clearButton.hidden = true;

    header.append(title, clearButton);
    filter.appendChild(header);

    function notify() {
        const hasSelection = [...selection.values()].some(set => set.size > 0);
        clearButton.hidden = !hasSelection;
        refreshers.forEach(refresh => refresh());
        onChange(selection);
    }

    function createOptionList(groupKey, options) {
        const list = document.createElement("ul");
        list.classList.add("project-filter-options");

        const items = [];
        const listCheckboxes = [];

        options.forEach(option => {
            const item = document.createElement("li");

            const label = document.createElement("label");
            label.classList.add("project-filter-option", "secondary-texts");

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = option.id;

            checkbox.addEventListener("change", () => {
                const selected = selection.get(groupKey);

                if (checkbox.checked) {
                    selected.add(option.id);
                } else {
                    selected.delete(option.id);
                }

                notify();
            });

            const name = document.createElement("span");
            name.classList.add("project-filter-option-name");
            name.textContent = option.name;

            const count = document.createElement("span");
            count.classList.add("project-filter-option-count", "secondary-texts");
            count.textContent = option.count;

            label.append(checkbox, name, count);
            item.appendChild(label);
            list.appendChild(item);
            checkboxes.push(checkbox);
            items.push(item);
            listCheckboxes.push(checkbox);
        });

        return { list, items, checkboxes: listCheckboxes };
    }

    function createSection(groupKey, section) {
        const details = document.createElement("details");
        details.classList.add("project-filter-section");
        details.style.setProperty("--area-color", section.color);

        const { summary, selectedCount } = createSummary("project-filter-section-label", section.name);
        const { list, checkboxes: sectionCheckboxes } = createOptionList(groupKey, section.options);

        details.append(summary, list);

        refreshers.push(() => {
            selectedCount.textContent = formatSelected(sectionCheckboxes.filter(checkbox => checkbox.checked).length);
        });

        return details;
    }

    groups.forEach(group => {
        const details = document.createElement("details");
        details.classList.add("project-filter-group");
        details.open = OPEN_GROUPS.includes(group.key);

        const { summary, selectedCount } = createSummary("project-filter-label", group.label);
        details.appendChild(summary);

        let toggle = null;

        if (group.sections) {
            const sections = document.createElement("div");
            sections.classList.add("project-filter-sections");
            group.sections.forEach(section => sections.appendChild(createSection(group.key, section)));
            details.appendChild(sections);
        }

        if (group.options.length > 0) {
            const { list, items, checkboxes: groupCheckboxes } = createOptionList(group.key, group.options);
            details.appendChild(list);

            if (items.length > VISIBLE_OPTIONS) {
                toggle = createGroupToggle(items, groupCheckboxes);
                details.appendChild(toggle.element);
            }
        }

        refreshers.push(() => {
            selectedCount.textContent = formatSelected(selection.get(group.key).size);
            toggle?.update();
        });

        filter.appendChild(details);
    });

    refreshers.forEach(refresh => refresh());

    clearButton.addEventListener("click", () => {
        selection.forEach(set => set.clear());
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
        });
        notify();
    });

    return filter;
}
