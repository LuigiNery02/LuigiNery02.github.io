import { loadProjects, loadTechnologies, loadSkillDefinitions } from "./data-loader.js";
import { getProjectSkills, getContributionSkills, getProjectAreas } from "./project-data.js";

function countSkillContributions(skillId, projects) {
    return projects.reduce(
        (total, project) => total + project.details.contributions
            .filter(contribution => getContributionSkills(contribution).includes(skillId))
            .length,
        0
    );
}

export function calculateProgress(projectCount, config) {
    const increase = Math.max(0, config.increasePerLevel ?? 0);
    let step = Math.max(1, config.initialProjects ?? 1);
    let nextStep = Math.max(1, config.baseProjectsPerLevel ?? 1);
    let level = 1;
    let levelStart = 0;

    while (projectCount >= levelStart + step) {
        levelStart += step;
        level++;
        step = nextStep;
        nextStep += increase;
    }

    return {
        level,
        projectCount,
        levelStart,
        nextLevelAt: levelStart + step,
        current: projectCount - levelStart,
        required: step,
        ratio: (projectCount - levelStart) / step
    };
}

function getUsage(project, itemId, kind) {
    const contributions = kind === "skill"
        ? project.details.contributions
            .filter(contribution => getContributionSkills(contribution).includes(itemId))
            .map(contribution => contribution.title)
        : [];

    return {
        id: project.id,
        title: project.title,
        cover: project.cover,
        year: project.general.year,
        order: project.order,
        collection: project.collection,
        contributions
    };
}

function createEntry(item, kind, area, usedIn) {
    const enabled = item.xp?.enabled === true;

    const entry = {
        id: item.id,
        kind,
        name: item.name,
        icon: item.icon ?? null,
        category: item.category ?? null,
        area,
        subarea: item.subarea ?? null,
        enabled,
        progress: null,
        projects: usedIn.map(project => getUsage(project, item.id, kind))
    };

    if (enabled) {
        entry.progress = calculateProgress(usedIn.length, item.xp);

        if (kind === "skill") {
            entry.progress.contributionCount = countSkillContributions(item.id, usedIn);
        }
    }

    return entry;
}

function buildEntries(items, kind, getProjectIds, projects) {
    return [...items]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .flatMap(item => {
            const usedIn = projects.filter(project => getProjectIds(project).includes(item.id));

            const extraEntries = (item.subareas ?? [])
                .filter(areaId => areaId !== item.area)
                .map(areaId => createEntry(
                    item,
                    kind,
                    areaId,
                    usedIn.filter(project => getProjectAreas(project).includes(areaId))
                ));

            return [createEntry(item, kind, item.area, usedIn), ...extraEntries];
        });
}

export function buildSkills(technologies, skillDefinitions, projects) {
    return [
        ...buildEntries(technologies, "technology", project => project.general.technologies, projects),
        ...buildEntries(skillDefinitions, "skill", getProjectSkills, projects)
    ];
}

export async function loadSkills() {
    const [technologies, skillDefinitions, projects, sideProjects] = await Promise.all([
        loadTechnologies(),
        loadSkillDefinitions(),
        loadProjects("projects"),
        loadProjects("side-projects")
    ]);

    return buildSkills(technologies, skillDefinitions, [
        ...projects.map(project => ({ ...project, collection: "projects" })),
        ...sideProjects.map(project => ({ ...project, collection: "side-projects" }))
    ]);
}
