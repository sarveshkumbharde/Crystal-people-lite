export const categories = {
  quality: "Output Quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
};
export const keys = Object.keys(categories) as (keyof typeof categories)[];
export const warning =
  "Fictional data only. Gemini may use submitted content for training. Omit personal and confidential details.";
