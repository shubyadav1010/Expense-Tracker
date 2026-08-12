import { useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useApp } from '../contexts/AppContext'
import { Button, Card, EmptyState, Input, PageHeader, Select } from '../components/ui'
import type { TransactionType } from '../types'

export function CategoriesPage() {
  const { categories, addCategory, updateCategory, deleteCategory } = useApp()
  const [name, setName] = useState('')
  const [type, setType] = useState<TransactionType | 'both'>('expense')
  const [color, setColor] = useState('#1f6f54')
  const [editingId, setEditingId] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    if (editingId) {
      await updateCategory(editingId, { name: name.trim(), type, color })
      setEditingId(null)
    } else {
      await addCategory({
        name: name.trim(),
        type,
        color,
        icon: 'Tag',
        isDefault: false,
      })
    }
    setName('')
    setType('expense')
    setColor('#1f6f54')
  }

  return (
    <div>
      <PageHeader title="Categories" subtitle="Defaults plus your own custom labels." />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="animate-fade-up p-0 overflow-hidden">
          {categories.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No categories" body="Add your first category to organize spending." />
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span
                    className="h-9 w-9 rounded-xl"
                    style={{ background: c.color }}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs capitalize text-[var(--color-ink-muted)]">
                      {c.type}
                      {c.isDefault ? ' · default' : ' · custom'}
                    </p>
                  </div>
                  <button
                    className="rounded-lg p-2 text-[var(--color-ink-muted)] hover:bg-[var(--color-paper)]"
                    onClick={() => {
                      setEditingId(c.id)
                      setName(c.name)
                      setType(c.type)
                      setColor(c.color)
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  {!c.isDefault && (
                    <button
                      className="rounded-lg p-2 text-[var(--color-ink-muted)] hover:bg-red-50 hover:text-[var(--color-coral)]"
                      onClick={() => {
                        if (confirm(`Delete category “${c.name}”?`)) deleteCategory(c.id)
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="animate-fade-up stagger-1 h-fit">
          <h2 className="font-display text-xl font-semibold">
            {editingId ? 'Edit category' : 'New category'}
          </h2>
          <form onSubmit={onSubmit} className="mt-4 space-y-3">
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Select
              label="Type"
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="both">Both</option>
            </Select>
            <Input
              label="Color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-11 p-1"
            />
            <div className="flex gap-2">
              {editingId && (
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => {
                    setEditingId(null)
                    setName('')
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button type="submit" className="flex-1">
                {editingId ? 'Update' : 'Add'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
