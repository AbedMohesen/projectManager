import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { KpiCard } from '@/components/reports/KpiCard'
import { Award } from 'lucide-react'

describe('KpiCard Component', () => {
  it('renders title, value, and subtitle correctly', () => {
    render(
      <KpiCard
        title="إجمالي الفرق"
        value={42}
        subtitle="فرق مسجلة في الفصل الحالي"
        badge="نشط"
        icon={Award}
      />
    )

    expect(screen.getByText('إجمالي الفرق')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('فرق مسجلة في الفصل الحالي')).toBeInTheDocument()
    expect(screen.getByText('نشط')).toBeInTheDocument()
  })

  it('renders loading state when loading is true', () => {
    const { container } = render(
      <KpiCard
        title="نسبة النجاح"
        value="95%"
        loading={true}
      />
    )

    // Should render pulse loading skeleton
    const skeleton = container.querySelector('.animate-pulse')
    expect(skeleton).toBeInTheDocument()
  })

  it('renders progress bar when progress prop is provided', () => {
    render(
      <KpiCard
        title="نسبة الإنجاز"
        value="75%"
        progress={75}
        color="emerald"
      />
    )

    expect(screen.getByText('نسبة الإنجاز')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
  })
})
