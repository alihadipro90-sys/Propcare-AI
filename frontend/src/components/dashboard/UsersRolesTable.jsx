import { Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'

export function UsersRolesTable({ users }) {
  const list = Array.isArray(users) ? users : []
  return (
    <Card className='border-slate-200'>
      <CardHeader className='flex-row items-center justify-between py-3.5'>
        <div className='flex items-center gap-2'>
          <Users className='h-4 w-4 text-[#0284C7]' />
          <CardTitle>Users &amp; Roles Directory (Landlords &amp; Tenants)</CardTitle>
          <Badge variant='default'>{list.length}</Badge>
        </div>
      </CardHeader>
      <div className='table-scroll-region'>
        <table className='ops-table text-left text-xs'>
          <thead>
            <tr className='border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase'>
              <th className='px-4 py-2.5'>User ID</th>
              <th className='px-4 py-2.5'>Full Name</th>
              <th className='px-4 py-2.5'>Role</th>
              <th className='px-4 py-2.5'>Phone Number</th>
              <th className='px-4 py-2.5'>Email</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-slate-100'>
            {list.length === 0 ? (
              <tr><td colSpan={5} className='px-4 py-8 text-center text-xs text-slate-500'>No users found in database.</td></tr>
            ) : list.map((u) => {
              const roleLower = String(u.role || 'tenant').toLowerCase()
              const badgeVariant = roleLower === 'landlord' ? 'info' : (roleLower === 'contractor' ? 'warning' : 'success')
              return (
                <tr key={u.user_id} className='hover:bg-[#F4F7FB]/60'>
                  <td className='px-4 py-3 font-mono font-medium text-[#0B1E4D]'>#{u.user_id}</td>
                  <td className='px-4 py-3 font-medium text-slate-900'>{u.full_name}</td>
                  <td className='px-4 py-3'><Badge variant={badgeVariant}>{String(u.role || '').toUpperCase()}</Badge></td>
                  <td className='px-4 py-3 font-mono text-slate-700'>{u.phone_number ? `+${u.phone_number}` : '-'}</td>
                  <td className='px-4 py-3 text-slate-600'>{u.email || '-'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
