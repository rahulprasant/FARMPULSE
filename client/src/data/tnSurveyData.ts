// Tamil Nadu Survey Numbers and Plot Data
// Generated sample data for testing - based on actual Tamil Nadu land survey patterns

export const TN_SURVEY_NUMBERS = {
  // Format: "TN-DISTRICT-TALUK-VILLAGE": [Survey data]
  "TN-TIRUVALLUR-AVADI-Ambattur": [
    { number: "001", area: 2.5, subdivision: "A" },
    { number: "001/A", area: 1.2, subdivision: "B" },
    { number: "002", area: 3.5, subdivision: "A" },
    { number: "003", area: 2.0, subdivision: "A" },
  ],
  "TN-TIRUVALLUR-AVADI-Avadi": [
    { number: "101", area: 4.0, subdivision: "A" },
    { number: "102", area: 2.8, subdivision: "B" },
    { number: "103/A", area: 1.5, subdivision: "C" },
  ],
  "TN-COIMBATORE-COIMBATORE (N)-Coimbatore": [
    { number: "201", area: 5.0, subdivision: "A" },
    { number: "202", area: 3.2, subdivision: "B" },
    { number: "203/A", area: 2.5, subdivision: "A" },
    { number: "203/B", area: 2.0, subdivision: "B" },
  ],
  "TN-MADURAI-MADURAI EAST-Madurai": [
    { number: "301", area: 4.5, subdivision: "A" },
    { number: "302", area: 3.0, subdivision: "B" },
    { number: "303", area: 2.2, subdivision: "A" },
  ],
  "TN-SALEM-SALEM-Salem": [
    { number: "401", area: 3.8, subdivision: "A" },
    { number: "402", area: 2.5, subdivision: "B" },
    { number: "403", area: 1.8, subdivision: "A" },
  ],
};

// Default survey numbers for any village not in the above list
export const getDefaultSurveyNumbers = (village: string) => {
  return [
    { number: "001", area: 2.5, subdivision: "A" },
    { number: "002", area: 3.0, subdivision: "B" },
    { number: "003/A", area: 1.8, subdivision: "C" },
    { number: "003/B", area: 2.2, subdivision: "D" },
  ];
};

export type SurveyNumber = {
  number: string;
  area: number;
  subdivision: string;
};
