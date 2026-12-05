export type CourseKey = 'RGIS803' | 'RGIS804';
export type DegreeKey = 'M.Sc.' | 'M.Tech.';

export interface DegreeOption {
  key: DegreeKey;
  shortLabel: string;
  fullLabel: string;
}

export const DEGREE_OPTIONS: DegreeOption[] = [
  {
    key: 'M.Sc.',
    shortLabel: 'M.Sc.',
    fullLabel: 'M.Sc. Remote Sensing and GIS (Second Year, Third Semester)',
  },
  {
    key: 'M.Tech.',
    shortLabel: 'M.Tech.',
    fullLabel: 'M.Tech. Remote Sensing and GIS (Second Year, Third Semester)',
  },
];

export const DEFAULT_DEGREE = DEGREE_OPTIONS[0].fullLabel;

export interface CourseInfo {
  key: CourseKey;
  code: string;
  title: string;
  fullLabel: string;
  degree: string;
  centre: string;
  submittedToName: string;
  submittedToRole: string;
}

export interface AssignmentTopic {
  id: string;
  course: CourseKey;
  group: string;
  shortTitle: string;
  title: string;
  studyArea: string;
  date: string;
  pdfFile: string;
  docxFile: string;
}

export const UNIVERSITY = {
  name: 'Sam Higginbottom University of Agriculture, Technology and Sciences (SHUATS)',
  address: 'Prayagraj - 211007, Uttar Pradesh, India',
  centre: 'Centre for Geospatial Technologies',
  degree: 'M.Sc. Remote Sensing and GIS (Second Year, Third Semester)',
};

export const COURSES: Record<CourseKey, CourseInfo> = {
  RGIS803: {
    key: 'RGIS803',
    code: 'RGIS: 803',
    title: 'Hyperspectral Remote Sensing',
    fullLabel: 'RGIS: 803 — Hyperspectral Remote Sensing',
    degree: UNIVERSITY.degree,
    centre: UNIVERSITY.centre,
    submittedToName: 'Dr. Akash Pal',
    submittedToRole: 'Course Instructor, Centre for Geospatial Technologies',
  },
  RGIS804: {
    key: 'RGIS804',
    code: 'RGIS: 804',
    title: 'Microwave Remote Sensing',
    fullLabel: 'RGIS: 804 — Microwave Remote Sensing',
    degree: UNIVERSITY.degree,
    centre: UNIVERSITY.centre,
    submittedToName: 'Dr. Mukesh Kumar',
    submittedToRole: 'Associate Professor, GeoTech Centre',
  },
};

export const ASSIGNMENTS: AssignmentTopic[] = [
  // RGIS 804 — Microwave Remote Sensing
  {
    id: 'rgis804-lulc',
    course: 'RGIS804',
    group: 'Final Practical',
    shortTitle: 'SAR-Based LULC Classification (Gonda)',
    title: 'SAR-Based Land Cover Classification with Sentinel-1 GRD Products',
    studyArea: 'Gonda District, Uttar Pradesh, India (2026)',
    date: 'December 2026',
    pdfFile: 'assignments/FINAL_SAR_LULC_Gonda_Manual.pdf',
    docxFile: 'assignments-docx/FINAL_SAR_LULC_Gonda_Manual.docx',
  },
  {
    id: 'rgis804-flood',
    course: 'RGIS804',
    group: 'Final Report',
    shortTitle: 'Sentinel-1D Flood Mapping (Manorama)',
    title: 'Multi-Temporal Flood Mapping and Change Detection Along the Manorama River Corridor Using Sentinel-1 SAR',
    studyArea: 'Gonda–Manorama–Block Monsoon 2026',
    date: 'December 2026',
    pdfFile: 'assignments/FINAL_Sentinel1_Flood_Mapping_Gonda_Report.pdf',
    docxFile: 'assignments-docx/FINAL_Sentinel1_Flood_Mapping_Gonda_Report.docx',
  },
  // RGIS 803 — Hyperspectral Remote Sensing (1A2)
  {
    id: 'rgis803-1a2-mineral',
    course: 'RGIS803',
    group: '1A2 — Literature Review',
    shortTitle: 'Theme 1: Mineral Mapping & Alteration',
    title: 'Hyperspectral Mineral Mapping and Hydrothermal Alteration Zonation: Literature Review, Algorithmic Synthesis, and Cross-Sensor Research Framework',
    studyArea: 'Multi-Site Benchmark Review (Spectral Physics 0.4–2.5 µm)',
    date: 'December 2026',
    pdfFile: 'assignments/01_Mineral_Mapping_Review.pdf',
    docxFile: 'assignments-docx/01_Mineral_Mapping_Review.docx',
  },
  {
    id: 'rgis803-1a2-crop',
    course: 'RGIS803',
    group: '1A2 — Literature Review',
    shortTitle: 'Theme 2: Crop Trait Retrieval',
    title: 'Hyperspectral Crop Trait Retrieval: Radiative Transfer Physics, Hybrid Machine Learning, and Operational Pathways',
    studyArea: 'Multi-Site Benchmark Review (PRISMA, EnMAP, HyPlant-DUAL, AVIRIS-NG)',
    date: 'December 2026',
    pdfFile: 'assignments/02_Crop_Trait_Retrieval_Review.pdf',
    docxFile: 'assignments-docx/02_Crop_Trait_Retrieval_Review.docx',
  },
  {
    id: 'rgis803-1a2-soc',
    course: 'RGIS803',
    group: '1A2 — Literature Review',
    shortTitle: 'Theme 3: Soil Organic Carbon (SOC)',
    title: 'Hyperspectral Prediction and Digital Mapping of Soil Organic Carbon: Spectral Physics, 2019–2025 Benchmarks, and Moisture-Aware Transfer Learning',
    studyArea: 'Multi-Site Benchmark Review (VNIR–SWIR 400–2500 nm)',
    date: 'December 2026',
    pdfFile: 'assignments/03_Soil_Organic_Carbon_Review.pdf',
    docxFile: 'assignments-docx/03_Soil_Organic_Carbon_Review.docx',
  },
  {
    id: 'rgis803-1a2-methane',
    course: 'RGIS803',
    group: '1A2 — Literature Review',
    shortTitle: 'Theme 4: Methane Plume Detection',
    title: 'Hyperspectral Methane Plume Detection and Flux Quantification: SWIR Matched Filtering, Deep Segmentation, and Clutter Mitigation',
    studyArea: 'Multi-Site Benchmark Review (PRISMA, EMIT, EnMAP, AVIRIS-NG)',
    date: 'December 2026',
    pdfFile: 'assignments/04_Methane_Plume_Detection_Review.pdf',
    docxFile: 'assignments-docx/04_Methane_Plume_Detection_Review.docx',
  },
  // RGIS 803 — Hyperspectral Remote Sensing (2A2)
  {
    id: 'rgis803-2a2-topic1',
    course: 'RGIS803',
    group: '2A2 — Conceptual Foundations',
    shortTitle: 'Topic 1: Imaging Modes & Data Cube',
    title: 'Panchromatic, Multispectral, and Hyperspectral Imaging Modes and the Architecture of the Hyperspectral Data Cube',
    studyArea: 'Conceptual Foundations & Three-Dimensional Cube Representation',
    date: 'December 2026',
    pdfFile: 'assignments/Topic_1_Imaging_Modes_and_Data_Cube.pdf',
    docxFile: 'assignments-docx/Topic_1_Imaging_Modes_and_Data_Cube.docx',
  },
  {
    id: 'rgis803-2a2-topic2',
    course: 'RGIS803',
    group: '2A2 — Conceptual Foundations',
    shortTitle: 'Topic 2: Absorption Features & Physics',
    title: 'Physical Mechanisms of Spectral Absorption Features in the VNIR–SWIR Domain: Electronic and Vibrational Spectroscopy',
    studyArea: 'Electronic & Vibrational Spectroscopy (400–2500 nm)',
    date: 'December 2026',
    pdfFile: 'assignments/Topic_2_Absorption_Features_and_Physics.pdf',
    docxFile: 'assignments-docx/Topic_2_Absorption_Features_and_Physics.docx',
  },
  {
    id: 'rgis803-2a2-topic3',
    course: 'RGIS803',
    group: '2A2 — Conceptual Foundations',
    shortTitle: 'Topic 3: Multispectral vs. Hyperspectral',
    title: 'Multispectral versus Hyperspectral Remote Sensing: Spectral Resolution, Identification Power, Algorithmic Complexity, and Data Availability',
    studyArea: 'Systematic Multi-Criteria Comparison',
    date: 'December 2026',
    pdfFile: 'assignments/Topic_3_Multispectral_vs_Hyperspectral.pdf',
    docxFile: 'assignments-docx/Topic_3_Multispectral_vs_Hyperspectral.docx',
  },
  {
    id: 'rgis803-2a2-topic4',
    course: 'RGIS803',
    group: '2A2 — Conceptual Foundations',
    shortTitle: 'Topic 4: Sensor Selection (Clay Alteration)',
    title: 'Sensor Selection and End-to-End Processing Architecture for Mapping Hydrothermal Clay Alteration Zones',
    studyArea: 'Hydrothermal Clay Alteration Zones (VNIR–SWIR)',
    date: 'December 2026',
    pdfFile: 'assignments/Topic_4_Sensor_Selection_Clay_Alteration.pdf',
    docxFile: 'assignments-docx/Topic_4_Sensor_Selection_Clay_Alteration.docx',
  },
];

export const COURSE_ORDER: CourseKey[] = ['RGIS803', 'RGIS804'];

export function assignmentsFor(course: CourseKey): AssignmentTopic[] {
  return ASSIGNMENTS.filter((a) => a.course === course);
}

/** "2026-12-05" -> "5 December 2026"; blank falls back to the assignment month. */
export function formatDate(value: string, fallback: string): string {
  if (!value) return fallback;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return fallback;
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${day} ${months[month - 1]} ${year}`;
}

/** Resolve a public asset against Vite's base so GitHub Pages sub-paths work. */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`;
}
