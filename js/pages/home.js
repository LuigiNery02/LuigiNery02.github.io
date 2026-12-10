import {
    loadProject,
    loadSiteContent,
    loadExperience,
    loadTechnologies,
    loadAreas
} from "../systems/data-loader.js";
import { loadSkills } from "../systems/skills.js";
import { createProjectCard } from "../components/project-card.js";
import { createSkillCard, getSkillLabel } from "../components/skill-card.js";
import { createExperienceTimeline } from "../components/experience-timeline.js";
import { createGameEmbed } from "../components/game-embed.js";
import "../components/navigation.js";
import "../systems/particles.js";
import "../systems/image-fallback.js";

const HOME_SKILL_COUNT = 7;

function createMoreCard(href, label, className = "project-card") {
    const moreCard = document.createElement("article");
    moreCard.classList.add(className, "project-card-more");

    const moreLink = document.createElement("a");
    moreLink.href = href;
    moreLink.setAttribute("aria-label", label);
    moreLink.title = label;

    const icon = document.createElement("i");
    icon.className = "fa-solid fa-square-arrow-up-right project-card-more-icon";
    icon.setAttribute("aria-hidden", "true");

    moreLink.appendChild(icon);
    moreCard.appendChild(moreLink);

    return moreCard;
}

function renderCards(container, projects, technologies, areas, featuredId) {
    projects.forEach(project => {
        const card = createProjectCard(project, technologies, areas);

        if (project.id === featuredId) {
            card.classList.add("project-card-featured");
        }

        container.appendChild(card);
    });
}

function renderSkillsOverview(container, selection, skills, areas) {
    [...areas]
        .sort((a, b) => a.order - b.order)
        .flatMap(area =>
            (selection[area.id] ?? [])
                .map(id => skills.find(skill => skill.id === id))
                .filter(Boolean)
                .map(skill => ({ skill, area: areas.find(item => item.id === skill.area) ?? area }))
        )
        .slice(0, HOME_SKILL_COUNT)
        .forEach(({ skill, area }) => {
            container.appendChild(createSkillCard(skill, { area, label: getSkillLabel(skill, area) }));
        });

    container.appendChild(createMoreCard("skills.html", "Explore all skills", "skill-card"));
}

async function initializeHome() {
    const siteContent = await loadSiteContent();

    const featuredProjectIds = [
        siteContent.featuredProjects.main,
        ...siteContent.featuredProjects.secondary
    ];

    const [featuredProjects, sideProjects, technologies, areas, skills, experience] = await Promise.all([
        Promise.all(featuredProjectIds.map(id => loadProject(id))),
        Promise.all(siteContent.sideProjects.map(id => loadProject(id))),
        loadTechnologies(),
        loadAreas(),
        loadSkills(),
        loadExperience()
    ]);

    const projectsContainer = document.querySelector(".projects-container");
    renderCards(projectsContainer, featuredProjects, technologies, areas, siteContent.featuredProjects.main);
    projectsContainer.appendChild(createMoreCard("projects.html", "View all projects"));

    const sideProjectsContainer = document.querySelector(".side-projects-container");
    renderCards(sideProjectsContainer, sideProjects, technologies, areas, siteContent.sideProjects[0]);
    sideProjectsContainer.appendChild(createMoreCard("side-projects.html", "View all side projects"));

    renderSkillsOverview(
        document.querySelector(".skills-overview"),
        siteContent.skills,
        skills,
        areas
    );

    document
        .querySelector(".experience-container")
        .appendChild(createExperienceTimeline(experience, areas));

    renderGame(siteContent.game);
}

function renderGame(game) {
    if (!game?.src || game.enabled === false) {
        return;
    }

    const section = document.querySelector(".game-section");
    section.querySelector(".game-section-title").textContent = game.title;
    section.querySelector(".game-container").appendChild(createGameEmbed(game));
    section.hidden = false;
}

initializeHome();
