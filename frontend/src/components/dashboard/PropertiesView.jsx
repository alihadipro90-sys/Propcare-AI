import { useState } from 'react'
import { Plus, WifiOff } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const INITIAL_FORM = {
  title: '',
  unit_number: '',
  city: 'Gujrat',
  address: '',
  monthly_rent_pkr: '',
}

export function PropertiesView({ properties, isLiveDb, onAddProperty }) {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(INITIAL_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [errorText, setErrorText] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.title.trim() || !form.unit_number.trim() || !form.monthly_rent_pkr) return
    setErrorText('')
    setSubmitting(true)
    try {
      await onAddProperty({
        title: form.title.trim(),
        unit_number: form.unit_number.trim(),
        city: form.city.trim(),
        address: form.address.trim() || '-',
        monthly_rent_pkr: Number(form.monthly_rent_pkr),
      })
      setForm(INITIAL_FORM)
      setShowForm(false)
    } catch (error) {
      setErrorText(error.message || 'Failed to save property.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="border-slate-200">
      <CardHeader className="flex-row items-center justify-between py-3.5">
        <div className="flex items-center gap-2">
          <CardTitle id="properties-table-title">Managed Properties</CardTitle>
          <Badge variant="default">{properties.length}</Badge>
        </div>
        <Button size="sm" onClick={() => setShowForm((prev) => !prev)} disabled={!isLiveDb}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Property
        </Button>
      </CardHeader>

      {showForm && (
        <CardContent className="border-b border-slate-100 bg-[#F4F7FB]/70">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            <input
              type="text"
              required
              placeholder="Property title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-sky-600 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Unit (e.g. Unit 4B)"
              value={form.unit_number}
              onChange={(e) => setForm({ ...form, unit_number: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-sky-600 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-sky-600 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-sky-600 focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="number"
                required
                min="0"
                placeholder="Rent PKR"
                value={form.monthly_rent_pkr}
                onChange={(e) => setForm({ ...form, monthly_rent_pkr: e.target.value })}
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-sky-600 focus:outline-none"
              />
              <Button type="submit" size="md" disabled={submitting}>
                {submitting ? 'Saving' : 'Save'}
              </Button>
            </div>
          </form>
          {errorText && <p className="mt-2 text-xs text-red-600">{errorText}</p>}
        </CardContent>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="properties-table-title"
        className="table-scroll-region"
      >
        <table className="ops-table text-left text-xs">
          <caption className="sr-only">Landlord managed properties</caption>
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              <th scope="col" className="px-4 py-2.5">ID</th>
              <th scope="col" className="px-4 py-2.5">Property</th>
              <th scope="col" className="px-4 py-2.5">Unit</th>
              <th scope="col" className="px-4 py-2.5">City</th>
              <th scope="col" className="px-4 py-2.5">Address</th>
              <th scope="col" className="px-4 py-2.5 text-right">Monthly Rent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {properties.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                  {!isLiveDb ? (
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Backend/database offline
                    </span>
                  ) : (
                    'No properties yet. Click Add Property or load sample data from Overview.'
                  )}
                </td>
              </tr>
            ) : (
              properties.map((prop) => (
                <tr key={prop.property_id} className="hover:bg-[#F4F7FB]/60">
                  <td
                    data-label="ID"
                    className="px-4 py-3 font-mono font-medium text-[#0B1E4D] tabular-nums"
                  >
                    #{prop.property_id}
                  </td>
                  <td data-label="Property" className="px-4 py-3 font-medium text-slate-900">
                    {prop.title}
                  </td>
                  <td data-label="Unit" className="px-4 py-3 text-slate-700">
                    {prop.unit_number}
                  </td>
                  <td data-label="City" className="px-4 py-3 text-slate-700">
                    {prop.city}
                  </td>
                  <td data-label="Address" className="px-4 py-3 text-slate-600">
                    {prop.address}
                  </td>
                  <td
                    data-label="Rent"
                    className="px-4 py-3 text-right font-semibold text-[#0B1E4D] tabular-nums"
                  >
                    PKR {Number(prop.monthly_rent_pkr).toLocaleString('en-PK')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
