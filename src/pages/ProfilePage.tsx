import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cloud, HardDrive, LogOut } from 'lucide-react'
import { useApp } from '../contexts/AppContext'
import { Button, Card, Input, PageHeader, Select } from '../components/ui'

export function ProfilePage() {
  const { user, mode, updateProfile, logout } = useApp()
  const navigate = useNavigate()
  const [name, setName] = useState(user?.name ?? '')
  const [currency, setCurrency] = useState(user?.currency ?? 'INR')
  const [monthlyBudget, setMonthlyBudget] = useState(String(user?.monthlyBudget ?? 25000))
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setSaved(false)
    try {
      await updateProfile({
        name: name.trim(),
        currency,
        monthlyBudget: Number(monthlyBudget) || 0,
      })
      setSaved(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Profile" subtitle="Account settings and preferences." />

      <Card className="mb-4 animate-fade-up flex items-center gap-3">
        {mode === 'cloud' ? (
          <Cloud className="text-[var(--color-leaf)]" size={22} />
        ) : (
          <HardDrive className="text-[var(--color-leaf)]" size={22} />
        )}
        <div>
          <p className="font-medium">{mode === 'cloud' ? 'Cloud sync enabled' : 'Local demo mode'}</p>
          <p className="text-sm text-[var(--color-ink-muted)]">
            {mode === 'cloud'
              ? 'Your data is stored under your user ID in Firestore.'
              : 'Add Firebase keys in .env.local to enable multi-device sync.'}
          </p>
        </div>
      </Card>

      <Card className="animate-fade-up stagger-1">
        <form onSubmit={onSubmit} className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Email" value={user?.email ?? ''} disabled />
          <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </Select>
          <Input
            label="Default monthly budget"
            type="number"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value)}
          />
          {saved && <p className="text-sm text-[var(--color-leaf)]">Profile saved.</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </Button>
        </form>
      </Card>

      <Button
        variant="secondary"
        className="mt-4 w-full"
        onClick={async () => {
          await logout()
          navigate('/login')
        }}
      >
        <LogOut size={16} /> Sign out
      </Button>
    </div>
  )
}
