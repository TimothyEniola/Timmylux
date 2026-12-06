import nigeriaLocationData from "nigeria-state-lga-data";

const { getStatesData } = nigeriaLocationData;

export const NIGERIA_STATES = getStatesData()
  .map((state) => ({
    name: state.name,
    lgas: [...new Set(state.lgas)].sort((a, b) => a.localeCompare(b)),
    towns: [...new Set([state.capital, ...state.towns].filter(Boolean))].sort(
      (a, b) => a.localeCompare(b),
    ),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
