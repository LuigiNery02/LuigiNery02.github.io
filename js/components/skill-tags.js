export function createSkillTags(ids, skillDefinitions, areas = []) {
    const skills = ids
        .map(id => skillDefinitions.find(skill => skill.id === id))
        .filter(Boolean);

    if (skills.length === 0) {
        return null;
    }

    const list = document.createElement("ul");
    list.classList.add("contribution-skills");
    list.setAttribute("aria-label", "Skills used");

    skills.forEach(skill => {
        const item = document.createElement("li");
        item.classList.add("contribution-skill", "secondary-texts");
        item.textContent = skill.name;

        const area = areas.find(entry => entry.id === skill.area);

        if (area) {
            item.style.setProperty("--area-color", area.color);
        }

        list.appendChild(item);
    });

    return list;
}
