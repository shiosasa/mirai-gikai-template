import {
  PLENARY_ONLY_MEETING_TYPES,
  STANDARD_MEETING_TYPES,
} from "@mirai-gikai/shared/meetings/meeting-type";

export interface MeetingTypeOption {
  value: string;
  label: string;
}

export function getDefaultMeetingType(
  plenaryOnly: boolean,
  currentType?: string | null
): string {
  if (currentType) return currentType;
  return plenaryOnly ? "定例会" : "本会議";
}

export function buildMeetingTypeFormOptions(
  plenaryOnly: boolean,
  currentType?: string | null
): MeetingTypeOption[] {
  const baseTypes: string[] = plenaryOnly
    ? [...PLENARY_ONLY_MEETING_TYPES]
    : [...STANDARD_MEETING_TYPES];
  const types =
    currentType && !baseTypes.includes(currentType)
      ? [...baseTypes, currentType]
      : baseTypes;
  return types.map((type) => ({ value: type, label: type }));
}

export function buildMeetingTypeFilterOptions(
  plenaryOnly: boolean,
  selectedType?: string
): MeetingTypeOption[] {
  const base: MeetingTypeOption[] = plenaryOnly
    ? [
        { value: "", label: "すべて" },
        { value: "定例会", label: "定例会" },
        { value: "臨時会", label: "臨時会" },
        { value: "本会議", label: "本会議（旧区分）" },
      ]
    : [
        { value: "", label: "すべて" },
        { value: "本会議", label: "本会議" },
        { value: "委員会", label: "委員会" },
      ];
  if (selectedType && !base.some((option) => option.value === selectedType)) {
    return [...base, { value: selectedType, label: selectedType }];
  }
  return base;
}
