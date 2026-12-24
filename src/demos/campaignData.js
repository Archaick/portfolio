// Demo data for the campaign site concept (CampaignSite.jsx). Fictional: the "Safer Cities
// Pledge" is not a real declaration, and these dates are made up. Population figures are
// rounded, in millions, and only used to show how the "share of world population" figure works.

export const PLEDGE = 'Safer Cities Pledge'
export const UN_MEMBERS = 193
export const WORLD_POP = 8100 // millions

// [country as named on the map, month signed 'YYYY-MM', population in millions]
export const SIGNED = [
  ['Ireland', '2022-11', 5.1], ['Norway', '2022-11', 5.5], ['Austria', '2022-11', 9.1], ['Belgium', '2022-11', 11.7],
  ['Germany', '2022-11', 84], ['France', '2022-11', 68], ['United Kingdom', '2022-11', 67], ['Netherlands', '2022-11', 17.8],
  ['Denmark', '2022-11', 5.9], ['Sweden', '2022-11', 10.5], ['Finland', '2022-11', 5.6], ['Switzerland', '2022-11', 8.8],
  ['Italy', '2022-11', 59], ['Spain', '2022-11', 48], ['Portugal', '2022-11', 10.4], ['Luxembourg', '2022-11', 0.7],
  ['New Zealand', '2022-11', 5.2], ['Japan', '2022-11', 124], ['Chile', '2022-11', 19.6], ['Mexico', '2022-11', 129],
  ['Costa Rica', '2022-11', 5.2], ['Canada', '2022-11', 40], ['Philippines', '2022-11', 117], ['Iceland', '2022-11', 0.4],
  ['United States of America', '2022-11', 335], ['Australia', '2022-11', 26.6], ['Greece', '2022-11', 10.4],
  ['South Korea', '2023-01', 51.7], ['Panama', '2023-02', 4.4], ['Uruguay', '2023-02', 3.4], ['Croatia', '2023-03', 3.8],
  ['Slovenia', '2023-03', 2.1], ['Czechia', '2023-04', 10.9], ['Bulgaria', '2023-05', 6.4], ['Ghana', '2023-06', 34],
  ['Senegal', '2023-06', 18], ['Lithuania', '2023-07', 2.8], ['Latvia', '2023-07', 1.9], ['Estonia', '2023-07', 1.4],
  ['Poland', '2023-09', 37.6], ['Slovakia', '2023-10', 5.4], ['Ecuador', '2023-11', 18], ['Malawi', '2023-12', 21],
  ['Timor-Leste', '2024-01', 1.4], ['Lebanon', '2024-02', 5.4], ['Palestine', '2024-02', 5.4], ['Jordan', '2024-03', 11.3],
  ['Sierra Leone', '2024-04', 8.8], ['Liberia', '2024-04', 5.4], ['Colombia', '2024-05', 52], ['Peru', '2024-06', 34],
  ['Romania', '2024-07', 19], ['Mozambique', '2024-08', 33], ['Benin', '2024-09', 13.7], ['Togo', '2024-09', 9],
  ['Nepal', '2024-11', 30], ['Cambodia', '2025-01', 17], ['Kenya', '2025-02', 55], ['Argentina', '2025-03', 46],
  ['Malaysia', '2025-05', 34], ['Fiji', '2025-06', 0.9], ['Tunisia', '2025-07', 12.4], ['Cyprus', '2025-08', 1.3],
  ['Bangladesh', '2025-10', 173], ['Indonesia', '2025-11', 278], ['Nigeria', '2026-01', 224], ['Sri Lanka', '2026-03', 22],
  ['Mongolia', '2026-04', 3.4], ['South Africa', '2026-06', 62], ['Thailand', '2026-08', 72], ['Papua New Guinea', '2026-10', 10.3],
  ["Côte d'Ivoire", '2026-11', 28],
]

// Cities with member groups of the campaign network (dots on the map).
export const MEMBERS = [
  ['Nairobi', [36.82, -1.29]], ['Lagos', [3.38, 6.52]], ['Accra', [-0.19, 5.6]], ['Jakarta', [106.85, -6.21]],
  ['Manila', [120.98, 14.6]], ['Beirut', [35.5, 33.89]], ['Amman', [35.93, 31.95]], ['Dhaka', [90.41, 23.81]],
  ['Kathmandu', [85.32, 27.72]], ['Bogotá', [-74.07, 4.71]], ['Mexico City', [-99.13, 19.43]], ['Geneva', [6.14, 46.2]],
  ['London', [-0.13, 51.51]], ['Phnom Penh', [104.92, 11.56]],
]

// The street explainer: three moments, three points each. Illustrative, not real cases.
// `wide` and `tall` are where the marker sits on the wide and the phone picture, in percent.
export const PHASES = [
  {
    id: 'moment',
    tab: 'The moment',
    points: [
      { wide: [53.1, 31.1], tall: [53.7, 37.8], title: 'The blast reaches far', text: 'Explosive weapons with wide-area effects damage everything around the target: the homes, the shops and everyone on the street.' },
      { wide: [19.9, 43.1], tall: [14.5, 45.5], title: 'Roofs and windows go first', text: 'Tin roofs and glass give way within seconds, so families several houses away lose their shelter too.' },
      { wide: [82.3, 42.8], tall: [88, 45.3], title: 'Power and water are cut', text: 'Cables and pipes along the street break, and services stop for the whole neighbourhood, not just one house.' },
    ],
  },
  {
    id: 'weeks',
    tab: 'Weeks after',
    points: [
      { wide: [85.5, 55.7], tall: [91.8, 53.7], title: 'The water stops', text: 'With pipes and pumps broken, families queue for water or buy it, and illness spreads faster.' },
      { wide: [37.6, 61.8], tall: [35.3, 57.6], title: 'Families leave', text: 'Many leave homes they can no longer live in, often more than once, and take only what they can carry.' },
      { wide: [72.5, 49.3], tall: [76.5, 49.6], title: 'The clinic is closed', text: 'Damaged or without power, the nearest clinic sends patients far away, just when more people need care.' },
    ],
  },
  {
    id: 'years',
    tab: 'Years after',
    points: [
      { wide: [63.9, 62.3], tall: [66.4, 58], title: 'Remnants in the ground', text: 'Unexploded items keep yards and fields closed until they are found and cleared.' },
      { wide: [47.6, 44.4], tall: [47.1, 46.4], title: 'Rebuilding is slow', text: 'Roofs are patched long before homes are rebuilt, and some families never come back.' },
      { wide: [90.7, 48.5], tall: [94, 49], title: 'Years of learning lost', text: 'When a school is damaged or used as a shelter, children can miss years of lessons.' },
    ],
  },
]
