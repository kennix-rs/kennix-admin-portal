/** The admin API's shapes (camelCase JSON from kennix-backend `/api/v1/admin/`). */

export interface EnumValue { code: string; label: string }

export type DepartmentCode = 'telesales' | 'land_sourcing' | 'sales' | 'architecture' | 'projects' | 'customer_support' | 'finance' | 'management'
export type RoleCode = 'executive' | 'senior_executive' | 'team_lead' | 'manager' | 'admin'

export interface Membership {
  id: string
  department: EnumValue
  role: EnumValue
  title: string
  teamName: string
  manager: { membershipId: string; userId: string; name: string } | null
  capabilities: string[]
}

export interface Account {
  id: string
  email: string
  name: string
  initials: string
  phone: string
  isActive: boolean
  lastLogin: string | null
  createdAt: string
  memberships: Membership[]
  /** Departments where the person takes round-robin work. */
  roundRobin: string[]
}

export interface SessionUser {
  user: { id: string; email: string; name: string; initials: string; phone: string }
  memberships: Membership[]
}

export interface RoleInput {
  department: DepartmentCode
  role: RoleCode
  title?: string
  teamName?: string
  managerId?: string | null
}

export interface NewAccount { email: string; name: string; phone?: string; password?: string; role: RoleInput }

export interface AccountEvent { id: string; action: EnumValue; detail: string; actorName: string; createdAt: string }

export interface ManagerOption { id: string; userId: string; name: string; title: string; department: EnumValue; role: EnumValue }

export interface Overview {
  generatedAt: string
  accounts: {
    total: number; active: number; inactive: number; signedInLast7Days: number; neverSignedIn: number
    byDepartment: { department: EnumValue; count: number }[]
    byRole: { role: EnumValue; count: number }[]
  }
  journeys: { total: number; createdLast30Days: number; bySource: { source: EnumValue; count: number }[] }
  funnel: { key: string; label: string; count: number; percentOfCaptured: number }[]
  weekly: { weekStart: string; leads: number; calls: number; sentToSales: number; landIdentified: number }[]
  portals: {
    telesales: { openLeads: number; interested: number; overdueFollowUps: number; people: number }
    landSourcing: { openRequests: number; landIdentified: number; activeAgents: number; people: number }
    sales: { received: number; upcomingMeetings: number; sentBack: number; people: number }
  }
}

export interface TeamMember {
  userId: string; name: string; initials: string; email: string; isActive: boolean
  role: EnumValue; title: string; teamName: string; manager: string | null; lastLogin: string | null
}

export interface TelesalesStats {
  buckets: { key: string; label: string; count: number }[]
  calls: { total: number; last30Days: number; connectRatePercent: number; byDisposition: { disposition: EnumValue; count: number }[] }
  followUps: { open: number; overdue: number; completed: number; compliancePercent: number }
  sources: { source: EnumValue; leads: number; sentToSales: number; conversionPercent: number }[]
  lostReasons: { reason: string; count: number }[]
  team: (TeamMember & {
    inRoundRobin: boolean; leads: number; new: number; followUp: number; interested: number; sentToSales: number; dead: number
    callsLast30Days: number; openFollowUps: number; overdueFollowUps: number
  })[]
}

export interface LandSourcingStats {
  statuses: { status: EnumValue; count: number }[]
  total: number
  open: number
  averageDaysToLand: number | null
  openAgeing: { label: string; count: number }[]
  agents: { total: number; active: number; bySource: { source: EnumValue; count: number }[]; byLandType: { landType: EnumValue; count: number }[] }
  outreach: { outcome: EnumValue; count: number }[]
  options: { status: EnumValue; count: number }[]
  team: (TeamMember & { inRoundRobin: boolean; assigned: number; open: number; landIdentified: number; outreach: number })[]
}

export interface SalesStats {
  received: number
  byQueue: { queue: EnumValue; count: number }[]
  meetings: { upcoming: number; past: number }
  land: { waiting: number; identified: number }
  sentBack: { journeyId: string; customer: string; at: string | null; by: string; reason: string }[]
  weeklyReceived: { weekStart: string; count: number }[]
  recent: { journeyId: string; customer: string; queue: string; sentAt: string; meetingAt: string | null; landStatus: string | null; sentBack: boolean }[]
  team: TeamMember[]
  pipelineAvailable: boolean
}

export interface ActivityItem {
  kind: 'journey' | 'account'
  at: string
  department: EnumValue | null
  type: string
  description: string
  actor: string
  subject: string
}

export const DEPARTMENTS: { code: DepartmentCode; label: string }[] = [
  { code: 'telesales', label: 'Telesales' },
  { code: 'land_sourcing', label: 'Land Sourcing' },
  { code: 'sales', label: 'Sales' },
  { code: 'architecture', label: 'Architecture' },
  { code: 'projects', label: 'Project Management' },
  { code: 'customer_support', label: 'Customer Support' },
  { code: 'finance', label: 'Finance' },
  { code: 'management', label: 'Management' },
]

export const ROLES: { code: RoleCode; label: string }[] = [
  { code: 'executive', label: 'Executive' },
  { code: 'senior_executive', label: 'Senior Executive' },
  { code: 'team_lead', label: 'Team Lead' },
  { code: 'manager', label: 'Manager' },
  { code: 'admin', label: 'Admin' },
]

/** Management has two roles: Manager (leadership, sees everything) and Admin (super admin). */
export function rolesFor(department: DepartmentCode) {
  return department === 'management' ? ROLES.filter(role => role.code === 'manager' || role.code === 'admin') : ROLES.filter(role => role.code !== 'admin')
}

export interface LabelCount { label: string; count: number }

export interface ArchitectureStats {
  estimates: { total: number; byStage: LabelCount[] }
  projects: { total: number; active: number; byGroup: LabelCount[]; byPhase: LabelCount[] }
  waitingSignOff: { journeyId: string; customer: string; architect: string; checkpoint: string; requestedAt: string }[]
  stopped: { journeyId: string; customer: string; architect: string; reason: string }[]
  quotationOutside: { journeyId: string; customer: string; architect: string; percent: number }[]
  initialPayment: { due: number; received: number }
  weekly: { weekStart: string; estimates: number; projects: number }[]
  team: (TeamMember & { estimatesOpen: number; projectsActive: number; handedOver: number; waitingSignOff: number })[]
}

export interface ProjectManagementStats {
  total: number
  incoming: number
  byGroup: LabelCount[]
  byConstructionStage: LabelCount[]
  byStatus: LabelCount[]
  money: { contractValue: number; received: number; pending: number; balance: number }
  quality: { openNcrs: number; openSnags: number; openEscalations: number; pendingChanges: number; openServiceRequests: number }
  attention: { journeyId: string; customer: string; projectManager: string; status: string; reasons: string[] }[]
  team: (TeamMember & { projects: number; inConstruction: number; openNcrs: number; openSnags: number })[]
}

export interface CustomerSupportStats {
  customers: number
  welcomeCallsDue: number
  tickets: { total: number; open: number; breached: number; approaching: number; reopened: number }
  byStatus: LabelCount[]
  byPriority: LabelCount[]
  byDepartment: LabelCount[]
  bySource: LabelCount[]
  escalations: { number: string; customer: string; subject: string; level: number; status: string; owner: string }[]
  satisfaction: { responses: number; average: number | null; labels: string[]; byRating: number[] }
  averageDaysToResolve: number | null
  followUps: { open: number; overdue: number }
  weeklyOpened: { weekStart: string; count: number }[]
  team: (TeamMember & { customers: number; openTickets: number; breached: number; overdueFollowUps: number })[]
}

/** A discount request (CRM corrections 2, item 16), as kept on the Sales lead. */
export interface Discount {
  id: string
  kind: 'package' | 'commission'
  type: 'percent' | 'amount'
  value: number
  reason: string
  department: string
  team: string
  requestedById: string
  requestedBy: string
  requestedAt: string
  status: 'Pending' | 'Approved' | 'Rejected'
  decidedBy?: string
  decidedAt?: string
  note?: string
}

export interface Price {
  package: string
  rate: number
  area: number
  base: number
  packageDiscount: number
  packageCost: number
  commissionPercent: number
  commission: number
  commissionDiscount: number
  commissionNet: number
  total: number
}

/** One request the super admin can decide, with the price as it stands (without it). */
export interface PendingDiscount {
  journeyId: string
  customer: string
  stage: string
  price: Price | null
  discount: Discount
}
