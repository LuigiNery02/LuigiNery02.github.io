import {
    loadProjects,
    loadTechnologies,
    loadAreas,
    loadPlatforms,
    loadSkillDefinitions,
    loadStores,
    loadGenres
} from "../systems/data-loader.js";
import { getProjectAreas, getProjectSkills, isProjectPlayable } from "../systems/project-data.js";
import { createProjectCard } from "../components/project-card.js";
import { createProjectFilter } from "../components/project-filter.js";
import "../components/navigation.js";
import "../systems/particles.js";
import "../systems/image-fallback.js";

function buildOptions(projects, getValues, source) {
    const counts = new Map();

    projects.forEach(project => {
        new Set(getValues(project)).forEach(value => {
            counts.set(value, (counts.get(value) ?? 0) + 1);
        });
    });

    if (!source) {
        return [...counts.keys()].sort().map(id => ({
            id,
            name: (id.charAt(0).toUpperCase() + id.slice(1)).replace(/-/g, " "),
            count: counts.get(id)
        }));
    }

    return source
        .filter(item => counts.has(item.id))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map(item => ({
            id: item.id,
            name: item.name,
            area: item.area,
            count: counts.get(item.id)
        }));
}

function buildSections(options, areas) {
    return [...areas]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map(area => ({
            id: area.id,
            name: area.name,
            color: area.color,
            options: options.filter(option => option.area === area.id)
        }))
        .filter(section => section.options.length > 0);
}

function matchesSelection(project, criteria, selection) {
    return criteria.every(criterion => {
        const selected = selection.get(criterion.key);

        if (!selected || selected.size === 0) {
            return true;
        }

        return criterion.getValues(project).some(value => selected.has(value));
    });
}

async function initializeProjectsPage() {
    const grid = document.querySelector(".projects-grid");
    const emptyMessage = document.querySelector(".projects-empty");
    const collection = grid.dataset.collection;

    const [projects, technologies, areas, platforms, skillDefinitions, stores, genres] = await Promise.all([
        loadProjects(collection),
        loadTechnologies(),
        loadAreas(),
        loadPlatforms(),
        loadSkillDefinitions(),
        loadStores(),
        loadGenres()
    ]);

    projects.sort((a, b) => a.order - b.order);

    const years = [...new Set(projects.map(project => String(project.general.year)).filter(Boolean))]
        .sort((a, b) => Number(b) - Number(a))
        .map((year, index) => ({ id: year, name: year, order: index }));

    const criteria = [
        {
            key: "year",
            label: "Year",
            source: years,
            getValues: project => [String(project.general.year)]
        },
        {
            key: "area",
            label: "Area",
            source: areas,
            getValues: project => getProjectAreas(project)
        },
        {
            key: "skill",
            label: "Skill",
            source: skillDefinitions,
            groupByArea: true,
            getValues: project => getProjectSkills(project)
        },
        {
            key: "technology",
            label: "Technology",
            source: technologies,
            groupByArea: true,
            getValues: project => project.general.technologies
        },
        {
            key: "type",
            label: "Type",
            source: null,
            getValues: project => [project.classification.type]
        },
        {
            key: "genre",
            label: "Genre",
            source: genres,
            getValues: project => project.general.genres ?? []
        },
        {
            key: "status",
            label: "Status",
            source: null,
            getValues: project => [project.general.status].filter(Boolean)
        },
        {
            key: "availability",
            label: "Availability",
            source: [{ id: "playable", name: "Playable" }],
            getValues: project => isProjectPlayable(project) ? ["playable"] : []
        },
        {
            key: "platform",
            label: "Platform",
            source: platforms,
            getValues: project => project.general.platforms
        },
        {
            key: "store",
            label: "Published On",
            source: stores,
            getValues: project => (project.playLinks ?? []).map(link => link.store).filter(Boolean)
        }
    ];

    const groups = criteria
        .map(criterion => {
            const options = buildOptions(projects, criterion.getValues, criterion.source);
            const sections = criterion.groupByArea ? buildSections(options, areas) : null;
            const groupedIds = new Set((sections ?? []).flatMap(section => section.options.map(option => option.id)));

            return {
                key: criterion.key,
                label: criterion.label,
                options: sections ? options.filter(option => !groupedIds.has(option.id)) : options,
                sections
            };
        })
        .filter(group => group.options.length > 0 || (group.sections?.length ?? 0) > 0);

    const entries = projects.map(project => {
        const card = createProjectCard(project, technologies, areas);
        grid.appendChild(card);
        return { project, card };
    });

    const filter = createProjectFilter(groups, selection => {
        let visibleCount = 0;

        entries.forEach(({ project, card }) => {
            const visible = matchesSelection(project, criteria, selection);
            card.hidden = !visible;

            if (visible) {
                visibleCount++;
            }
        });

        emptyMessage.hidden = visibleCount > 0;
    });

    document.querySelector(".projects-sidebar").appendChild(filter);
}

initializeProjectsPage();
