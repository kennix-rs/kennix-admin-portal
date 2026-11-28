import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { relative } from '../lib/utils'
import type { TeamMember } from '../types'
import { RoleBadge } from './dashboard'
import { Avatar, Badge, EmptyState } from './ui'

const ROLE_ORDER = ['admin', 'manager', 'team_lead', 'senior_executive', 'executive']

export interface Column<T> { header: string; cell: (row: T) => ReactNode; align?: 'right' }

/** The people in a department with their workload; each name opens the account. */
export function TeamTable<T extends TeamMember>({ rows, columns, empty = 'No one in this team yet.' }: { rows: T[]; columns: Column<T>[]; empty?: string }) {
  if (!rows.length) return <EmptyState title="No team members" description={empty}/>
  return <div className="table-wrap"><table className="data-table">
    <thead><tr><th>Person</th><th>Role</th><th>Reports to</th>{columns.map(column => <th key={column.header} className={column.align === 'right' ? 'text-right' : ''}>{column.header}</th>)}<th>Last sign-in</th></tr></thead>
    <tbody>{[...rows].sort((a, b) => ROLE_ORDER.indexOf(a.role.code) - ROLE_ORDER.indexOf(b.role.code) || a.name.localeCompare(b.name)).map(row => <tr key={row.userId}>
      <td><Link to={`/accounts/${row.userId}`} className="person"><Avatar name={row.name} size="sm"/><div><strong>{row.name}</strong><span>{row.title}</span></div></Link></td>
      <td><RoleBadge code={row.role.code} label={row.role.label}/>{!row.isActive && <Badge tone="red" className="ml-1">Inactive</Badge>}</td>
      <td>{row.manager ?? '—'}</td>
      {columns.map(column => <td key={column.header} className={column.align === 'right' ? 'text-right tabular-nums' : ''}>{column.cell(row)}</td>)}
      <td className="whitespace-nowrap text-slate-500">{relative(row.lastLogin)}</td>
    </tr>)}</tbody>
  </table></div>
}
