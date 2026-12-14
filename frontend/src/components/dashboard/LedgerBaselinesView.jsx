import { useState } from 'react'
import { AlertTriangle, Camera, CheckCircle2, Plus, Trash2, Upload, Wallet } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const RENT_STYLES = {
  PAID: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  UNPAID: 'border-red-200 bg-red-50 text-red-700',
}

function fileToCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxW = 800
        const scale = img.width > maxW ? maxW / img.width : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = () => resolve(String(reader.result))
      img.src = String(reader.result)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function LedgerBaselinesView({ properties, rentRecords, baselines, isLiveDb, onRentStatusChange, onAddRentRecord, onUploadInspection, onDeleteInspection }) {
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [rentError, setRentError] = useState('')
  const [form, setForm] = useState({ property_id: '', tenant_name: '', billing_month: 'December 2026', amount_pkr: '', status: 'PENDING' })
  const [inspPropertyId, setInspPropertyId] = useState('')
  const [inspType, setInspType] = useState('move_out')
  const [inspFile, setInspFile] = useState(null)
  const [uploadingInsp, setUploadingInsp] = useState(false)
  const [inspError, setInspError] = useState('')
  const [deletingBaselineId, setDeletingBaselineId] = useState(null)

  const propertyMap = new Map(properties.map((p) => [p.property_id, p]))
  const collectedPkr = rentRecords.filter((r) => r.status === 'PAID').reduce((sum, r) => sum + Number(r.amount_pkr || 0), 0)

  async function handleInspectionSubmit(e) {
    e.preventDefault()
    const targetProp = inspPropertyId || properties[0]?.property_id
    if (!targetProp || !inspFile || !onUploadInspection) return
    setInspError('')
    setUploadingInsp(true)
    try {
      const imageBase64 = await fileToCompressedDataUrl(inspFile)
      await onUploadInspection({ property_id: Number(targetProp), inspection_type: inspType, filename: inspFile.name, image_base64: imageBase64 })
      setInspFile(null)
      const inputEl = document.getElementById('room-photo-input')
      if (inputEl) inputEl.value = ''
    } catch (error) {
      setInspError(error.message || 'Could not upload inspection photo.')
    } finally {
      setUploadingInsp(false)
    }
  }

  async function handleDeleteInspection(item) {
    if (!onDeleteInspection || !window.confirm('Delete this inspection and its uploaded image? This cannot be undone.')) {
      return
    }
    setInspError('')
    setDeletingBaselineId(item.baseline_id)
    try {
      await onDeleteInspection(item.baseline_id)
    } catch (error) {
      setInspError(error.message || 'Could not delete inspection.')
    } finally {
      setDeletingBaselineId(null)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const targetPropertyId = form.property_id || properties[0]?.property_id
    if (!targetPropertyId || !form.tenant_name.trim() || !form.amount_pkr) return
    setRentError('')
    setSubmitting(true)
    try {
      await onAddRentRecord({ property_id: targetPropertyId, tenant_name: form.tenant_name, billing_month: form.billing_month.trim(), amount_pkr: form.amount_pkr, status: form.status })
      setForm({ property_id: '', tenant_name: '', billing_month: 'December 2026', amount_pkr: '', status: 'PENDING' })
      setShowForm(false)
    } catch (error) {
      setRentError(error.message || 'Could not save rent entry.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='space-y-5'>
      <Card className='border-slate-200'>
        <CardHeader className='flex-row items-center justify-between py-3.5'>
          <div className='flex items-center gap-2'>
            <Camera className='h-4 w-4 text-[#0284C7]' />
            <CardTitle>Move-In / Move-Out AI Vision Damage &amp; Cost Inspection</CardTitle>
            <Badge variant='default'>{baselines.length}</Badge>
          </div>
        </CardHeader>
        <CardContent className='border-b border-slate-100 bg-sky-50/50 p-4'>
          <form onSubmit={handleInspectionSubmit} className='grid grid-cols-1 gap-2.5 sm:grid-cols-12'>
            <select value={inspPropertyId || properties[0]?.property_id || ''} onChange={(e) => setInspPropertyId(e.target.value)} className='h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3'>
              {properties.map((p) => (<option key={p.property_id} value={p.property_id}>{p.unit_number} - {p.title}</option>))}
            </select>
            <select value={inspType} onChange={(e) => setInspType(e.target.value)} className='h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3'>
              <option value='move_in'>Move-In Baseline Photo</option>
              <option value='move_out'>Move-Out Damage &amp; Cost Check</option>
              <option value='periodic'>Periodic Check Photo</option>
            </select>
            <input id='room-photo-input' type='file' accept='image/*' required onChange={(e) => setInspFile(e.target.files?.[0] || null)} className='h-9 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 sm:col-span-3' />
            <Button type='submit' size='md' disabled={!isLiveDb || !inspFile || uploadingInsp} className='sm:col-span-3'>
              <Upload className='h-3.5 w-3.5' />
              {uploadingInsp ? 'Gemini Inspecting...' : 'Upload & Analyze Damage'}
            </Button>
          </form>
          {inspError && <p className='mt-2 text-xs text-red-600'>{inspError}</p>}
        </CardContent>
        <CardContent className='grid grid-cols-1 gap-3 p-4 md:grid-cols-3'>
          {baselines.length === 0 ? (
            <div className='col-span-full rounded-lg border border-dashed border-slate-200 bg-[#F4F7FB]/70 py-8 text-center text-xs text-slate-500'>No room snapshots in database yet. Upload a Move-In or Move-Out photo above.</div>
          ) : baselines.map((item) => {
            const prop = propertyMap.get(item.property_id)
            const scorePct = item.similarity_score !== null && item.similarity_score !== undefined ? Math.round(Number(item.similarity_score) * 100) : 100
            const hasImage = String(item.image_url || '').startsWith('http')
            const damageCost = Number(item.estimated_damage_pkr || 0)
            return (
              <div key={item.baseline_id} className={cn('rounded-lg border p-3.5', item.damage_flag ? 'border-red-200 bg-red-50/35' : 'border-slate-200 bg-white')}>
                <div className='flex items-start justify-between gap-2'>
                  <div>
                    <div className='text-xs font-semibold text-[#0B1E4D]'>{prop ? `${prop.unit_number} · ${prop.title}` : `Unit #${item.property_id}`}</div>
                    <div className='text-[11px] font-medium text-slate-500 uppercase'>{item.inspection_type.replace('_', '-')}</div>
                  </div>
                  {item.damage_flag ? <Badge variant='alert'><AlertTriangle className='h-3 w-3' />Damage Flag</Badge> : <Badge variant='success'><CheckCircle2 className='h-3 w-3' />Intact</Badge>}
                </div>
                {hasImage && <div className='mt-2.5 overflow-hidden rounded-md border border-slate-200 bg-slate-100'><img src={item.image_url} alt='Room snapshot' className='h-32 w-full object-cover' /></div>}
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  disabled={!isLiveDb || deletingBaselineId !== null}
                  onClick={() => handleDeleteInspection(item)}
                  className='mt-2.5 w-full border-red-200 text-red-700 hover:bg-red-50'
                >
                  <Trash2 className='h-3.5 w-3.5' aria-hidden='true' />
                  {deletingBaselineId === item.baseline_id ? 'Deleting...' : 'Delete Inspection'}
                </Button>
                <div className='mt-3 rounded-md border border-slate-200/80 bg-white px-2.5 py-2 text-xs'>
                  <div className='flex items-center justify-between'>
                    <span className='text-[11px] text-slate-500'>Gemini Repair Estimate</span>
                    <span className={cn('font-semibold tabular-nums', damageCost > 0 ? 'text-red-700' : 'text-emerald-700')}>PKR {damageCost.toLocaleString('en-PK')}</span>
                  </div>
                  {item.damage_assessment && <p className='mt-1.5 text-[11px] leading-relaxed text-slate-600'>{item.damage_assessment}</p>}
                </div>
                <div className='mt-3 space-y-1'>
                  <div className='flex justify-between text-[11px] font-medium'><span className='text-slate-500'>Cosine Similarity</span><span className='font-mono text-[#0B1E4D]'>{scorePct}%</span></div>
                  <div className='h-1.5 overflow-hidden rounded-full bg-slate-200'><div className={cn('h-full rounded-full', item.damage_flag ? 'bg-red-600' : 'bg-[#0284C7]')} style={{ width: `${scorePct}%` }} /></div>
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
      <Card className='border-slate-200'>
        <CardHeader className='flex-row flex-wrap items-center justify-between gap-3 py-3.5'>
          <div className='flex items-center gap-2'>
            <Wallet className='h-4 w-4 text-[#0284C7]' />
            <CardTitle id='rent-ledger-title'>Monthly Rent Ledger</CardTitle>
            <Badge variant='success'>Collected: PKR {collectedPkr.toLocaleString('en-PK')}</Badge>
          </div>
          <Button size='sm' disabled={!isLiveDb || properties.length === 0} onClick={() => setShowForm((prev) => !prev)}><Plus className='h-3.5 w-3.5' />Log Rent Entry</Button>
        </CardHeader>
        {showForm && (
          <CardContent className='border-b border-slate-100 bg-[#F4F7FB]/70'>
            <form onSubmit={handleSubmit} className='grid grid-cols-1 gap-2.5 sm:grid-cols-5'>
              <select value={form.property_id || properties[0]?.property_id || ''} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className='h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs'>
                {properties.map((p) => (<option key={p.property_id} value={p.property_id}>{p.unit_number} - {p.title}</option>))}
              </select>
              <input type='text' required placeholder='Tenant name' value={form.tenant_name} onChange={(e) => setForm({ ...form, tenant_name: e.target.value })} className='h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs' />
              <input type='text' required placeholder='Billing month' value={form.billing_month} onChange={(e) => setForm({ ...form, billing_month: e.target.value })} className='h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs' />
              <input type='number' required min='0' placeholder='Rent (PKR)' value={form.amount_pkr} onChange={(e) => setForm({ ...form, amount_pkr: e.target.value })} className='h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs' />
              <Button type='submit' size='md' disabled={submitting}>{submitting ? 'Saving' : 'Save Entry'}</Button>
            </form>
            {rentError && <p role='alert' className='mt-2 text-xs text-red-600'>{rentError}</p>}
          </CardContent>
        )}
        <div className='table-scroll-region'>
          <table className='ops-table text-left text-xs'>
            <thead><tr className='border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase'><th className='px-4 py-2.5'>Unit</th><th className='px-4 py-2.5'>Tenant</th><th className='px-4 py-2.5'>Month</th><th className='px-4 py-2.5 text-right'>Amount</th><th className='px-4 py-2.5'>Status</th></tr></thead>
            <tbody className='divide-y divide-slate-100'>
              {rentRecords.map((row) => {
                const prop = propertyMap.get(row.property_id)
                return (
                  <tr key={row.rent_id} className='hover:bg-[#F4F7FB]/60'>
                    <td className='px-4 py-3 font-medium text-[#0B1E4D]'>{prop ? `${prop.unit_number} · ${prop.title}` : `Property #${row.property_id}`}</td>
                    <td className='px-4 py-3 text-slate-700'>{row.tenant_name}</td>
                    <td className='px-4 py-3 text-slate-600'>{row.billing_month}</td>
                    <td className='px-4 py-3 text-right font-semibold text-[#0B1E4D] tabular-nums'>PKR {Number(row.amount_pkr).toLocaleString('en-PK')}</td>
                    <td className='px-4 py-3'>
                      <select value={row.status} onChange={(e) => onRentStatusChange(row.rent_id, e.target.value)} className={cn('rounded-md border px-2 py-1 text-xs font-medium cursor-pointer', RENT_STYLES[row.status] || 'border-slate-200 bg-white')}>
                        <option value='PAID'>PAID</option>
                        <option value='PENDING'>PENDING</option>
                        <option value='UNPAID'>UNPAID</option>
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
