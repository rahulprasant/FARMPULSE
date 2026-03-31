const pickFirstString = (item: Record<string, unknown> | undefined, keys: string[]): string | undefined => {
  if (!item) return undefined;
  for (const key of keys) {
    const candidate = item[key];
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }
  return undefined;
};

const ensureArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  return [];
};

const normalizeVillages = (taluk: Record<string, unknown> | undefined): string[] => {
  if (!taluk) return [];
  const rawVillages = ensureArray(
    taluk.villages ?? taluk.villageList ?? taluk.village ?? taluk.adminVillages ?? taluk.villageDetails
  );

  const normalized = rawVillages
    .map((entry) => {
      if (typeof entry === "string") return entry.trim();
      return pickFirstString(entry as Record<string, unknown>, ["villageName", "name", "label"]);
    })
    .filter((candidate): candidate is string => Boolean(candidate));

  return Array.from(new Set(normalized));
};

const normalizeTaluk = (taluk: Record<string, unknown>): NormalizedTaluk | null => {
  const name = pickFirstString(taluk, ["talukName", "name", "label"]);
  if (!name) return null;
  const villages = normalizeVillages(taluk);
  return {
    name,
    code: pickFirstString(taluk, ["talukCode", "code"]),
    villages,
  };
};

const normalizeDistrict = (district: Record<string, unknown>): NormalizedDistrict | null => {
  const name = pickFirstString(district, ["districtName", "name", "label"]);
  if (!name) return null;
  const rawTaluks = ensureArray(district.taluks ?? district.talukList ?? district.adminTaluks ?? district.villages ?? []);
  const taluks = rawTaluks
    .map((entry) => {
      if (typeof entry === "string") {
        return { name: entry, code: undefined, villages: [] } as UnknownTaluk;
      }
      return normalizeTaluk(entry as Record<string, unknown>);
    })
    .filter((taluk): taluk is NormalizedTaluk => Boolean(taluk));

  return {
    name,
    code: pickFirstString(district, ["districtCode", "code"]),
    taluks,
  };
};

const normalizeState = (state: Record<string, unknown>): NormalizedState | null => {
  const name = pickFirstString(state, ["stateName", "name", "label"]);
  if (!name) return null;
  const rawDistricts = ensureArray(state.districts ?? state.districtList ?? state.adminDistricts ?? state.district ?? []);
  const districts = rawDistricts
    .map((entry) => {
      if (typeof entry === "string") {
        return { name: entry, code: undefined, taluks: [] } as UnknownDistrict;
      }
      return normalizeDistrict(entry as Record<string, unknown>);
    })
    .filter((district): district is NormalizedDistrict => Boolean(district));

  return {
    name,
    code: pickFirstString(state, ["stateCode", "code"]),
    districts,
  };
};

const getNormalizedQuery = (value: string | null | undefined): string | undefined => {
  if (!value) return undefined;
  const normalized = value.trim();
  return normalized ? normalized.toUpperCase() : undefined;
};

export interface NormalizedTaluk {
  name: string;
  code?: string;
  villages: string[];
}

interface UnknownTaluk {
  name: string;
  code?: string;
  villages: string[];
}

export interface NormalizedDistrict {
  name: string;
  code?: string;
  taluks: NormalizedTaluk[];
}

interface UnknownDistrict {
  name: string;
  code?: string;
  taluks: NormalizedTaluk[];
}

export interface NormalizedState {
  name: string;
  code?: string;
  districts: NormalizedDistrict[];
}

export interface NormalizedAdminDropdown {
  states: NormalizedState[];
}

export type AdminDropdownRaw = Record<string, unknown>;

export const normalizeAdminDropdown = (payload?: AdminDropdownRaw): NormalizedAdminDropdown | null => {
  if (!payload) return null;
  const rawStates = ensureArray(payload.states ?? payload.stateList ?? payload.data ?? []);
  const states = rawStates
    .map((entry) => {
      if (typeof entry === "string") {
        return { name: entry, code: undefined, districts: [] } as UnknownState;
      }
      return normalizeState(entry as Record<string, unknown>);
    })
    .filter((state): state is NormalizedState => {
      if (!state) return false;
      return state.districts.length > 0;
    });
  if (!states.length) return null;
  return { states };
};

interface UnknownState {
  name: string;
  code?: string;
  districts: NormalizedDistrict[];
}

export const findStateByCodeOrName = (
  normalized: NormalizedAdminDropdown | null,
  search: string | null | undefined
): NormalizedState | undefined => {
  if (!normalized || !search) return undefined;
  const normalizedQuery = getNormalizedQuery(search);
  if (!normalizedQuery) return undefined;
  return normalized.states.find((state) => {
    const codeMatch = state.code?.toUpperCase() === normalizedQuery;
    const nameMatch = state.name.toUpperCase().includes(normalizedQuery);
    return codeMatch || nameMatch;
  });
};

export const findDistrictByName = (
  state: NormalizedState | undefined | null,
  search: string | null | undefined
): NormalizedDistrict | undefined => {
  if (!state || !search) return undefined;
  const normalizedQuery = getNormalizedQuery(search);
  if (!normalizedQuery) return undefined;
  return state.districts.find((district) => {
    const codeMatch = district.code?.toUpperCase() === normalizedQuery;
    const nameMatch = district.name.toUpperCase().includes(normalizedQuery);
    return codeMatch || nameMatch;
  });
};

export const findTalukByName = (
  district: NormalizedDistrict | undefined | null,
  search: string | null | undefined
): NormalizedTaluk | undefined => {
  if (!district || !search) return undefined;
  const normalizedQuery = getNormalizedQuery(search);
  if (!normalizedQuery) return undefined;
  return district.taluks.find((taluk) => {
    const codeMatch = taluk.code?.toUpperCase() === normalizedQuery;
    const nameMatch = taluk.name.toUpperCase().includes(normalizedQuery);
    return codeMatch || nameMatch;
  });
};
