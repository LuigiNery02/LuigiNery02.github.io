import { isSafeUrl } from "./rich-text.js";

export function isProjectPlayable(project) {
    return (project.playLinks ?? []).some(link => isSafeUrl(link.href));
}

export function getProjectAreas(project) {
    return [
        ...new Set(
            project.details.contributions.map(
                contribution => contribution.primaryArea
            )
        )
    ];
}

export function getContributionSkills(contribution) {
    return [
        ...new Set([
            ...(contribution.skills ?? []),
            ...(contribution.tabs ?? []).flatMap(tab => tab.skills ?? [])
        ])
    ];
}

export function getTabSkills(tab, contribution) {
    return tab.skills?.length > 0 ? tab.skills : (contribution.skills ?? []);
}

export function getProjectSkills(project) {
    return [
        ...new Set(
            project.details.contributions.flatMap(getContributionSkills)
        )
    ];
}
