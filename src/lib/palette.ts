/**
 * Chart colours: the validated reference palette (dataviz skill, light mode), in fixed order.
 * Each department keeps its colour on every chart, so a reader who learns "Telesales is blue"
 * isn't misled elsewhere. Text never uses these colours.
 */
export const SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'] as const

export const DEPARTMENT_COLOR: Record<string, string> = {
  telesales: SERIES[0],
  land_sourcing: SERIES[1],
  sales: SERIES[2],
  management: SERIES[3],
  projects: SERIES[4],
  architecture: SERIES[6],
  customer_support: SERIES[5],
  finance: SERIES[7],
}

/** Recessive chart chrome. */
export const GRID = '#e8edf2'
export const AXIS = '#7b8794'
