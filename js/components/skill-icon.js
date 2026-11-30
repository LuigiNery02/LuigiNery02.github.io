export function isImageIcon(icon) {
    return typeof icon === "string" && icon.includes("/");
}

export function fillSkillIcon(container, skill) {
    container.replaceChildren();

    if (isImageIcon(skill.icon)) {
        const image = document.createElement("img");
        image.src = skill.icon;
        image.alt = "";
        container.appendChild(image);
    } else if (skill.icon) {
        const icon = document.createElement("i");
        icon.className = skill.icon;
        icon.setAttribute("aria-hidden", "true");
        container.appendChild(icon);
    } else {
        container.textContent = skill.name.charAt(0);
    }
}
