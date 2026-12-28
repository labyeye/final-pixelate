export const TEMPLATES: Record<string, { label: string; steps: [title: string, weight: number][] }> = {
  "full-stack": { label: "Full Stack", steps: [["Frontend", 35], ["Backend", 40], ["Testing & delivery", 25]] },
  video: { label: "Video Editing", steps: [["Script & shoot", 35], ["Editing", 45], ["Changes & delivery", 20]] },
  marketing: { label: "Digital Marketing", steps: [["Planning", 20], ["Content & campaigns", 55], ["Reporting", 25]] },
};

export const TEMPLATE_OPTIONS = Object.entries(TEMPLATES).map(([value, t]) => ({ value, label: t.label }));
